const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema({
  operator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['topup', 'commission_deduction', 'commission_refund', 'admin_adjustment'],
    required: true,
  },
  direction: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  balanceAfter: {
    type: Number,
    required: true,
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null,
  },
  note: {
    type: String,
    default: '',
  },
  gatewayRef: {
    type: String,
    default: null,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdByRole: {
    type: String,
    enum: ['operator', 'admin', 'system', 'customer'],
    required: true,
    default: 'system',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

walletTransactionSchema.index(
  { booking: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: { $in: ['commission_deduction', 'commission_refund'] },
    },
  }
);

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
