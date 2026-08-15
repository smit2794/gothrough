const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  relatedBookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  category: {
    type: String,
    enum: ['breakdown', 'customer_no_show', 'wrong_stop_info', 'delay', 'other'],
    required: true,
  },
  description: { type: String, required: true },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  operatorResponse: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
});

module.exports = mongoose.model('Issue', issueSchema);
