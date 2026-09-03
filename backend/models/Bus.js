const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  placeName: { type: String, required: true },
  time: { type: String, required: true }, // e.g. "17:30"
  distanceFromStartKm: { type: Number, required: true, default: 0 },
  liveUpdate: {
    actualTime: { type: String, default: null }, // e.g. "17:12"
    note: { type: String, default: null },       // e.g. "Running 15 min early"
    updatedAt: { type: Date, default: null }
  },
  stopType: {
    type: String,
    enum: ['branch', 'midroad'],
    default: 'midroad'
  },
  linkedBranch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  branchSnapshot: {
    branchId: { type: String, default: null },
    branchName: { type: String, default: null },
    shopAddress: { type: String, default: null },
    contactPersonName: { type: String, default: null },
    mobile: { type: String, default: null }
  }
}, { _id: true });

const busSchema = new mongoose.Schema({
  operator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  busNumber: { type: String, required: true },
  journeyDate: { type: Date, required: true },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  stops: {
    type: [stopSchema],
    required: true,
    validate: {
      validator: (arr) => arr.length >= 2,
      message: 'A bus route needs at least 2 stops (start and end).'
    }
  },
  parcelCapacityKg: { type: Number, required: true },
  isFull: { type: Boolean, default: false },
  cancelledByOperator: { type: Boolean, default: false },
  driverConfirmedArrival: { type: Boolean, default: false },
  arrivalConfirmedAt: { type: Date, default: null },
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed'],
    default: 'scheduled'
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Bus', busSchema);