const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const PlatformSettings = require('../models/PlatformSettings');
const { getCompanyParentId, creditWallet } = require('../utils/walletService');
const { createTopup } = require('../utils/paymentGateway');

// Static routes only (no parameterized routes before static ones)

// GET /api/wallet/my-wallet (Operator — parent or branch read-only view; never writes a Wallet doc)
router.get('/my-wallet', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can access wallet details' });
    }

    const { parentId, isParent } = await getCompanyParentId(req.user.userId);
    if (!parentId) {
      return res.status(404).json({ message: 'Operator account not found' });
    }

    const [wallet, settings, transactions] = await Promise.all([
      Wallet.findOne({ operator: parentId }),
      PlatformSettings.findOne(),
      WalletTransaction.find({ operator: parentId })
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    const balance = wallet ? wallet.balance : 0;
    const minWalletBalance = settings?.minWalletBalance ?? 100;

    return res.status(200).json({
      balance,
      minWalletBalance,
      isParent,
      isLow: balance < minWalletBalance,
      walletExists: Boolean(wallet),
      transactions,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/wallet/transactions (Operator — paginated & filterable ledger; never writes a Wallet doc)
router.get('/transactions', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can view wallet transactions' });
    }

    const { parentId, isParent } = await getCompanyParentId(req.user.userId);
    if (!parentId) {
      return res.status(404).json({ message: 'Operator account not found' });
    }

    const { type, startDate, endDate } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { operator: parentId };

    if (
      type &&
      ['topup', 'commission_deduction', 'commission_refund', 'admin_adjustment'].includes(type)
    ) {
      filter.type = type;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          filter.createdAt.$gte = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = end;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }

    const [transactions, total] = await Promise.all([
      WalletTransaction.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      WalletTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      isParent,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/wallet/topup (Approved parent operator only; uses fake gateway helper)
router.post('/topup', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'operator') {
      return res.status(403).json({ message: 'Only bus operators can top up wallets' });
    }

    const { parentId, isParent, user } = await getCompanyParentId(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'Operator account not found' });
    }

    if (!isParent) {
      return res.status(403).json({
        message: 'Only the parent company operator can top up the wallet.',
      });
    }

    if (user.verificationStatus !== 'approved') {
      return res.status(403).json({
        message: 'Your operator account must be approved by System Admin before topping up.',
      });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 50000) {
      return res.status(400).json({
        message: 'Top-up amount must be between ₹100 and ₹50,000.',
      });
    }

    const gatewayResult = await createTopup(amount, parentId);
    if (!gatewayResult || !gatewayResult.success) {
      return res.status(502).json({ message: 'Payment gateway top-up failed' });
    }

    const { wallet, transaction } = await creditWallet({
      parentId,
      amount: gatewayResult.amount,
      type: 'topup',
      gatewayRef: gatewayResult.gatewayRef,
      note: 'Wallet top-up via demo payment gateway',
      createdBy: req.user.userId,
      createdByRole: 'operator',
    });

    return res.status(200).json({
      message: `Wallet topped up by ₹${gatewayResult.amount} successfully`,
      balance: wallet.balance,
      gatewayRef: gatewayResult.gatewayRef,
      transaction,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
