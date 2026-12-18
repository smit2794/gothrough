const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  handoverStop: {
    placeName: { type: String, required: true },
    time: { type: String, required: true }
  },
  collectionStop: {
    placeName: { type: String, required: true },
    time: { type: String, required: true }
  },
  distanceKm: { type: Number, required: true },
  parcelWeight: { type: Number, required: true },
  parcelSize: { type: String, enum: ['small', 'medium', 'large'], required: true },
  parcelType: {
    type: String,
    enum: ['document', 'gift', 'clothes', 'electronics', 'medicine', 'other'],
    default: 'other'
  },
  receiverName: { type: String, required: true },
  receiverMobile: { type: String, required: true },
  receiverEmail: { type: String, default: null },
  fare: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  paymentMethod: { type: String, default: null },
  commissionRate: { type: Number, default: null },
  commissionAmount: { type: Number, default: null },
  commissionDeducted: { type: Boolean, default: false },
  commissionDeductedAt: { type: Date, default: null },
  commissionRefunded: { type: Boolean, default: false },
  commissionRefundedAt: { type: Date, default: null },
  status: {
    type: String,
    enum: [
      'booking_confirmed',
      'waiting_for_pickup',
      'collected',
      'reached_destination',
      'dropped_at_origin',
      'loaded_on_bus',
      'in_transit',
      'unloaded_at_destination',
      'delivered',
      'cancelled'
    ],
    default: 'booking_confirmed'
  },
  cancellationReason: {
    type: String,
    enum: ['customer_cancelled', 'bus_cancelled_by_operator', 'auto_timeout', null],
    default: null
  },
  refundNote: { type: String, default: null },
  waitingSince: { type: Date, default: null },
  otp: { type: String },
  rating: { type: Number, min: 1, max: 5, default: null },
  reviewText: { type: String, default: null },
  deliveryPhoto: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Booking', bookingSchema);