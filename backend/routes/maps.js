const express = require('express');
const router = express.Router();
const axios = require('axios');
const authMiddleware = require('../middleware/auth');

// Calculate distance between two place names using Google Maps Distance Matrix API
router.post('/calculate-distance', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only operators can calculate route distances' });
    }

    const { origin, destination } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({ message: 'Both origin and destination place names are required.' });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      return res.status(400).json({
        message: 'Map distance calculation is not configured yet. Please enter distance manually.',
        notConfigured: true,
      });
    }

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(
      origin.trim()
    )}&destinations=${encodeURIComponent(destination.trim())}&key=${apiKey.trim()}`;

    const response = await axios.get(url);
    const data = response.data;

    if (data.status !== 'OK' || !data.rows?.[0]?.elements?.[0]) {
      return res.status(400).json({ message: 'Failed to retrieve distance data from Google Maps API.' });
    }

    const element = data.rows[0].elements[0];
    if (element.status !== 'OK' || !element.distance) {
      return res.status(400).json({ message: `Could not calculate distance between "${origin}" and "${destination}".` });
    }

    const distanceMeters = element.distance.value;
    const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;

    res.status(200).json({ distanceKm, text: element.distance.text });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
