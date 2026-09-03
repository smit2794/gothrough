const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Bus = require('../models/Bus');
const authMiddleware = require('../middleware/auth');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');

// Create a branch account (Parent Operator only)
router.post('/create-branch', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can create branch accounts' });
    }

    const requestingUser = await User.findById(req.user.userId);
    if (!requestingUser || requestingUser.parentOperator !== null) {
      return res.status(403).json({ message: 'Branch accounts cannot create sub-branches. Only parent companies can manage branches.' });
    }

    const { branchName, email, password, mobile, shopAddress, contactPersonName } = req.body;
    if (!branchName || !email || !password || !mobile) {
      return res.status(400).json({ message: 'All fields (branchName, email, password, mobile) are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Email address is already registered.' });
    }

    if (!/^\d{10}$/.test(mobile.toString().trim())) {
      return res.status(400).json({ message: 'Mobile number must be a valid 10-digit number.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newBranch = new User({
      name: branchName.trim(),
      email: normalizedEmail,
      mobile: mobile.toString().trim(),
      password: hashedPassword,
      role: 'operator',
      verificationStatus: 'approved', // Branch inherits parent's approved status
      parentOperator: req.user.userId,
      shopAddress: shopAddress ? shopAddress.trim() : null,
      contactPersonName: contactPersonName ? contactPersonName.trim() : null,
    });

    await newBranch.save();

    res.status(201).json({
      message: 'Branch account created successfully',
      branch: {
        _id: newBranch._id,
        name: newBranch.name,
        email: newBranch.email,
        mobile: newBranch.mobile,
        parentOperator: newBranch.parentOperator,
        verificationStatus: newBranch.verificationStatus,
        shopAddress: newBranch.shopAddress,
        contactPersonName: newBranch.contactPersonName,
        createdAt: newBranch.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get list of branch accounts (Parent Operator only)
router.get('/my-branches', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view branches' });
    }

    const requestingUser = await User.findById(req.user.userId);
    if (!requestingUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const companyBranches = await User.find({ _id: { $in: scopeIds }, role: 'operator' })
      .select('_id name email mobile verificationStatus shopAddress contactPersonName createdAt parentOperator')
      .sort({ createdAt: 1 });

    if (requestingUser.parentOperator !== null) {
      return res.status(200).json({ branches: [], companyBranches, isBranch: true });
    }

    const branches = await User.find({ parentOperator: req.user.userId })
      .select('_id name email mobile verificationStatus shopAddress contactPersonName createdAt')
      .sort({ createdAt: -1 });

    res.status(200).json({ branches, companyBranches, isBranch: false });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update own shop/hub details (Any Operator)
router.patch('/update-shop-details', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can update shop details' });
    }

    const { shopAddress, contactPersonName } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      {
        shopAddress: shopAddress !== undefined ? (shopAddress.trim() || null) : undefined,
        contactPersonName: contactPersonName !== undefined ? (contactPersonName.trim() || null) : undefined,
      },
      { new: true, runValidators: true }
    ).select('shopAddress contactPersonName');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'Shop/hub details updated successfully',
      user: {
        shopAddress: updatedUser.shopAddress,
        contactPersonName: updatedUser.contactPersonName,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update a branch's shop/hub details (Parent Operator only)
router.patch('/branch/:branchId/shop-details', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can update branch shop details' });
    }

    const requestingUser = await User.findById(req.user.userId);
    if (!requestingUser || requestingUser.parentOperator !== null) {
      return res.status(403).json({ message: 'Only parent operators can update branch shop details' });
    }

    const { branchId } = req.params;
    const branch = await User.findById(branchId);
    if (!branch) {
      return res.status(404).json({ message: 'Branch account not found' });
    }

    if (!branch.parentOperator || branch.parentOperator.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only update shop details for your own branches' });
    }

    const { shopAddress, contactPersonName } = req.body;

    branch.shopAddress = shopAddress !== undefined ? (shopAddress.trim() || null) : branch.shopAddress;
    branch.contactPersonName = contactPersonName !== undefined ? (contactPersonName.trim() || null) : branch.contactPersonName;
    await branch.save();

    res.status(200).json({
      message: 'Branch shop details updated successfully',
      branch: {
        _id: branch._id,
        shopAddress: branch.shopAddress,
        contactPersonName: branch.contactPersonName,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Remove a branch account (Parent Operator only)
router.delete('/branch/:branchId', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can remove branches' });
    }

    const requestingUser = await User.findById(req.user.userId);
    if (!requestingUser || requestingUser.parentOperator !== null) {
      return res.status(403).json({ message: 'Only parent operators can remove branch accounts' });
    }

    const { branchId } = req.params;
    const branch = await User.findById(branchId);
    if (!branch) {
      return res.status(404).json({ message: 'Branch account not found' });
    }

    if (!branch.parentOperator || branch.parentOperator.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only remove branches belonging to your company' });
    }

    // Deletion safety check: block removal if branch has active or scheduled buses
    const activeBuses = await Bus.find({
      operator: branchId,
      status: { $in: ['scheduled', 'in_progress'] },
      cancelledByOperator: { $ne: true },
    }).select('busNumber');

    if (activeBuses.length > 0) {
      const busNumbers = activeBuses.map((b) => b.busNumber).join(', ');
      return res.status(400).json({
        message: `Cannot remove branch while it has active or scheduled buses (${busNumbers}). Reassign or cancel those buses first.`,
      });
    }

    await User.findByIdAndDelete(branchId);

    res.status(200).json({ message: 'Branch account removed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get drivers belonging to this operator's company (Operator only)
router.get('/drivers', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view the driver list' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);

    // Deterministic legacy migration for unassigned drivers
    const unassignedDrivers = await User.find({ role: 'driver', operator: null });
    for (const d of unassignedDrivers) {
      const assignedBuses = await Bus.find({ driver: d._id }).select('operator');
      const distinctOperators = Array.from(new Set(assignedBuses.map((b) => b.operator.toString())));
      if (distinctOperators.length === 1) {
        d.operator = distinctOperators[0];
        await d.save();
      }
    }

    const drivers = await User.find({ role: 'driver', operator: { $in: scopeIds } }).select('_id name mobile email operator');
    res.status(200).json({ drivers });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get unique drivers ever assigned to this operator's buses with assigned bus count (Operator only)
router.get('/my-drivers-history', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view driver history' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const buses = await Bus.find({ operator: { $in: scopeIds }, driver: { $ne: null } })
      .populate('driver', '_id name mobile email');

    const driverMap = {};

    buses.forEach((b) => {
      if (b.driver && b.driver._id) {
        const dId = b.driver._id.toString();
        if (!driverMap[dId]) {
          driverMap[dId] = {
            _id: b.driver._id,
            name: b.driver.name,
            mobile: b.driver.mobile,
            email: b.driver.email,
            assignedBusCount: 0,
          };
        }
        driverMap[dId].assignedBusCount++;
      }
    });

    const drivers = Object.values(driverMap).sort((a, b) => b.assignedBusCount - a.assignedBusCount);

    res.status(200).json({ drivers });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Disconnect a driver from operator's company fleet (Operator only)
router.patch('/disconnect-driver/:driverId', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can disconnect drivers from their company' });
    }

    const { driverId } = req.params;
    const driver = await User.findById(driverId);
    const scopeIds = await getOperatorScopeIds(req.user.userId);

    if (!driver || driver.role !== 'driver') {
      return res.status(404).json({ message: 'Driver not found' });
    }

    if (!driver.operator || !scopeIds.includes(driver.operator.toString())) {
      return res.status(403).json({ message: 'This driver is not associated with your company' });
    }

    // Check active/upcoming bus assignments
    const activeBuses = await Bus.find({
      driver: driverId,
      status: { $nin: ['completed', 'cancelled'] },
      cancelledByOperator: { $ne: true },
    }).select('busNumber');

    if (activeBuses.length > 0) {
      const busNumbers = activeBuses.map((b) => b.busNumber).join(', ');
      return res.status(400).json({
        message: `This driver has active or upcoming bus assignments (${busNumbers}). Please reassign or complete those journeys before disconnecting.`,
      });
    }

    driver.operator = null;
    await driver.save();

    return res.status(200).json({
      message: `Driver ${driver.name} has been disconnected from your company fleet.`,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Leave current operator company (Driver only)
router.patch('/leave-operator', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can leave an operator company' });
    }

    const driverUser = await User.findById(req.user.userId);
    if (!driverUser || !driverUser.operator) {
      return res.status(400).json({ message: 'You are not currently associated with any operator company.' });
    }

    // Check active/upcoming bus assignments
    const activeBuses = await Bus.find({
      driver: req.user.userId,
      status: { $nin: ['completed', 'cancelled'] },
      cancelledByOperator: { $ne: true },
    }).select('busNumber');

    if (activeBuses.length > 0) {
      const busNumbers = activeBuses.map((b) => b.busNumber).join(', ');
      return res.status(400).json({
        message: `You have active or upcoming bus assignments (${busNumbers}). Please ask your operator to reassign or complete those journeys before leaving.`,
      });
    }

    driverUser.operator = null;
    await driverUser.save();

    return res.status(200).json({
      message: 'You have successfully left the operator company.',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
