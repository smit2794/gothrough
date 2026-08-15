const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['booking_update', 'bus_cancelled', 'auto_cancelled', 'payment', 'general'],
    default: 'general',
  },
  isRead: { type: Boolean, default: false },
  relatedBookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Notification', notificationSchema);
