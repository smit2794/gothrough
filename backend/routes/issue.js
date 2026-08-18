const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

// Explicit Model Imports
const Issue = require('../models/Issue');
const Bus = require('../models/Bus');
const Booking = require('../models/Booking');
const { createNotification } = require('../utils/createNotification');
const { getOperatorScopeIds } = require('../utils/getOperatorScope');

// ---------------------------------------------------------------------
// STATIC / NAMED ROUTES (Must be placed before parameterized routes)
// ---------------------------------------------------------------------

// Report a new issue (Driver only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only assigned drivers can report issues' });
    }

    const { busId, relatedBookingId, category, description } = req.body;

    if (!busId || !category || !description) {
      return res.status(400).json({ message: 'Bus ID, category, and description are required' });
    }

    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (bus.driver?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only report issues for buses assigned to you' });
    }

    // Optional booking validation
    let validBookingId = null;
    if (relatedBookingId) {
      const booking = await Booking.findById(relatedBookingId);
      if (booking) {
        validBookingId = booking._id;
      }
    }

    const issue = new Issue({
      reportedBy: req.user.userId,
      bus: bus._id,
      relatedBookingId: validBookingId,
      category,
      description: description.trim(),
    });

    await issue.save();

    // Trigger notification to the bus operator
    if (bus.operator) {
      const shortDesc = description.trim().slice(0, 80);
      const notifMsg = `New issue reported on bus ${bus.busNumber}: ${category.replace(/_/g, ' ')} — ${shortDesc}${description.length > 80 ? '...' : ''}`;
      await createNotification(bus.operator, notifMsg, 'general', validBookingId);
    }

    const populated = await Issue.findById(issue._id).populate('bus', 'busNumber journeyDate').populate('relatedBookingId');

    res.status(201).json({ message: 'Issue reported successfully!', issue: populated });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all issues reported by the logged-in driver (Driver only)
router.get('/my-reports', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can view reported issues' });
    }

    const issues = await Issue.find({ reportedBy: req.user.userId })
      .populate('bus', 'busNumber journeyDate stops')
      .populate('relatedBookingId', '_id receiverName fare status')
      .sort({ createdAt: -1 });

    res.status(200).json({ issues });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all issues for buses belonging to the logged-in operator's company (Operator only)
router.get('/operator-issues', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can view reported bus issues' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    const operatorBuses = await Bus.find({ operator: { $in: scopeIds } }).select('_id');
    const busIds = operatorBuses.map((b) => b._id);

    const issues = await Issue.find({ bus: { $in: busIds } })
      .populate('reportedBy', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .populate('relatedBookingId', '_id receiverName fare status')
      .sort({ status: 1, createdAt: -1 }); // 'open' before 'resolved'

    res.status(200).json({ issues });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ---------------------------------------------------------------------
// PARAMETERIZED ROUTES
// ---------------------------------------------------------------------

// Resolve an issue (Operator only)
router.patch('/:issueId/resolve', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can resolve reported issues' });
    }

    const { operatorResponse } = req.body;

    const issue = await Issue.findById(req.params.issueId).populate('bus');
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const scopeIds = await getOperatorScopeIds(req.user.userId);
    if (!scopeIds.includes(issue.bus.operator.toString())) {
      return res.status(403).json({ message: 'You can only resolve issues for your company buses' });
    }

    issue.status = 'resolved';
    issue.operatorResponse = operatorResponse ? operatorResponse.trim() : 'Resolved by operator';
    issue.resolvedAt = new Date();
    await issue.save();

    const updated = await Issue.findById(issue._id)
      .populate('reportedBy', 'name mobile email')
      .populate('bus', 'busNumber journeyDate stops')
      .populate('relatedBookingId', '_id receiverName fare status');

    res.status(200).json({ message: 'Issue marked as resolved!', issue: updated });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
