const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const authMiddleware = require('../middleware/auth');

// POST /api/complaint/create (Customer only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can submit complaints' });
    }

    const { subject, description, relatedBookingId } = req.body;

    if (!subject || !description) {
      return res.status(400).json({ message: 'Subject and description are required' });
    }

    const complaint = new Complaint({
      customer: req.user.userId,
      relatedBookingId: relatedBookingId || null,
      subject: subject.trim(),
      description: description.trim(),
    });

    await complaint.save();
    return res.status(201).json({ message: 'Complaint submitted successfully', complaint });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/complaint/my-complaints (Customer only)
router.get('/my-complaints', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can view their complaints' });
    }

    const complaints = await Complaint.find({ customer: req.user.userId })
      .populate('relatedBookingId')
      .sort({ createdAt: -1 });

    return res.status(200).json({ complaints });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
