const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  mobile: { type: String, required: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['customer', 'driver', 'operator'], 
    required: true 
  },
  verificationStatus: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending' 
  },
  isSuspended: { type: Boolean, default: false },
  operator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  parentOperator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  shopAddress: { type: String, default: null },
  contactPersonName: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);