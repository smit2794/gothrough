const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Bus = require('../models/Bus');
const PlatformSettings = require('../models/PlatformSettings');
const authMiddleware = require('../middleware/auth');
const { checkAndAutoCancelBookings } = require('../utils/bookingTimeout');
const { createNotification } = require('../utils/createNotification');
const { sendOtpEmail } = require('../utils/sendOtpEmail');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');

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

    // Find all paid cash bookings for this driver's buses
    const cashBookings = await Booking.find({
      bus: { $in: busIds },
      paymentMethod: 'cash',
      paymentStatus: 'paid',
    });

    const todayStr = new Date().toISOString().split('T')[0];

    let todayCashTotal = 0;
    let allTimeCashTotal = 0;
    let todayBookingsCount = 0;

    cashBookings.forEach((b) => {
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
      totalCashBookingsCount: cashBookings.length,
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

    const bookings = await Booking.find({ bus: req.params.busId })
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .sort({ createdAt: -1 });

    res.status(200).json({ bus, bookings });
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
      paymentStatus: 'paid'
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
      online: 0,
      cash: 0
    };

    paidBookings.forEach((b) => {
      if (b.paymentMethod === 'online') {
        revenueByMethod.online += (b.fare || 0);
      } else if (b.paymentMethod === 'cash') {
        revenueByMethod.cash += (b.fare || 0);
      }
    });

    const settings = await PlatformSettings.findOne();
    const platformCommissionFeePercentage = settings?.platformFeePercentage ?? 5.0;
    const platformCommissionAmount = Math.round((totalRevenue * platformCommissionFeePercentage) / 100);
    const netRevenueAfterCommission = totalRevenue - platformCommissionAmount;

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

    const bookings = await Booking.find(query)
      .populate('customer', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .sort({ createdAt: -1 });

    res.status(200).json({ bookings });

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
      booking.refundNote = 'Full refund initiated for online payment (Customer Cancellation)';
    }

    await booking.save();

    res.status(200).json({ message: 'Booking cancelled successfully', booking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update shipment status (Driver only)
router.patch('/:bookingId/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can update shipment status' });
    }

    const { status } = req.body;
    const validStatuses = ['waiting_for_pickup', 'collected', 'in_transit', 'reached_destination'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status update for driver' });
    }

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.bus.driver?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only update bookings for your assigned bus' });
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

    // Trigger in-app notification to customer
    const statusLabels = {
      waiting_for_pickup: 'driver is waiting at pickup stop',
      collected: 'has been collected by driver',
      in_transit: 'is now in transit',
      reached_destination: 'has reached destination stop'
    };
    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} ${statusLabels[status] || status}`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: `Shipment status updated to ${status}`, booking });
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

    booking.paymentStatus = 'paid';
    await booking.save();

    res.status(200).json({ message: 'Cash payment confirmed as received', booking });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Verify OTP & complete delivery (Driver only)
router.patch('/:bookingId/verify-delivery', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can verify delivery' });
    }

    const { otp, deliveryPhoto } = req.body;
    if (!otp) return res.status(400).json({ message: 'OTP is required' });

    const booking = await Booking.findById(req.params.bookingId).populate('bus');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.bus.driver?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only verify delivery for your assigned bus' });
    }

    if (booking.status !== 'reached_destination') {
      return res.status(400).json({ message: 'Parcel must reach destination stop before delivery verification' });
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

    // Trigger in-app notification to customer
    await createNotification(
      booking.customer,
      `Your parcel on bus ${booking.bus.busNumber} has been successfully delivered!`,
      'booking_update',
      booking._id
    );

    res.status(200).json({ message: 'Delivery verified successfully! Parcel delivered.', booking });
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

// Process Payment for Booking (Customer only)
router.patch('/:bookingId/pay', authMiddleware, async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    if (!paymentMethod) {
      return res.status(400).json({ message: 'Payment method is required' });
    }

    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.customer.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only process payment for your own bookings' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot process payment for a cancelled booking' });
    }

    if (paymentMethod === 'cash') {
      booking.paymentMethod = 'cash';
      booking.paymentStatus = 'pending';
    } else {
      booking.paymentMethod = paymentMethod;
      booking.paymentStatus = 'paid';
    }

    await booking.save();

    res.status(200).json({
      message: paymentMethod === 'cash' ? 'Cash payment selection recorded' : 'Payment successful',
      booking
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;