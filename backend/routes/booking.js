const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const User = require('../models/User');
const PlatformSettings = require('../models/PlatformSettings');
const Wallet = require('../models/Wallet');
const authMiddleware = require('../middleware/auth');
const { checkAndAutoCancelBookings } = require('../utils/bookingTimeout');
const { createNotification } = require('../utils/createNotification');
const { sendOtpEmail } = require('../utils/sendOtpEmail');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');
const {
  deductCommissionForBooking,
  refundCommissionForBooking,
  getCompanyParentId,
} = require('../utils/walletService');

// Create a new booking (Customer only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    const {
      busId, handoverStopId, collectionStopId,
      parcelWeight, parcelSize, parcelType,
      receiverName, receiverMobile, receiverEmail
    } = req.body;

    const settings = await PlatformSettings.findOne();
    const maxWeight = settings?.maxParcelWeightKg || 50;
    if (parcelWeight && Number(parcelWeight) > maxWeight) {
      return res.status(400).json({ message: `Parcel weight exceeds the maximum allowed limit of ${maxWeight} kg.` });
    }

    if (!receiverMobile || !/^\d{10}$/.test(receiverMobile.toString().trim())) {
      return res.status(400).json({ message: 'Receiver mobile number must be a valid 10-digit number.' });
    }

    const cleanReceiverEmail = receiverEmail && typeof receiverEmail === 'string' && receiverEmail.trim()
      ? receiverEmail.trim()
      : null;

    const bus = await Bus.findById(busId);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    if (bus.cancelledByOperator) {
      return res.status(400).json({ message: 'This bus journey has been cancelled by the operator and cannot accept new bookings.' });
    }

    if (bus.isFull) {
      return res.status(400).json({ message: 'This bus is marked full by the driver and cannot accept new bookings.' });
    }

    const { parentId } = await getCompanyParentId(bus.operator);
    const wallet = await Wallet.findOne({ operator: parentId }).select('balance');
    const walletBalance = wallet ? wallet.balance : 0;
    const minWalletBalance = settings?.minWalletBalance ?? 100;

    if (walletBalance < minWalletBalance) {
      return res.status(400).json({ message: 'This operator is not accepting new bookings right now' });
    }

    const handoverStop = bus.stops.id(handoverStopId);
    const collectionStop = bus.stops.id(collectionStopId);
    if (!handoverStop || !collectionStop) {
      return res.status(400).json({ message: 'Invalid stop selection' });
    }

    const distanceKm = Math.abs(collectionStop.distanceFromStartKm - handoverStop.distanceFromStartKm);
    const fare = distanceKm * 5; // ₹5 per km — demo pricing

    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const newBooking = new Booking({
      customer: req.user.userId,
      bus: busId,
      handoverStop: { placeName: handoverStop.placeName, time: handoverStop.time },
      collectionStop: { placeName: collectionStop.placeName, time: collectionStop.time },
      distanceKm,
      parcelWeight,
      parcelSize,
      parcelType,
      receiverName,
      receiverMobile,
      receiverEmail: cleanReceiverEmail,
      fare,
      otp
    });

    await newBooking.save();

    // Asynchronously dispatch OTP email to receiver (fire-and-forget, non-blocking)
    if (cleanReceiverEmail) {
      sendOtpEmail(cleanReceiverEmail, otp, bus.busNumber, handoverStop.placeName, collectionStop.placeName).catch((err) => {
        console.error('Async sendOtpEmail error:', err);
      });
    }

    res.status(201).json({ message: 'Booking created successfully', booking: newBooking });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public receiver tracking endpoint (No authMiddleware)
// Note: Placed BEFORE parameterized routes to avoid collision
router.get('/track/:bookingId', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('bus', 'busNumber journeyDate stops status');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Return LIMITED safe fields only (exclude OTP, customer details, fare, payment info)
    res.status(200).json({
      bookingId: booking._id,
      busNumber: booking.bus?.busNumber || 'N/A',
      journeyDate: booking.bus?.journeyDate || null,
      handoverStop: booking.handoverStop,
      collectionStop: booking.collectionStop,
      status: booking.status,
      cancellationReason: booking.cancellationReason,
      refundNote: booking.refundNote,
      createdAt: booking.createdAt,
      stops: booking.bus?.stops || []
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all bookings for the logged-in customer
router.get('/my-bookings', authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user.userId })
      .populate({
        path: 'bus',
        select: 'busNumber journeyDate stops driver',
        populate: { path: 'driver', select: 'name mobile' },
      })
      .sort({ createdAt: -1 });
    res.status(200).json({ bookings });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all bookings for buses assigned to the logged-in driver (Driver only)
// Note: Placed BEFORE parameterized routes to avoid routing collisions
router.get('/driver-bookings', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view assigned bookings' });
    }

    const assignedBuses = await Bus.find({ driver: req.user.userId }).select('_id busNumber');
    const busIds = assignedBuses.map((b) => b._id);

    const bookings = await Booking.find({ bus: { $in: busIds } })
      .select('-otp')
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber stops journeyDate')
      .sort({ createdAt: -1 });

    res.status(200).json({ bookings });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get completed delivery history for the logged-in driver (Driver only)
// Note: Placed BEFORE parameterized routes to avoid routing collisions
router.get('/driver-history', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view delivery history' });
    }

    const { date, place } = req.query;

    const assignedBuses = await Bus.find({ driver: req.user.userId }).select('_id busNumber journeyDate stops');
    let filteredBusIds = assignedBuses.map((b) => b._id);

    if (date) {
      const targetDate = new Date(date).toISOString().split('T')[0];
      filteredBusIds = assignedBuses
        .filter((b) => b.journeyDate && new Date(b.journeyDate).toISOString().split('T')[0] === targetDate)
        .map((b) => b._id);
    }

    let query = { bus: { $in: filteredBusIds }, status: 'delivered' };

    if (place) {
      const placeRegex = new RegExp(place.trim(), 'i');
      query.$or = [
        { 'handoverStop.placeName': placeRegex },
        { 'collectionStop.placeName': placeRegex },
        { receiverName: placeRegex },
      ];
    }

    const bookings = await Booking.find(query)
      .select('-otp')
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .sort({ createdAt: -1 });

    res.status(200).json({ bookings });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get cash-in-hand summary for the logged-in driver (Driver only)
// Note: Placed BEFORE parameterized routes to avoid routing collisions
router.get('/driver-cash-summary', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view cash summary' });
    }

    const assignedBuses = await Bus.find({ driver: req.user.userId }).select('_id');
    const busIds = assignedBuses.map((b) => b._id);

    // Find all paid cash bookings for this driver's buses (excluding cancelled)
    // and filter to mid-road pickups only (origin branch cash stays at the branch)
    const cashBookings = await Booking.find({
      bus: { $in: busIds },
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: { $ne: 'cancelled' },
    }).populate('bus', 'stops');

    const midRoadCashBookings = cashBookings.filter((b) => {
      const handoverStop = b.bus?.stops?.find(
        (s) => s.placeName === b.handoverStop?.placeName
      );
      return handoverStop?.stopType !== 'branch';
    });

    const todayStr = new Date().toISOString().split('T')[0];

    let todayCashTotal = 0;
    let allTimeCashTotal = 0;
    let todayBookingsCount = 0;

    midRoadCashBookings.forEach((b) => {
      const fareAmount = Number(b.fare) || 0;
      allTimeCashTotal += fareAmount;

      const bookingDateStr = b.createdAt
        ? new Date(b.createdAt).toISOString().split('T')[0]
        : '';

      if (bookingDateStr === todayStr) {
        todayCashTotal += fareAmount;
        todayBookingsCount++;
      }
    });

    res.status(200).json({
      todayCashTotal,
      allTimeCashTotal,
      todayBookingsCount,
      totalCashBookingsCount: midRoadCashBookings.length,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all bookings for a specific bus (Operator or assigned Driver)
// Note: Placed BEFORE parameterized routes (/:bookingId/*) to avoid collision
router.get('/bus/:busId', authMiddleware, async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    const scopeIds = req.user.role === 'operator' ? await getOperatorScopeIds(req.user.userId) : [];
    const isOperator = req.user.role === 'operator' && scopeIds.includes(bus.operator.toString());
    const isDriver = req.user.role === 'driver' && bus.driver?.toString() === req.user.userId;

    if (!isOperator && !isDriver) {
      return res.status(403).json({ message: 'You do not have permission to view bookings for this bus' });
    }

    let callerIsParent = false;
    if (req.user.role === 'operator') {
      const parentInfo = await getCompanyParentId(req.user.userId);
      callerIsParent = parentInfo.isParent;
    }

    const bookings = await Booking.find({ bus: req.params.busId })
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .sort({ createdAt: -1 });

    res.status(200).json({ bus, bookings, callerIsParent });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get operator revenue dashboard statistics (Operator only)
// Note: Placed BEFORE parameterized routes (/:bookingId/*) to avoid Express routing collision
router.get('/operator-revenue', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can access revenue statistics' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const operatorBuses = await Bus.find({ operator: { $in: scopeIds } })
      .select('_id operator')
      .populate('operator', 'name email');

    const busIds = operatorBuses.map((b) => b._id);
    const busOperatorMap = {};
    operatorBuses.forEach((b) => {
      busOperatorMap[b._id.toString()] = {
        operatorId: b.operator?._id?.toString() || b.operator?.toString(),
        operatorName: b.operator?.name || 'Operator',
      };
    });

    const paidBookings = await Booking.find({
      bus: { $in: busIds },
      paymentStatus: 'paid',
      status: { $ne: 'cancelled' },
    });

    const totalRevenue = paidBookings.reduce((sum, b) => sum + (b.fare || 0), 0);
    const totalPaidBookings = paidBookings.length;

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const thisMonthPaidBookings = paidBookings.filter((b) => new Date(b.createdAt) >= firstDayOfMonth);
    const thisMonthRevenue = thisMonthPaidBookings.reduce((sum, b) => sum + (b.fare || 0), 0);
    const thisMonthBookingsCount = thisMonthPaidBookings.length;

    // Optional breakdown by branch account
    const branchBreakdownMap = {};
    paidBookings.forEach((b) => {
      const busInfo = busOperatorMap[b.bus?.toString()];
      if (busInfo && busInfo.operatorId) {
        const opId = busInfo.operatorId;
        if (!branchBreakdownMap[opId]) {
          branchBreakdownMap[opId] = {
            operatorId: opId,
            name: busInfo.operatorName,
            totalRevenue: 0,
            bookingsCount: 0,
          };
        }
        branchBreakdownMap[opId].totalRevenue += b.fare || 0;
        branchBreakdownMap[opId].bookingsCount += 1;
      }
    });

    const branchBreakdown = Object.values(branchBreakdownMap);

    const revenueByMethod = {
      cash: 0,
      upi: 0,
      online: 0,
    };

    paidBookings.forEach((b) => {
      const fare = b.fare || 0;
      if (b.paymentMethod === 'cash') {
        revenueByMethod.cash += fare;
      } else if (b.paymentMethod === 'upi') {
        revenueByMethod.upi += fare;
      } else if (['card', 'netbanking', 'wallet', 'online'].includes(b.paymentMethod)) {
        revenueByMethod.online += fare;
      }
    });

    const [{ parentId }, settings] = await Promise.all([
      getCompanyParentId(req.user.userId),
      PlatformSettings.findOne(),
    ]);
    const wallet = parentId ? await Wallet.findOne({ operator: parentId }) : null;
    const walletBalance = wallet ? wallet.balance : 0;
    const minWalletBalance = settings?.minWalletBalance ?? 100;

    const platformCommissionFeePercentage = settings?.platformFeePercentage ?? 5.0;
    const rawCommissionAmount = paidBookings.reduce((sum, b) => {
      if (b.commissionDeducted === true && b.commissionAmount != null) {
        return sum + Number(b.commissionAmount);
      }
      return sum + Math.round(((b.fare || 0) * platformCommissionFeePercentage) / 100);
    }, 0);
    const platformCommissionAmount = Math.round(rawCommissionAmount * 100) / 100;
    const netRevenueAfterCommission = Math.round((totalRevenue - platformCommissionAmount) * 100) / 100;

    res.status(200).json({
      totalRevenue,
      platformCommissionFeePercentage,
      platformCommissionAmount,
      netRevenueAfterCommission,
      totalPaidBookings,
      thisMonthRevenue,
      thisMonthBookingsCount,
      revenueByMethod,
      branchBreakdown,
      walletBalance,
      minWalletBalance,
      isLowBalance: walletBalance < minWalletBalance,
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all bookings for a bus registration number across all journey dates (Operator only)
// Note: Placed BEFORE parameterized routes (/:bookingId/*) to avoid collision
router.get('/bus-number/:busNumber', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view bookings by bus number' });
    }

    const { date, place } = req.query;
    const scopeIds = await getOperatorScopeIds(req.user.userId);

    const matchingBuses = await Bus.find({
      operator: { $in: scopeIds },
      busNumber: req.params.busNumber
    }).select('_id journeyDate stops');

    let busIds = matchingBuses.map((b) => b._id);

    if (date) {
      const targetDateStr = new Date(date).toISOString().split('T')[0];
      const filteredBuses = matchingBuses.filter(
        (b) => new Date(b.journeyDate).toISOString().split('T')[0] === targetDateStr
      );
      busIds = filteredBuses.map((b) => b._id);
    }

    let query = { bus: { $in: busIds } };

    if (place) {
      const placeRegex = new RegExp(place.trim(), 'i');
      query.$or = [
        { 'handoverStop.placeName': placeRegex },
        { 'collectionStop.placeName': placeRegex }
      ];
    }

    const parentInfo = await getCompanyParentId(req.user.userId);

    const bookings = await Booking.find(query)
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .sort({ createdAt: -1 });

    res.status(200).json({ bookings, callerIsParent: parentInfo.isParent });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get completed journey history for operator's buses
// Note: Placed BEFORE parameterized routes to avoid collision
router.get('/operator-history', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view journey history' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const operatorBuses = await Bus.find({
      operator: { $in: scopeIds },
      status: 'completed'
    }).populate('driver', 'name mobile email').populate('operator', 'name email').sort({ journeyDate: -1 });

    res.status(200).json({ buses: operatorBuses });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Cancel a booking (Customer only)
router.patch('/:bookingId/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.customer.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only cancel your own bookings' });
    }

    if (booking.status !== 'booking_confirmed' && booking.status !== 'waiting_for_pickup') {
      return res.status(400).json({ message: 'Booking cannot be cancelled after collection' });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = 'customer_cancelled';
    if (booking.paymentStatus === 'paid') {
      booking.refundNote = 'Any amount paid at the branch will be refunded directly by the operator.';
    }

    await booking.save();

    // Defensive path: customers can only cancel before pickup/received, so commissionDeducted
    // is normally false here, but kept in case an already-deducted booking is cancelled.
    let updatedBooking = booking;
    if (booking.commissionDeducted) {
      const refundResult = await refundCommissionForBooking(booking._id, req.user.userId, 'customer');
      if (refundResult?.booking) {
        updatedBooking = refundResult.booking;
      }
    }

    res.status(200).json({ message: 'Booking cancelled successfully', booking: updatedBooking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark parcel received at origin branch hub (Origin Branch Operator only)
router.patch('/:bookingId/mark-received', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can mark parcel received at hub' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const handoverStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.handoverStop.placeName
    );

    if (!handoverStop || handoverStop.stopType !== 'branch' || !handoverStop.linkedBranch) {
      return res.status(400).json({ message: 'This booking origin stop is not a branch hub.' });
    }

    const caller = await User.findById(req.user.userId).select('parentOperator role');
    const isParentOperator = caller && !caller.parentOperator;
    const scopeIds = isParentOperator ? await getOperatorScopeIds(req.user.userId) : [];

    const isAuthorized =
      handoverStop.linkedBranch.toString() === req.user.userId ||
      (isParentOperator && scopeIds.includes(handoverStop.linkedBranch.toString()));

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Only the specific branch linked to the origin hub (or parent company operator) can mark this parcel as received.' });
    }

    if (!['booking_confirmed', 'waiting_for_pickup'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot mark received: parcel is currently in '${booking.status.replace(/_/g, ' ')}' status.` });
    }

    if (booking.paymentStatus !== 'paid') {
      const { paymentMethod } = req.body || {};
      if (!['cash', 'upi'].includes(paymentMethod)) {
        return res.status(400).json({ message: "Please select payment method ('cash' or 'upi') collected from the customer." });
      }
      booking.paymentMethod = paymentMethod;
      booking.paymentStatus = 'paid';
    }

    booking.status = 'dropped_at_origin';
    booking.waitingSince = null;
    await booking.save();

    const deductionResult = await deductCommissionForBooking(booking._id, req.user.userId, 'operator');
    const finalBooking = deductionResult?.booking || booking;

    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} has been received at the origin hub (${handoverStop.placeName})!`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: 'Parcel marked as received at origin hub', booking: finalBooking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark parcel loaded onto bus at origin branch hub (Origin Branch Operator only)
router.patch('/:bookingId/mark-loaded', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can mark parcel loaded onto bus' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const handoverStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.handoverStop.placeName
    );

    if (!handoverStop || handoverStop.stopType !== 'branch' || !handoverStop.linkedBranch) {
      return res.status(400).json({ message: 'This booking origin stop is not a branch hub.' });
    }

    const caller = await User.findById(req.user.userId).select('parentOperator role');
    const isParentOperator = caller && !caller.parentOperator;
    const scopeIds = isParentOperator ? await getOperatorScopeIds(req.user.userId) : [];

    const isAuthorized =
      handoverStop.linkedBranch.toString() === req.user.userId ||
      (isParentOperator && scopeIds.includes(handoverStop.linkedBranch.toString()));

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Only the specific branch linked to the origin hub (or parent company operator) can mark this parcel as loaded.' });
    }

    if (booking.status !== 'dropped_at_origin') {
      return res.status(400).json({ message: `Cannot mark loaded: parcel must be in 'dropped_at_origin' status first (currently '${booking.status.replace(/_/g, ' ')}').` });
    }

    booking.status = 'loaded_on_bus';
    await booking.save();

    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} has been loaded onto the bus!`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: 'Parcel marked as loaded onto bus', booking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark parcel unloaded at destination branch hub (Destination Branch Operator only)
router.patch('/:bookingId/mark-unloaded', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can mark parcel unloaded at destination hub' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const collectionStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.collectionStop.placeName
    );

    if (!collectionStop || collectionStop.stopType !== 'branch' || !collectionStop.linkedBranch) {
      return res.status(400).json({ message: 'This booking destination stop is not a branch hub.' });
    }

    const caller = await User.findById(req.user.userId).select('parentOperator role');
    const isParentOperator = caller && !caller.parentOperator;
    const scopeIds = isParentOperator ? await getOperatorScopeIds(req.user.userId) : [];

    const isAuthorized =
      collectionStop.linkedBranch.toString() === req.user.userId ||
      (isParentOperator && scopeIds.includes(collectionStop.linkedBranch.toString()));

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Only the specific branch linked to the destination hub (or parent company operator) can mark this parcel as unloaded.' });
    }

    if (!['in_transit', 'loaded_on_bus'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot mark unloaded: parcel must be 'in_transit' or 'loaded_on_bus' (currently '${booking.status.replace(/_/g, ' ')}').` });
    }

    booking.status = 'unloaded_at_destination';
    await booking.save();

    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} has arrived and been unloaded at the destination hub (${collectionStop.placeName})! Ready for pickup.`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: 'Parcel marked as unloaded at destination hub', booking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update shipment status (Driver only) — Stop-Type-Aware
router.patch('/:bookingId/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can update shipment status' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.bus.driver?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only update bookings for your assigned bus' });
    }

    const { status } = req.body;

    // Find handover and collection stops from bus stops
    const handoverStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.handoverStop.placeName
    );
    const collectionStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.collectionStop.placeName
    );

    const isHandoverBranch = handoverStop?.stopType === 'branch';
    const isCollectionBranch = collectionStop?.stopType === 'branch';

    // Construct allowed statuses for driver dynamically:
    const allowedStatuses = ['waiting_for_pickup', 'in_transit'];

    // Handover side:
    // If handover stop is midroad (or legacy stop with no stopType):
    // driver handles pickup roadside and may also set dropped_at_origin or legacy collected
    if (!isHandoverBranch) {
      allowedStatuses.push('collected', 'dropped_at_origin');
    }

    // Collection side:
    // If collection stop is midroad (or legacy stop with no stopType):
    // driver handles drop-off roadside and may set reached_destination
    if (!isCollectionBranch) {
      allowedStatuses.push('reached_destination');
    }

    if (!allowedStatuses.includes(status)) {
      if (isHandoverBranch && (status === 'dropped_at_origin' || status === 'collected')) {
        return res.status(400).json({ message: 'Pickup for this parcel is at a branch hub — origin branch staff will mark it received.' });
      }
      if (isCollectionBranch && status === 'reached_destination') {
        return res.status(400).json({ message: 'Destination for this parcel is a branch hub — destination branch staff will mark it unloaded upon arrival.' });
      }
      return res.status(400).json({ message: `Invalid status update for driver: ${status}` });
    }

    const forwardStatuses = ['collected', 'dropped_at_origin', 'in_transit', 'reached_destination'];
    const isForwardTransition = forwardStatuses.includes(status);

    if (isHandoverBranch) {
      if (['in_transit', 'reached_destination'].includes(status) && booking.paymentStatus !== 'paid') {
        return res.status(400).json({
          message: 'Payment has not been collected. The origin branch must mark the parcel received first.',
        });
      }
    } else if (isForwardTransition && booking.paymentStatus !== 'paid') {
      const { paymentCollected, paymentMethod } = req.body || {};
      if (paymentCollected !== true || !['cash', 'upi'].includes(paymentMethod)) {
        return res.status(400).json({
          message: "Roadside payment collection ('cash' or 'upi') must be confirmed before moving this parcel forward.",
        });
      }
      booking.paymentStatus = 'paid';
      booking.paymentMethod = paymentMethod;
    }

    if (status === 'waiting_for_pickup') {
      if (!booking.waitingSince) {
        booking.waitingSince = new Date();
      }
    } else {
      booking.waitingSince = null;
    }

    booking.status = status;
    await booking.save();

    let finalBooking = booking;
    if (
      booking.paymentStatus === 'paid' &&
      !booking.commissionDeducted &&
      ((!isHandoverBranch && isForwardTransition) || ['in_transit', 'reached_destination'].includes(status))
    ) {
      const deductionResult = await deductCommissionForBooking(booking._id, req.user.userId, 'driver');
      if (deductionResult?.booking) {
        finalBooking = deductionResult.booking;
      }
    }

    // Trigger in-app notification to customer
    const statusLabels = {
      waiting_for_pickup: 'driver is waiting at pickup stop',
      collected: 'has been collected by driver',
      dropped_at_origin: 'has been received at the pickup point',
      loaded_on_bus: 'has been loaded onto the bus',
      in_transit: 'is now in transit',
      reached_destination: 'has reached destination stop',
      unloaded_at_destination: 'has been unloaded at destination hub'
    };
    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} ${statusLabels[status] || status}`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: `Shipment status updated to ${status}`, booking: finalBooking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Confirm Cash Payment (Driver only)
router.patch('/:bookingId/confirm-cash', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can confirm cash payment' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.bus.driver?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only confirm payment for your assigned bus' });
    }

    if (booking.paymentMethod !== 'cash') {
      return res.status(400).json({ message: 'This booking is not marked for cash payment' });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Cash payment has already been confirmed for this booking' });
    }

    booking.paymentStatus = 'paid';
    await booking.save();

    let finalBooking = booking;
    const postPickupStatuses = [
      'collected',
      'dropped_at_origin',
      'loaded_on_bus',
      'in_transit',
      'reached_destination',
      'unloaded_at_destination',
    ];
    if (postPickupStatuses.includes(booking.status) && !booking.commissionDeducted) {
      const deductionResult = await deductCommissionForBooking(booking._id, req.user.userId, 'driver');
      if (deductionResult?.booking) {
        finalBooking = deductionResult.booking;
      }
    }

    res.status(200).json({ message: 'Cash payment confirmed as received', booking: finalBooking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Verify OTP & complete delivery (Driver for mid-road stops, Branch Operator for branch hub stops)
router.patch('/:bookingId/verify-delivery', authMiddleware, async (req, res) => {
  try {
    if (!['driver', 'operator'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only drivers or branch operators can verify delivery' });
    }

    const { otp, deliveryPhoto } = req.body;
    if (!otp) return res.status(400).json({ message: 'OTP is required' });

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const collectionStop = booking.bus?.stops?.find(
      (s) => s.placeName === booking.collectionStop.placeName
    );
    const isBranchStop = collectionStop?.stopType === 'branch';

    // Role-specific stop type authorization
    if (req.user.role === 'driver') {
      if (booking.bus.driver?.toString() !== req.user.userId) {
        return res.status(403).json({ message: 'You can only verify delivery for your assigned bus' });
      }

      if (isBranchStop) {
        return res.status(403).json({
          message: 'This parcel is delivered at a branch hub. Only the destination branch staff can verify delivery.',
        });
      }
    } else if (req.user.role === 'operator') {
      const caller = await User.findById(req.user.userId).select('parentOperator role');
      const isParentOperator = caller && !caller.parentOperator;
      const scopeIds = await getOperatorScopeIds(req.user.userId);

      if (isBranchStop) {
        const isAuthorized =
          (collectionStop.linkedBranch && collectionStop.linkedBranch.toString() === req.user.userId) ||
          (isParentOperator && collectionStop.linkedBranch && scopeIds.includes(collectionStop.linkedBranch.toString()));

        if (!isAuthorized) {
          return res.status(403).json({
            message: 'Only the specific branch linked to the destination hub (or parent company operator) can verify delivery for this parcel.',
          });
        }
      } else {
        if (!scopeIds.includes(booking.bus.operator.toString())) {
          return res.status(403).json({
            message: 'You can only verify deliveries for buses operated by your company fleet.',
          });
        }
      }
    }

    if (!['reached_destination', 'unloaded_at_destination'].includes(booking.status)) {
      return res.status(400).json({ message: 'Parcel must reach destination stop or destination hub before delivery verification' });
    }

    if (booking.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'Payment must be completed before verifying delivery' });
    }

    if (booking.otp !== otp.toString().trim()) {
      return res.status(400).json({ message: 'Incorrect OTP. Verification failed.' });
    }

    booking.status = 'delivered';
    if (deliveryPhoto) {
      booking.deliveryPhoto = deliveryPhoto;
    }
    await booking.save();

    // Final idempotent safety net: ensure no delivered parcel escapes commission
    let finalBooking = booking;
    if (!booking.commissionDeducted) {
      const deductionResult = await deductCommissionForBooking(booking._id, req.user.userId, req.user.role);
      if (deductionResult?.booking) {
        finalBooking = deductionResult.booking;
      }
    }

    // Trigger in-app notification to customer
    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} has been successfully delivered!`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: 'Delivery verified successfully! Parcel delivered.', booking: finalBooking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Submit rating & review for delivered parcel (Customer only)
router.patch('/:bookingId/rate', authMiddleware, async (req, res) => {
  try {
    const { rating, reviewText } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be a number between 1 and 5' });
    }

    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.customer.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only rate your own delivered bookings' });
    }

    if (booking.status !== 'delivered') {
      return res.status(400).json({ message: 'You can only rate a booking after it has been delivered' });
    }

    booking.rating = rating;
    booking.reviewText = reviewText ? reviewText.trim() : null;
    await booking.save();

    res.status(200).json({ message: 'Rating and review submitted successfully!', booking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;