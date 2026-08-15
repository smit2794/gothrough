const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Bus = require('../models/Bus');
const authMiddleware = require('../middleware/auth');

// Get drivers belonging to this operator's company (Operator only)
router.get('/drivers', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view the driver list' });
    }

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

    const drivers = await User.find({ role: 'driver', operator: req.user.userId }).select('_id name mobile email operator');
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

    const buses = await Bus.find({ operator: req.user.userId, driver: { $ne: null } })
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

    if (!driver || driver.role !== 'driver') {
      return res.status(404).json({ message: 'Driver not found' });
    }

    if (!driver.operator || driver.operator.toString() !== req.user.userId) {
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
