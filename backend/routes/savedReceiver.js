const express = require('express');
const router = express.Router();
const SavedReceiver = require('../models/SavedReceiver');
const authMiddleware = require('../middleware/auth');

// Create a new saved receiver (Customer only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    const { name, mobile } = req.body;

    if (!name || !mobile) {
      return res.status(400).json({ message: 'Receiver name and mobile number are required' });
    }

    if (!/^\d{10}$/.test(mobile.toString().trim())) {
      return res.status(400).json({ message: 'Receiver mobile must be a valid 10-digit number' });
    }

    // Check if already saved for this customer
    const existing = await SavedReceiver.findOne({
      customer: req.user.userId,
      mobile: mobile.trim()
    });

    if (existing) {
      // Update name if mobile exists
      existing.name = name.trim();
      await existing.save();
      return res.status(200).json({ message: 'Saved receiver updated', receiver: existing });
    }

    const newReceiver = new SavedReceiver({
      customer: req.user.userId,
      name: name.trim(),
      mobile: mobile.trim()
    });

    await newReceiver.save();
    res.status(201).json({ message: 'Receiver saved successfully', receiver: newReceiver });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all saved receivers for the logged-in customer
router.get('/my-receivers', authMiddleware, async (req, res) => {
  try {
    const receivers = await SavedReceiver.find({ customer: req.user.userId }).sort({ createdAt: -1 });
    res.status(200).json({ receivers });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete a saved receiver
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const receiver = await SavedReceiver.findById(req.params.id);

    if (!receiver) {
      return res.status(404).json({ message: 'Saved receiver not found' });
    }

    if (receiver.customer.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only delete your own saved receivers' });
    }

    await SavedReceiver.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Saved receiver deleted successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
