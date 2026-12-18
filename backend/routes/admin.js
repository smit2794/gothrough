const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const Bus = require('../models/Bus');
const Booking = require('../models/Booking');
const Issue = require('../models/Issue');
const Complaint = require('../models/Complaint');
const PlatformSettings = require('../models/PlatformSettings');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const { createNotification } = require('../utils/createNotification');
const { updateBusesStatus } = require('../utils/busStatus');
const { creditWallet, debitWallet, getCompanyParentId } = require('../utils/walletService');

// ==========================================
// PHASE 1 — ADMIN AUTHENTICATION
// ==========================================

// POST /api/admin/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const envUsername = process.env.ADMIN_USERNAME;
    const envPassword = process.env.ADMIN_PASSWORD;

    if (username !== envUsername || password !== envPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: 'admin', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Admin login successful',
      token,
      role: 'admin',
      name: 'Admin',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 2 — ADMIN DASHBOARD STATS
// ==========================================

// GET /api/admin/dashboard-stats (Admin only)
router.get('/dashboard-stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    // 1. User counts
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalDrivers = await User.countDocuments({ role: 'driver' });
    const totalOperators = await User.countDocuments({ role: 'operator' });
    const totalUsersCount = totalCustomers + totalDrivers + totalOperators;

    // 2. 7-day signups
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newSignups7Days = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

    // 3. Buses
    const totalBuses = await Bus.countDocuments();
    const scheduledBuses = await Bus.countDocuments({ status: 'scheduled' });
    const inProgressBuses = await Bus.countDocuments({ status: 'in_progress' });
    const completedBuses = await Bus.countDocuments({ status: 'completed' });
    const cancelledBuses = await Bus.countDocuments({ status: 'cancelled' });

    // 4. Bookings & Revenue
    const totalBookings = await Booking.countDocuments();
    const paidBookings = await Booking.find({
      paymentStatus: 'paid',
      status: { $ne: 'cancelled' },
    }).select('fare');
    const totalPlatformRevenue = paidBookings.reduce((sum, b) => sum + (b.fare || 0), 0);

    // 5. Pending Verifications (Operators only, including legacy missing status)
    const pendingVerifications = await User.countDocuments({
      role: 'operator',
      $or: [
        { verificationStatus: 'pending' },
        { verificationStatus: { $exists: false } },
        { verificationStatus: null },
      ],
    });

    // 6. Open Issues
    const openIssues = await Issue.countDocuments({ status: 'open' });

    // 7. Recent Activity (last 10 combined events)
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('name email role createdAt');
    const recentBookings = await Booking.find().sort({ createdAt: -1 }).limit(5).populate('customer', 'name').select('fare status createdAt customer');
    const recentIssues = await Issue.find().sort({ createdAt: -1 }).limit(5).select('issueType status createdAt description');

    const activity = [
      ...recentUsers.map(u => ({ type: 'user_signup', text: `New ${u.role} registered: ${u.name} (${u.email})`, createdAt: u.createdAt })),
      ...recentBookings.map(b => ({ type: 'new_booking', text: `Booking #${b._id.toString().slice(-6)} placed (${b.customer?.name || 'Customer'}, ₹${b.fare})`, createdAt: b.createdAt })),
      ...recentIssues.map(i => ({ type: 'issue_reported', text: `Issue reported: ${i.issueType} (${i.status})`, createdAt: i.createdAt })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);

    return res.status(200).json({
      stats: {
        users: {
          total: totalUsersCount,
          customers: totalCustomers,
          drivers: totalDrivers,
          operators: totalOperators,
          newSignups7Days,
        },
        buses: {
          total: totalBuses,
          scheduled: scheduledBuses,
          inProgress: inProgressBuses,
          completed: completedBuses,
          cancelled: cancelledBuses,
        },
        bookings: {
          total: totalBookings,
          revenue: totalPlatformRevenue,
        },
        pendingVerifications,
        openIssues,
      },
      recentActivity: activity,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 3 — USER VERIFICATION (OPERATORS & DRIVERS)
// ==========================================

// GET /api/admin/pending-users (Admin only)
router.get('/pending-users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const pendingUsers = await User.find({
      role: 'operator',
      $or: [
        { verificationStatus: 'pending' },
        { verificationStatus: { $exists: false } },
        { verificationStatus: null },
      ],
    }).select('-password').sort({ createdAt: -1 });

    return res.status(200).json({ pendingUsers });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/admin/users/:userId/verify (Admin only)
router.patch('/users/:userId/verify', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "Decision must be 'approved' or 'rejected'" });
    }

    const userToVerify = await User.findById(req.params.userId);
    if (!userToVerify) {
      return res.status(404).json({ message: 'User not found' });
    }

    userToVerify.verificationStatus = decision;
    await userToVerify.save();

    await createNotification(
      userToVerify._id,
      `Your ${userToVerify.role} account verification has been ${decision} by System Admin.`,
      'general'
    );

    return res.status(200).json({
      message: `User account ${decision} successfully`,
      user: {
        _id: userToVerify._id,
        name: userToVerify.name,
        email: userToVerify.email,
        role: userToVerify.role,
        verificationStatus: userToVerify.verificationStatus,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 4 — USER MANAGEMENT & SUSPENSION
// ==========================================

// GET /api/admin/users (Admin only, searchable/filterable)
router.get('/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { search, role } = req.query;
    const filter = {};

    if (role && ['customer', 'driver', 'operator'].includes(role)) {
      filter.role = role;
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { mobile: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .populate('parentOperator', 'name email')
      .select('-password')
      .sort({ createdAt: -1 });

    const customers = users.filter((u) => u.role === 'customer');
    const drivers = users.filter((u) => u.role === 'driver');
    const operators = users.filter((u) => u.role === 'operator');

    const operatorCompanies = [];
    const parentMap = {};

    // First pass: add all parent operators
    operators.forEach((op) => {
      if (!op.parentOperator) {
        const pObj = { parent: op, branches: [] };
        parentMap[op._id.toString()] = pObj;
        operatorCompanies.push(pObj);
      }
    });

    // Second pass: attach branches to parent or handle search-isolated branches
    operators.forEach((op) => {
      if (op.parentOperator) {
        const parentId = op.parentOperator._id
          ? op.parentOperator._id.toString()
          : op.parentOperator.toString();

        if (parentMap[parentId]) {
          parentMap[parentId].branches.push(op);
        } else {
          // Parent omitted due to search filter, render branch under parent company entry
          operatorCompanies.push({
            parent: {
              _id: parentId,
              name: op.parentOperator.name || 'Parent Company',
              email: op.parentOperator.email || '',
              role: 'operator',
              verificationStatus: 'approved',
              isPartial: true,
            },
            branches: [op],
          });
        }
      }
    });

    return res.status(200).json({ users, customers, drivers, operatorCompanies });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/admin/users/:userId/suspend (Admin only)
router.patch('/users/:userId/suspend', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (typeof req.body.isSuspended === 'boolean') {
      targetUser.isSuspended = req.body.isSuspended;
    } else {
      targetUser.isSuspended = !targetUser.isSuspended;
    }

    await targetUser.save();

    await createNotification(
      targetUser._id,
      targetUser.isSuspended
        ? 'Your account has been suspended by System Admin.'
        : 'Your account suspension has been lifted by System Admin.',
      'general'
    );

    return res.status(200).json({
      message: targetUser.isSuspended ? 'User account suspended' : 'User account unsuspended',
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        isSuspended: targetUser.isSuspended,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 5 — PLATFORM-WIDE BOOKINGS & BUSES
// ==========================================

// GET /api/admin/bookings (Admin only, customer-grouped summary)
router.get('/bookings', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { search } = req.query;

    const allBookings = await Booking.find()
      .populate('customer', 'name email mobile')
      .sort({ createdAt: -1 });

    const customerMap = {};

    allBookings.forEach((b) => {
      if (b.customer && b.customer._id) {
        const cId = b.customer._id.toString();
        if (!customerMap[cId]) {
          customerMap[cId] = {
            _id: b.customer._id,
            name: b.customer.name,
            email: b.customer.email,
            mobile: b.customer.mobile,
            totalBookings: 0,
            totalSpent: 0,
            latestBookingDate: b.createdAt,
          };
        }
        customerMap[cId].totalBookings++;
        customerMap[cId].totalSpent += (b.fare || 0);
      }
    });

    let customers = Object.values(customerMap).sort((a, b) => new Date(b.latestBookingDate) - new Date(a.latestBookingDate));

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      customers = customers.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.mobile?.toLowerCase().includes(q)
      );
    }

    return res.status(200).json({ customers });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/customers/:customerId/bookings (Admin only, detailed customer bookings)
router.get('/customers/:customerId/bookings', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const customer = await User.findById(req.params.customerId).select('name email mobile');
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const bookings = await Booking.find({ customer: req.params.customerId })
      .populate('customer', 'name email mobile')
      .populate({
        path: 'bus',
        populate: [
          {
            path: 'operator',
            select: 'name email mobile parentOperator',
            populate: { path: 'parentOperator', select: 'name email' },
          },
          { path: 'driver', select: 'name mobile' },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ customer, bookings });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/buses (Admin only, filterable & grouped by busNumber)
router.get('/buses', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { status, operator, busNumber, date, place } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (operator && operator !== 'all') {
      filter.operator = operator;
    }

    if (busNumber && busNumber.trim()) {
      filter.busNumber = { $regex: busNumber.trim(), $options: 'i' };
    }

    if (place && place.trim()) {
      filter['stops.placeName'] = { $regex: place.trim(), $options: 'i' };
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
      .populate({
        path: 'operator',
        select: 'name email mobile parentOperator',
        populate: { path: 'parentOperator', select: 'name email' },
      })
      .populate('driver', 'name mobile email')
      .sort({ journeyDate: -1, createdAt: -1 });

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

    return res.status(200).json({ groups, buses });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 6 — PLATFORM-WIDE ISSUE RESOLUTION
// ==========================================

// GET /api/admin/issues (Admin only)
router.get('/issues', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { status } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    const issues = await Issue.find(filter)
      .populate('reportedBy', 'name email mobile role')
      .populate({
        path: 'bus',
        populate: {
          path: 'operator',
          select: 'name email mobile parentOperator',
          populate: { path: 'parentOperator', select: 'name email' },
        },
      })
      .populate('relatedBookingId')
      .sort({ createdAt: -1 });

    return res.status(200).json({ issues });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/admin/issues/:issueId/resolve (Admin only)
router.patch('/issues/:issueId/resolve', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { responseText } = req.body;
    if (!responseText || !responseText.trim()) {
      return res.status(400).json({ message: 'Resolution response text is required' });
    }

    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    issue.status = 'resolved';
    issue.operatorResponse = `[Admin Resolved]: ${responseText.trim()}`;
    issue.resolvedAt = new Date();
    await issue.save();

    if (issue.reportedBy) {
      await createNotification(
        issue.reportedBy,
        `Your reported issue regarding bus journey has been resolved by System Admin: "${responseText.trim()}"`,
        'general'
      );
    }

    return res.status(200).json({
      message: 'Issue resolved successfully by Admin',
      issue,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 7 — CUSTOMER COMPLAINTS RESOLUTION
// ==========================================

// GET /api/admin/complaints (Admin only)
router.get('/complaints', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { status } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    const complaints = await Complaint.find(filter)
      .populate('customer', 'name email mobile')
      .populate('relatedBookingId')
      .sort({ createdAt: -1 });

    return res.status(200).json({ complaints });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/admin/complaints/:id/resolve (Admin only)
router.patch('/complaints/:id/resolve', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const { adminResponse } = req.body;
    if (!adminResponse || !adminResponse.trim()) {
      return res.status(400).json({ message: 'Admin response text is required' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.status = 'resolved';
    complaint.adminResponse = adminResponse.trim();
    complaint.resolvedAt = new Date();
    await complaint.save();

    if (complaint.customer) {
      await createNotification(
        complaint.customer,
        `Your complaint regarding "${complaint.subject}" has been resolved by System Admin: "${adminResponse.trim()}"`,
        'general'
      );
    }

    return res.status(200).json({
      message: 'Complaint resolved successfully',
      complaint,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==========================================
// PHASE 8 — PLATFORM SETTINGS & OVERVIEW
// ==========================================

// GET /api/admin/public-settings (Public access for banners & settings)
router.get('/public-settings', async (req, res) => {
  try {
    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = new PlatformSettings({});
      await settings.save();
    }
    return res.status(200).json({ settings });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/settings (Admin only)
router.get('/settings', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = new PlatformSettings({});
      await settings.save();
    }

    return res.status(200).json({ settings });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/admin/settings (Admin only)
router.patch('/settings', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = new PlatformSettings({});
    }

    const {
      platformFeePercentage,
      maintenanceMode,
      bannedItemTypes,
      maxParcelWeightKg,
      defaultCancellationFee,
      minWalletBalance,
      announcementBanner,
    } = req.body;

    if (typeof platformFeePercentage === 'number') settings.platformFeePercentage = platformFeePercentage;
    if (typeof maintenanceMode === 'boolean') settings.maintenanceMode = maintenanceMode;
    if (Array.isArray(bannedItemTypes)) settings.bannedItemTypes = bannedItemTypes;
    if (typeof maxParcelWeightKg === 'number') settings.maxParcelWeightKg = maxParcelWeightKg;
    if (typeof defaultCancellationFee === 'number') settings.defaultCancellationFee = defaultCancellationFee;
    if (typeof minWalletBalance === 'number' && minWalletBalance >= 0) settings.minWalletBalance = minWalletBalance;
    if (announcementBanner && typeof announcementBanner === 'object') {
      if (typeof announcementBanner.text === 'string') settings.announcementBanner.text = announcementBanner.text;
      if (typeof announcementBanner.active === 'boolean') settings.announcementBanner.active = announcementBanner.active;
    }

    await settings.save();

    return res.status(200).json({
      message: 'Platform settings updated successfully',
      settings,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/reports-summary (Admin only)
router.get('/reports-summary', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const [paidBookings, allBookings, settings, commissionTxs] = await Promise.all([
      Booking.find({ paymentStatus: 'paid', status: { $ne: 'cancelled' } }),
      Booking.find(),
      PlatformSettings.findOne(),
      WalletTransaction.find({
        type: { $in: ['commission_deduction', 'commission_refund'] },
      }).select('type amount'),
    ]);

    const commissionPct = settings?.platformFeePercentage ?? 5.0;
    const totalGrossRevenue = paidBookings.reduce((sum, b) => sum + (b.fare || 0), 0);

    let ledgerCommission = 0;
    for (const tx of commissionTxs) {
      if (tx.type === 'commission_deduction') {
        ledgerCommission += Number(tx.amount || 0);
      } else if (tx.type === 'commission_refund') {
        ledgerCommission -= Number(tx.amount || 0);
      }
    }

    let legacyFallbackCommission = 0;
    for (const b of paidBookings) {
      if (b.commissionDeducted !== true) {
        legacyFallbackCommission += Math.round(((b.fare || 0) * commissionPct) / 100);
      }
    }

    const totalPlatformCommission = Math.round((ledgerCommission + legacyFallbackCommission) * 100) / 100;
    const netOperatorRevenue = Math.round((totalGrossRevenue - totalPlatformCommission) * 100) / 100;

    const statusCounts = {
      booking_confirmed: 0,
      waiting_for_pickup: 0,
      in_transit: 0,
      delivered: 0,
      cancelled: 0,
    };

    allBookings.forEach((b) => {
      if (statusCounts[b.status] !== undefined) {
        statusCounts[b.status]++;
      }
    });

    return res.status(200).json({
      report: {
        totalGrossRevenue,
        platformCommissionFeePercentage: commissionPct,
        totalPlatformCommission,
        netOperatorRevenue,
        totalBookingsCount: allBookings.length,
        totalPaidBookingsCount: paidBookings.length,
        statusCounts,
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ============ ADMIN WALLET OVERSIGHT ROUTES ============
// Static routes before parameterized routes

// GET /api/admin/wallets (Admin only — lists all parent operator companies & balances; never creates wallets)
router.get('/wallets', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const [operators, settings] = await Promise.all([
      User.find({ role: 'operator', parentOperator: null })
        .select('name companyName email phone verificationStatus isSuspended createdAt')
        .sort({ createdAt: -1 }),
      PlatformSettings.findOne(),
    ]);

    const minWalletBalance = settings?.minWalletBalance ?? 100;
    const operatorIds = operators.map((op) => op._id);
    const walletDocs = await Wallet.find({ operator: { $in: operatorIds } });

    const walletByOp = new Map();
    for (const w of walletDocs) {
      walletByOp.set(String(w.operator), w);
    }

    const wallets = operators.map((op) => {
      const wallet = walletByOp.get(String(op._id));
      const balance = wallet ? wallet.balance : 0;
      return {
        operatorId: op._id,
        name: op.name,
        companyName: op.companyName,
        email: op.email,
        phone: op.phone,
        verificationStatus: op.verificationStatus,
        isSuspended: op.isSuspended,
        balance,
        walletExists: Boolean(wallet),
        isLow: balance < minWalletBalance,
        updatedAt: wallet ? wallet.updatedAt : null,
      };
    });

    return res.status(200).json({ wallets, minWalletBalance });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/wallets/reconcile (Admin only — detects crash-interrupted commission claims without ledger entries)
router.get('/wallets/reconcile', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    const [deductedBookings, refundedBookings] = await Promise.all([
      Booking.find({ commissionDeducted: true })
        .populate('bus', 'busName busNumber operator')
        .select('_id bus fare commissionRate commissionAmount commissionDeductedAt status'),
      Booking.find({ commissionRefunded: true })
        .populate('bus', 'busName busNumber operator')
        .select('_id bus fare commissionRate commissionAmount commissionRefundedAt status'),
    ]);

    const bookingIdSet = new Set([
      ...deductedBookings.map((b) => String(b._id)),
      ...refundedBookings.map((b) => String(b._id)),
    ]);

    const ledgerEntries = bookingIdSet.size
      ? await WalletTransaction.find({
          booking: { $in: Array.from(bookingIdSet) },
          type: { $in: ['commission_deduction', 'commission_refund'] },
        }).select('booking type')
      : [];

    const hasDeductionTx = new Set();
    const hasRefundTx = new Set();
    for (const tx of ledgerEntries) {
      const bId = String(tx.booking);
      if (tx.type === 'commission_deduction') hasDeductionTx.add(bId);
      if (tx.type === 'commission_refund') hasRefundTx.add(bId);
    }

    const discrepancies = [];
    let missingDeductionsCount = 0;
    let missingRefundsCount = 0;

    for (const b of deductedBookings) {
      if (!hasDeductionTx.has(String(b._id))) {
        missingDeductionsCount += 1;
        discrepancies.push({
          bookingId: b._id,
          issue: 'missing_commission_deduction_tx',
          busName: b.bus?.busName || null,
          busNumber: b.bus?.busNumber || null,
          operatorId: b.bus?.operator || null,
          fare: b.fare,
          commissionAmount: b.commissionAmount,
          commissionRate: b.commissionRate,
          status: b.status,
          flaggedAt: b.commissionDeductedAt,
        });
      }
    }

    for (const b of refundedBookings) {
      if (!hasRefundTx.has(String(b._id))) {
        missingRefundsCount += 1;
        discrepancies.push({
          bookingId: b._id,
          issue: 'missing_commission_refund_tx',
          busName: b.bus?.busName || null,
          busNumber: b.bus?.busNumber || null,
          operatorId: b.bus?.operator || null,
          fare: b.fare,
          commissionAmount: b.commissionAmount,
          commissionRate: b.commissionRate,
          status: b.status,
          flaggedAt: b.commissionRefundedAt,
        });
      }
    }

    return res.status(200).json({
      discrepancies,
      missingDeductionsCount,
      missingRefundsCount,
      checkedAt: new Date(),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/admin/wallets/:operatorId/transactions (Admin only — paginated company ledger; never creates wallet)
router.get('/wallets/:operatorId/transactions', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(req.params.operatorId || '')) {
      return res.status(400).json({ message: 'Invalid operator ID' });
    }

    const { parentId, user } = await getCompanyParentId(req.params.operatorId);
    if (!parentId) {
      return res.status(404).json({ message: 'Operator account not found' });
    }

    const parentUser =
      user && String(user._id) === String(parentId)
        ? user
        : await User.findById(parentId).select('name companyName email');

    const { type, startDate, endDate } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { operator: parentId };
    if (
      type &&
      ['topup', 'commission_deduction', 'commission_refund', 'admin_adjustment'].includes(type)
    ) {
      filter.type = type;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          filter.createdAt.$gte = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = end;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }

    const [wallet, settings, transactions, total] = await Promise.all([
      Wallet.findOne({ operator: parentId }),
      PlatformSettings.findOne(),
      WalletTransaction.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      WalletTransaction.countDocuments(filter),
    ]);

    const balance = wallet ? wallet.balance : 0;
    const minWalletBalance = settings?.minWalletBalance ?? 100;

    return res.status(200).json({
      operator: {
        operatorId: parentId,
        name: parentUser?.name || '',
        companyName: parentUser?.companyName || '',
        email: parentUser?.email || '',
      },
      balance,
      minWalletBalance,
      isLow: balance < minWalletBalance,
      walletExists: Boolean(wallet),
      transactions,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/admin/wallets/:operatorId/adjust (Admin only — manual credit/debit adjustment; debit may go negative)
router.post('/wallets/:operatorId/adjust', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(req.params.operatorId || '')) {
      return res.status(400).json({ message: 'Invalid operator ID' });
    }

    const { direction, amount, reason } = req.body;
    if (!['credit', 'debit'].includes(direction)) {
      return res.status(400).json({ message: 'Direction must be either credit or debit' });
    }

    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: 'Adjustment amount must be greater than 0' });
    }

    if (typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ message: 'Adjustment reason is required' });
    }

    const { parentId } = await getCompanyParentId(req.params.operatorId);
    if (!parentId) {
      return res.status(404).json({ message: 'Operator account not found' });
    }

    const result =
      direction === 'credit'
        ? await creditWallet({
            parentId,
            amount: numAmount,
            type: 'admin_adjustment',
            note: reason.trim(),
            createdBy: null,
            createdByRole: 'admin',
          })
        : await debitWallet({
            parentId,
            amount: numAmount,
            type: 'admin_adjustment',
            note: reason.trim(),
            createdBy: null,
            createdByRole: 'admin',
          });

    return res.status(200).json({
      message: `Wallet ${direction} adjustment applied successfully`,
      balance: result.wallet.balance,
      transaction: result.transaction,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
