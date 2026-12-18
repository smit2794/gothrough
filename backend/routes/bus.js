const express = require('express');
const router = express.Router();
const Bus = require('../models/Bus');
const User = require('../models/User');
const Booking = require('../models/Booking');
const PlatformSettings = require('../models/PlatformSettings');
const Wallet = require('../models/Wallet');
const authMiddleware = require('../middleware/auth');
const { calculateAndUpdateBusStatus, updateBusesStatus } = require('../utils/busStatus');
const { createNotification } = require('../utils/createNotification');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');
const { refundCommissionForBooking } = require('../utils/walletService');

// GET /api/bus/platform-info (Authenticated users - Read-only Platform Policies)
router.get('/platform-info', authMiddleware, async (req, res) => {
  try {
    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = new PlatformSettings({});
      await settings.save();
    }

    return res.status(200).json({
      platformFeePercentage: settings.platformFeePercentage ?? 5.0,
      maxParcelWeightKg: settings.maxParcelWeightKg ?? 50,
      defaultCancellationFee: settings.defaultCancellationFee ?? 20,
      minWalletBalance: settings.minWalletBalance ?? 100,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Helper to process stops with frozen branch snapshots
async function processStopsWithSnapshots(stops, scopeIds) {
  if (!stops || !Array.isArray(stops)) return [];
  const processed = [];
  for (const s of stops) {
    if (s.stopType === 'branch' && s.linkedBranch) {
      const branchIdStr = s.linkedBranch.toString();
      if (!scopeIds.includes(branchIdStr)) {
        throw new Error(`Linked branch for stop "${s.placeName || 'Unknown'}" does not belong to your company.`);
      }

      const branchUser = await User.findById(s.linkedBranch);
      if (!branchUser) {
        throw new Error(`Branch account not found for stop "${s.placeName || 'Unknown'}".`);
      }

      processed.push({
        placeName: s.placeName,
        time: s.time,
        distanceFromStartKm: Number(s.distanceFromStartKm) || 0,
        stopType: 'branch',
        linkedBranch: branchUser._id,
        branchSnapshot: {
          branchId: branchUser._id.toString(),
          branchName: branchUser.name || null,
          shopAddress: branchUser.shopAddress || null,
          contactPersonName: branchUser.contactPersonName || null,
          mobile: branchUser.mobile || null,
        },
        liveUpdate: s.liveUpdate || undefined,
      });
    } else {
      processed.push({
        placeName: s.placeName,
        time: s.time,
        distanceFromStartKm: Number(s.distanceFromStartKm) || 0,
        stopType: 'midroad',
        linkedBranch: null,
        branchSnapshot: {
          branchId: null,
          branchName: null,
          shopAddress: null,
          contactPersonName: null,
          mobile: null,
        },
        liveUpdate: s.liveUpdate || undefined,
      });
    }
  }
  return processed;
}

// Register a new bus (Operator only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can register buses' });
    }

    const operatorUser = await User.findById(req.user.userId);
    if (operatorUser && operatorUser.verificationStatus !== 'approved') {
      return res.status(403).json({ message: 'Your account is pending admin verification' });
    }

    const { busNumber, journeyDate, stops, parcelCapacityKg } = req.body;

    if (!journeyDate) {
      return res.status(400).json({ message: 'Journey date is required' });
    }

    if (!stops || !Array.isArray(stops) || stops.length < 2) {
      return res.status(400).json({ message: 'A bus route needs at least 2 stops (start and end).' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    let processedStops;
    try {
      processedStops = await processStopsWithSnapshots(stops, scopeIds);
    } catch (procErr) {
      return res.status(400).json({ message: procErr.message });
    }

    const newBus = new Bus({
      operator: req.user.userId,
      busNumber,
      journeyDate: new Date(journeyDate),
      stops: processedStops,
      parcelCapacityKg
    });

    await newBus.save();
    res.status(201).json({ message: 'Bus registered successfully', bus: newBus });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all buses for the logged-in operator's company scope
router.get('/my-buses', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view their buses' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const buses = await Bus.find({ operator: { $in: scopeIds } })
      .populate('driver', 'name mobile email role')
      .populate('operator', 'name mobile email')
      .sort({ createdAt: -1 });

    await updateBusesStatus(buses);

    res.status(200).json({ buses });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get operator company's buses grouped by busNumber (Operator only)
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.get('/grouped', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view grouped buses' });
    }

    const { busNumber, date, place } = req.query;
    const scopeIds = await getOperatorScopeIds(req.user.userId);

    const filter = { operator: { $in: scopeIds } };

    if (busNumber) {
      filter.busNumber = { $regex: busNumber, $options: 'i' };
    }

    if (place) {
      filter['stops.placeName'] = { $regex: place, $options: 'i' };
    }

    if (date) {
      const searchDate = new Date(date);
      if (!isNaN(searchDate.getTime())) {
        const startOfDay = new Date(searchDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(searchDate);
        endOfDay.setHours(23, 59, 59, 999);
        filter.journeyDate = { $gte: startOfDay, $lte: endOfDay };
      }
    }

    const buses = await Bus.find(filter)
      .populate('driver', 'name mobile email role')
      .populate('operator', 'name mobile email')
      .sort({ journeyDate: -1 });

    await updateBusesStatus(buses);

    // Group by busNumber
    const groupsMap = {};
    buses.forEach((b) => {
      const bNum = b.busNumber;
      if (!groupsMap[bNum]) {
        groupsMap[bNum] = [];
      }
      groupsMap[bNum].push(b);
    });

    const groups = Object.keys(groupsMap).map((bNum) => ({
      busNumber: bNum,
      journeys: groupsMap[bNum],
    }));

    res.status(200).json({ groups });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get completed bus history for the logged-in operator's company
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.get('/history', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view bus history' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const buses = await Bus.find({ operator: { $in: scopeIds } })
      .populate('driver', 'name mobile email role')
      .populate('operator', 'name mobile email')
      .sort({ journeyDate: -1 });

    await updateBusesStatus(buses);

    const completedBuses = buses.filter((b) => b.status === 'completed');

    res.status(200).json({ buses: completedBuses });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get assigned buses for the logged-in driver (Driver only)
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.get('/my-assigned-buses', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view assigned buses' });
    }

    const buses = await Bus.find({ driver: req.user.userId })
      .populate('operator', 'name mobile email')
      .sort({ journeyDate: 1 });

    await updateBusesStatus(buses);

    const todayStr = new Date().toISOString().split('T')[0];
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const current = [];
    const upcoming = [];
    const arrived = [];

    buses.forEach((bus) => {
      if (bus.cancelledByOperator) return;

      if (bus.status === 'completed') {
        // Only include buses where arrival was driver-confirmed today
        if (
          bus.driverConfirmedArrival &&
          bus.arrivalConfirmedAt &&
          new Date(bus.arrivalConfirmedAt) >= startOfToday
        ) {
          arrived.push(bus);
        }
        return;
      }

      const busDateStr = bus.journeyDate
        ? new Date(bus.journeyDate).toISOString().split('T')[0]
        : '';

      if (busDateStr === todayStr) {
        current.push(bus);
      } else {
        upcoming.push(bus);
      }
    });

    res.status(200).json({ current, upcoming, arrived });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Assign driver to a bus (Operator only)
router.patch('/:busId/assign-driver', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can assign drivers' });
    }

    const { driverId } = req.body;
    const scopeIds = await getOperatorScopeIds(req.user.userId);

    // Verify bus exists and belongs to requesting operator's company scope
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (!scopeIds.includes(bus.operator.toString())) {
      return res.status(403).json({ message: 'You do not have permission to assign drivers for this bus' });
    }

    // Verify driverId belongs to an existing User with role === 'driver' and belongs to requesting operator company
    if (driverId) {
      const driverUser = await User.findById(driverId);
      if (!driverUser || driverUser.role !== 'driver') {
        return res.status(400).json({ message: 'Invalid driver selected.' });
      }

      if (driverUser.operator && !scopeIds.includes(driverUser.operator.toString())) {
        return res.status(403).json({ message: 'Selected driver belongs to another operator company.' });
      }

      if (!driverUser.operator) {
        const parentId = scopeIds[0];
        driverUser.operator = parentId;
        await driverUser.save();
      }
    }

    bus.driver = driverId || null;
    await bus.save();

    await bus.populate('driver', 'name mobile email role');

    res.status(200).json({ message: 'Driver assigned successfully', bus });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Cancel Bus (Operator only)
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.patch('/:busId/cancel', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can cancel buses' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (!scopeIds.includes(bus.operator.toString())) {
      return res.status(403).json({ message: 'You can only cancel buses owned by your operator company' });
    }

    bus.cancelledByOperator = true;
    await bus.save();

    // Find all active bookings for this bus (where status is not already delivered or cancelled)
    const activeBookings = await Booking.find({
      bus: bus._id,
      status: { $nin: ['delivered', 'cancelled'] },
    });

    let affectedCount = 0;
    for (const booking of activeBookings) {
      booking.status = 'cancelled';
      booking.cancellationReason = 'bus_cancelled_by_operator';

      if (booking.paymentStatus === 'paid') {
        booking.refundNote = `Bus cancelled by operator. Any amount paid (₹${booking.fare}) will be refunded directly by the operator.`;
      } else {
        booking.refundNote = null;
      }

      await booking.save();

      if (booking.commissionDeducted) {
        await refundCommissionForBooking(booking._id, req.user.userId, 'operator');
      }

      const notifMsg = `Your booking for bus ${bus.busNumber} was cancelled by the operator. ${booking.refundNote || ''}`.trim();
      await createNotification(booking.customer, notifMsg, 'bus_cancelled', booking._id);

      affectedCount++;
    }

    res.status(200).json({
      message: 'Bus cancelled successfully by operator',
      bus,
      affectedBookingsCount: affectedCount,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Edit a scheduled bus route/capacity (Operator only)
router.patch('/:busId/edit', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can edit bus details' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (!scopeIds.includes(bus.operator.toString())) {
      return res.status(403).json({ message: 'You can only edit buses owned by your operator company' });
    }

    if (bus.status !== 'scheduled') {
      return res.status(400).json({ message: 'Only scheduled buses (not yet departed or completed) can be edited' });
    }

    const { stops, parcelCapacityKg } = req.body;

    if (stops && Array.isArray(stops)) {
      if (stops.length < 2) {
        return res.status(400).json({ message: 'Bus route must contain at least 2 stops' });
      }
      try {
        bus.stops = await processStopsWithSnapshots(stops, scopeIds);
      } catch (procErr) {
        return res.status(400).json({ message: procErr.message });
      }
    }

    if (parcelCapacityKg !== undefined) {
      const cap = Number(parcelCapacityKg);
      if (isNaN(cap) || cap < 1) {
        return res.status(400).json({ message: 'Capacity must be a positive number' });
      }
      bus.parcelCapacityKg = cap;
    }

    await bus.save();

    res.status(200).json({ message: 'Scheduled bus journey updated successfully!', bus });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Driver toggles bus full capacity status (Driver only)
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.patch('/:busId/toggle-full', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only assigned drivers can toggle bus capacity' });
    }

    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (!bus.driver || bus.driver.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You are not assigned to this bus' });
    }

    const { isFull } = req.body;
    bus.isFull = typeof isFull === 'boolean' ? isFull : !bus.isFull;

    await bus.save();

    res.status(200).json({ message: `Bus capacity updated to ${bus.isFull ? 'Full' : 'Available'}`, bus });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Driver posts live stop arrival update (Driver only)
// Note: Registered BEFORE parameterized routes (/:id) to avoid collision
router.patch('/:busId/stop/:stopId/live-update', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only assigned drivers can post live stop updates' });
    }

    const { actualTime, note } = req.body;

    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (!bus.driver || bus.driver.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You are not assigned to this bus' });
    }

    const stop = bus.stops.id(req.params.stopId);
    if (!stop) {
      return res.status(404).json({ message: 'Bus stop not found' });
    }

    stop.liveUpdate = {
      actualTime: actualTime || null,
      note: note || null,
      updatedAt: new Date(),
    };

    await bus.save();

    res.status(200).json({ message: 'Live stop update saved successfully', bus, stop });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all available buses for a route (used by customers when booking)
// Note: Placed BEFORE parameterized routes (/:id) to avoid Express route collision
router.get('/available', async (req, res) => {
  try {
    const { place, date } = req.query; // optional search terms
    const filter = {};

    if (place) {
      filter['stops.placeName'] = { $regex: place, $options: 'i' };
    }

    if (date) {
      const searchDate = new Date(date);
      if (!isNaN(searchDate.getTime())) {
        const startOfDay = new Date(searchDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(searchDate);
        endOfDay.setHours(23, 59, 59, 999);
        filter.journeyDate = { $gte: startOfDay, $lte: endOfDay };
      }
    } else if (!place) {
      // Default when neither place nor date param is passed: today and tomorrow's scheduled journeys
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const endOfTomorrow = new Date();
      endOfTomorrow.setDate(endOfTomorrow.getDate() + 1);
      endOfTomorrow.setHours(23, 59, 59, 999);

      filter.journeyDate = { $gte: startOfToday, $lte: endOfTomorrow };
    }

    filter.cancelledByOperator = { $ne: true };
    const buses = await Bus.find(filter);

    // Recalculate status for all candidate buses
    await updateBusesStatus(buses);

    // Return buses where status is 'scheduled' OR 'in_progress', not cancelled,
    // and company wallet balance meets minWalletBalance (bulk lookup, no per-bus queries)
    const candidateBuses = buses.filter(
      (b) => (b.status === 'scheduled' || b.status === 'in_progress') && !b.cancelledByOperator
    );

    let availableBuses = candidateBuses;
    if (candidateBuses.length > 0) {
      const opIds = Array.from(
        new Set(candidateBuses.map((b) => b.operator?.toString()).filter(Boolean))
      );

      const operators = await User.find({ _id: { $in: opIds } }).select('_id parentOperator');
      const opToParentMap = {};
      operators.forEach((op) => {
        opToParentMap[op._id.toString()] = (op.parentOperator || op._id).toString();
      });

      const uniqueParentIds = Array.from(
        new Set(
          opIds.map((opId) => opToParentMap[opId] || opId)
        )
      );

      const [wallets, settings] = await Promise.all([
        Wallet.find({ operator: { $in: uniqueParentIds } }).select('operator balance'),
        PlatformSettings.findOne(),
      ]);

      const balanceMap = {};
      wallets.forEach((w) => {
        balanceMap[w.operator.toString()] = w.balance;
      });

      const minWalletBalance = settings?.minWalletBalance ?? 100;

      availableBuses = candidateBuses.filter((b) => {
        const opId = b.operator?.toString();
        const parentId = opToParentMap[opId] || opId;
        const balance = balanceMap[parentId] ?? 0;
        return balance >= minWalletBalance;
      });
    }

    res.status(200).json({ buses: availableBuses });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark bus as arrived at destination (Driver only)
router.patch('/:busId/mark-arrived', authMiddleware, async (req, res) => {
  try {
    // 1. Role check
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can mark bus arrival' });
    }

    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    // 2. Driver assignment check (must be assigned driver)
    if (!bus.driver || bus.driver.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You are not the assigned driver for this bus' });
    }

    // 3. Status checks
    if (bus.cancelledByOperator) {
      return res.status(400).json({ message: 'Cannot mark arrival on a cancelled bus journey' });
    }

    if (bus.status === 'completed') {
      return res.status(400).json({ message: 'Bus journey is already completed' });
    }

    bus.driverConfirmedArrival = true;
    bus.arrivalConfirmedAt = new Date();
    bus.status = 'completed';

    await bus.save();

    res.status(200).json({
      message: 'Bus marked as arrived at final destination successfully',
      bus,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Fetch a single bus by ID (public route — placed last)
router.get('/:id', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    await calculateAndUpdateBusStatus(bus);

    const opUser = await User.findById(bus.operator).select('_id parentOperator');
    const parentId = (opUser?.parentOperator || bus.operator).toString();

    const [wallet, settings] = await Promise.all([
      Wallet.findOne({ operator: parentId }).select('balance'),
      PlatformSettings.findOne(),
    ]);

    const balance = wallet ? wallet.balance : 0;
    const minWalletBalance = settings?.minWalletBalance ?? 100;

    res.status(200).json({
      bus,
      acceptingBookings: balance >= minWalletBalance,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;