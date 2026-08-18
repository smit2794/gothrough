const express = require('express');
const router = express.Router();
const JoinRequest = require('../models/JoinRequest');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');

// GET /api/join-request/operators (Driver-only: Browse approved operators)
router.get('/operators', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view available operators' });
    }

    const operators = await User.find({
      role: 'operator',
      verificationStatus: 'approved',
      parentOperator: null,
    }).select('_id name email mobile');

    return res.status(200).json({ operators });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/join-request/create (Driver-only: Send join request to operator)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can send join requests' });
    }

    const { operatorId } = req.body;
    if (!operatorId) {
      return res.status(400).json({ message: 'Operator ID is required' });
    }

    // Check 1: Does driver already have a pending request to ANY operator?
    const existingPending = await JoinRequest.findOne({
      driver: req.user.userId,
      status: 'pending',
    });

    if (existingPending) {
      return res.status(400).json({
        message: 'You already have a pending join request. Please wait for a response before sending another.',
      });
    }

    // Check 2: Is driver already associated with an operator?
    const driverUser = await User.findById(req.user.userId);
    if (driverUser && driverUser.operator) {
      return res.status(400).json({
        message: 'You are already associated with an operator.',
      });
    }

    // Verify target operator exists and is approved
    const targetOperator = await User.findOne({
      _id: operatorId,
      role: 'operator',
      verificationStatus: 'approved',
    });

    if (!targetOperator) {
      return res.status(404).json({ message: 'Target operator company not found or not approved' });
    }

    const newRequest = new JoinRequest({
      driver: req.user.userId,
      operator: operatorId,
      status: 'pending',
    });

    await newRequest.save();
    await newRequest.populate('operator', 'name email mobile');

    return res.status(201).json({
      message: `Join request submitted to ${targetOperator.name}!`,
      request: newRequest,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/join-request/my-request (Driver-only: Current request & association status)
router.get('/my-request', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view join request status' });
    }

    const driverUser = await User.findById(req.user.userId).populate('operator', 'name email mobile');

    const latestRequest = await JoinRequest.findOne({ driver: req.user.userId })
      .populate('operator', 'name email mobile')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      currentOperator: driverUser?.operator || null,
      request: latestRequest || null,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/join-request/incoming (Operator-only: Pending join requests across company scope)
router.get('/incoming', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view incoming join requests' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const requests = await JoinRequest.find({
      operator: { $in: scopeIds },
      status: 'pending',
    })
      .populate('driver', 'name mobile email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ requests });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/join-request/:requestId/respond (Operator-only: Approve/Reject join request)
router.patch('/:requestId/respond', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can respond to join requests' });
    }

    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "Decision must be either 'approved' or 'rejected'" });
    }

    const joinRequest = await JoinRequest.findById(req.params.requestId);
    if (!joinRequest) {
      return res.status(404).json({ message: 'Join request not found' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    if (!scopeIds.includes(joinRequest.operator.toString())) {
      return res.status(403).json({ message: 'You do not have permission to respond to this request' });
    }

    if (joinRequest.status !== 'pending') {
      return res.status(400).json({ message: `Request has already been ${joinRequest.status}` });
    }

    joinRequest.status = decision;
    joinRequest.respondedAt = new Date();
    await joinRequest.save();

    if (decision === 'approved') {
      // Associate driver with the top-level parent company ID for company-wide sharing
      const targetOp = await User.findById(joinRequest.operator);
      const parentId = targetOp?.parentOperator || targetOp?._id || req.user.userId;
      await User.findByIdAndUpdate(joinRequest.driver, {
        operator: parentId,
      });
    }

    await joinRequest.populate('driver', 'name email mobile');

    return res.status(200).json({
      message: `Driver request ${decision === 'approved' ? 'approved' : 'rejected'} successfully!`,
      request: joinRequest,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
