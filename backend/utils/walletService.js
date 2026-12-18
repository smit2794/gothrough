const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Booking = require('../models/Booking');
const PlatformSettings = require('../models/PlatformSettings');
const { createNotification } = require('./createNotification');
const { getOperatorScopeIds } = require('./getOperatorScope');

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * Resolves the top-level parent company operator ID for any operator (parent or branch).
 */
async function getCompanyParentId(userId) {
  if (!userId) {
    return { parentId: null, isParent: false, user: null };
  }

  const user = await User.findById(userId).select('_id parentOperator role verificationStatus name');
  if (!user) {
    const scopeIds = await getOperatorScopeIds(userId);
    return {
      parentId: scopeIds[0] || userId.toString(),
      isParent: false,
      user: null,
    };
  }

  const parentId = user.parentOperator ? user.parentOperator.toString() : user._id.toString();
  const isParent = !user.parentOperator;
  return { parentId, isParent, user };
}

/**
 * Atomically ensures a Wallet document exists for the parent operator.
 * Must only be called on write paths (credit/debit), never on read-only endpoints.
 */
async function getOrCreateWallet(parentId) {
  return Wallet.findOneAndUpdate(
    { operator: parentId },
    { $setOnInsert: { operator: parentId, balance: 0 } },
    { upsert: true, returnDocument: 'after' }
  );
}

function resolveActorFields(createdBy, createdByRole) {
  const role = createdByRole || 'system';
  const isRealUserActor =
    createdBy &&
    !['admin', 'system'].includes(role) &&
    mongoose.Types.ObjectId.isValid(createdBy);

  return {
    createdBy: isRealUserActor ? createdBy : null,
    createdByRole: role,
  };
}

/**
 * Atomically credits a parent operator wallet and appends a WalletTransaction ledger entry.
 */
async function creditWallet({
  parentId,
  amount,
  type,
  bookingId = null,
  note = '',
  gatewayRef = null,
  createdBy = null,
  createdByRole = 'system',
}) {
  const creditAmount = round2(amount);
  if (creditAmount < 0 || !Number.isFinite(creditAmount)) {
    throw new Error('Credit amount must be a non-negative number.');
  }

  await getOrCreateWallet(parentId);

  const updatedWallet = await Wallet.findOneAndUpdate(
    { operator: parentId },
    { $inc: { balance: creditAmount } },
    { returnDocument: 'after' }
  );

  const balanceAfter = round2(updatedWallet.balance);
  const balanceBefore = round2(balanceAfter - creditAmount);
  const actor = resolveActorFields(createdBy, createdByRole);

  let transaction;
  try {
    transaction = await WalletTransaction.create({
      operator: parentId,
      type,
      direction: 'credit',
      amount: creditAmount,
      balanceAfter,
      booking: bookingId || null,
      note,
      gatewayRef: gatewayRef || null,
      createdBy: actor.createdBy,
      createdByRole: actor.createdByRole,
    });
  } catch (err) {
    if (err && err.code === 11000) {
      const rolledBackWallet = await Wallet.findOneAndUpdate(
        { operator: parentId },
        { $inc: { balance: -creditAmount } },
        { returnDocument: 'after' }
      );
      return { alreadyProcessed: true, wallet: rolledBackWallet, transaction: null };
    }
    throw err;
  }

  const settings = await PlatformSettings.findOne();
  const minWalletBalance = settings?.minWalletBalance ?? 100;
  if (balanceBefore < minWalletBalance && balanceAfter >= minWalletBalance) {
    await createNotification(
      parentId,
      `Wallet balance restored (₹${balanceAfter}). Your buses are now visible for new bookings.`,
      'payment',
      bookingId || null
    );
  }

  return { alreadyProcessed: false, wallet: updatedWallet, transaction };
}

/**
 * Atomically debits a parent operator wallet (allowing negative balance) and appends a ledger entry.
 */
async function debitWallet({
  parentId,
  amount,
  type,
  bookingId = null,
  note = '',
  createdBy = null,
  createdByRole = 'system',
}) {
  const debitAmount = round2(amount);
  if (debitAmount < 0 || !Number.isFinite(debitAmount)) {
    throw new Error('Debit amount must be a non-negative number.');
  }

  await getOrCreateWallet(parentId);

  const updatedWallet = await Wallet.findOneAndUpdate(
    { operator: parentId },
    { $inc: { balance: -debitAmount } },
    { returnDocument: 'after' }
  );

  const balanceAfter = round2(updatedWallet.balance);
  const balanceBefore = round2(balanceAfter + debitAmount);
  const actor = resolveActorFields(createdBy, createdByRole);

  let transaction;
  try {
    transaction = await WalletTransaction.create({
      operator: parentId,
      type,
      direction: 'debit',
      amount: debitAmount,
      balanceAfter,
      booking: bookingId || null,
      note,
      gatewayRef: null,
      createdBy: actor.createdBy,
      createdByRole: actor.createdByRole,
    });
  } catch (err) {
    if (err && err.code === 11000) {
      const rolledBackWallet = await Wallet.findOneAndUpdate(
        { operator: parentId },
        { $inc: { balance: debitAmount } },
        { returnDocument: 'after' }
      );
      return { alreadyProcessed: true, wallet: rolledBackWallet, transaction: null };
    }
    throw err;
  }

  const settings = await PlatformSettings.findOne();
  const minWalletBalance = settings?.minWalletBalance ?? 100;
  if (balanceBefore >= minWalletBalance && balanceAfter < minWalletBalance) {
    await createNotification(
      parentId,
      `Low wallet balance (₹${balanceAfter}). Your buses are hidden from search until you top up above ₹${minWalletBalance}.`,
      'payment',
      bookingId || null
    );
  }

  return { alreadyProcessed: false, wallet: updatedWallet, transaction };
}

/**
 * Idempotently deducts platform commission for a booking from the parent company's wallet.
 * Protected by two layers: atomic claim on Booking + unique partial index on WalletTransaction.
 */
async function deductCommissionForBooking(bookingOrId, actorId = null, actorRole = 'system') {
  const bookingId = bookingOrId?._id || bookingOrId;
  if (!bookingId) {
    throw new Error('Booking ID is required for commission deduction.');
  }

  const booking = await Booking.findById(bookingId).populate('bus');
  if (!booking) {
    throw new Error('Booking not found for commission deduction.');
  }

  if (booking.commissionDeducted) {
    return { alreadyProcessed: true, booking, wallet: null, transaction: null };
  }

  const existingTx = await WalletTransaction.findOne({
    booking: booking._id,
    type: 'commission_deduction',
  });
  if (existingTx) {
    const synced = await Booking.findByIdAndUpdate(
      booking._id,
      {
        $set: {
          commissionDeducted: true,
          commissionAmount: booking.commissionAmount ?? existingTx.amount,
          commissionDeductedAt: booking.commissionDeductedAt || existingTx.createdAt,
        },
      },
      { returnDocument: 'after' }
    ).populate('bus');
    return { alreadyProcessed: true, booking: synced, wallet: null, transaction: existingTx };
  }

  if (!booking.bus || !booking.bus.operator) {
    throw new Error('Booking bus operator not found for commission deduction.');
  }

  const { parentId } = await getCompanyParentId(booking.bus.operator);
  const settings = await PlatformSettings.findOne();
  const rate = settings?.platformFeePercentage ?? 5.0;
  const commissionAmount = round2(((Number(booking.fare) || 0) * rate) / 100);

  const claimedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, commissionDeducted: { $ne: true } },
    {
      $set: {
        commissionDeducted: true,
        commissionRate: rate,
        commissionAmount,
        commissionDeductedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  ).populate('bus');

  if (!claimedBooking) {
    const latestBooking = await Booking.findById(booking._id).populate('bus');
    return { alreadyProcessed: true, booking: latestBooking, wallet: null, transaction: null };
  }

  try {
    const result = await debitWallet({
      parentId,
      amount: commissionAmount,
      type: 'commission_deduction',
      bookingId: claimedBooking._id,
      note: `Platform commission (${rate}%) for booking #${claimedBooking._id.toString().slice(-6)} on bus ${claimedBooking.bus?.busNumber || 'N/A'}`,
      createdBy: actorId,
      createdByRole: actorRole,
    });

    return {
      alreadyProcessed: result.alreadyProcessed,
      booking: claimedBooking,
      wallet: result.wallet,
      transaction: result.transaction,
    };
  } catch (err) {
    await Booking.findByIdAndUpdate(booking._id, {
      $set: {
        commissionDeducted: false,
        commissionRate: null,
        commissionAmount: null,
        commissionDeductedAt: null,
      },
    });
    throw err;
  }
}

/**
 * Idempotently refunds previously deducted commission for a cancelled booking.
 */
async function refundCommissionForBooking(bookingOrId, actorId = null, actorRole = 'system') {
  const bookingId = bookingOrId?._id || bookingOrId;
  if (!bookingId) {
    throw new Error('Booking ID is required for commission refund.');
  }

  const booking = await Booking.findById(bookingId).populate('bus');
  if (!booking) {
    throw new Error('Booking not found for commission refund.');
  }

  if (!booking.commissionDeducted || booking.commissionRefunded) {
    return { alreadyProcessed: true, booking, wallet: null, transaction: null };
  }

  const existingRefundTx = await WalletTransaction.findOne({
    booking: booking._id,
    type: 'commission_refund',
  });
  if (existingRefundTx) {
    const synced = await Booking.findByIdAndUpdate(
      booking._id,
      {
        $set: {
          commissionRefunded: true,
          commissionRefundedAt: booking.commissionRefundedAt || existingRefundTx.createdAt,
        },
      },
      { returnDocument: 'after' }
    ).populate('bus');
    return { alreadyProcessed: true, booking: synced, wallet: null, transaction: existingRefundTx };
  }

  if (!booking.bus || !booking.bus.operator) {
    throw new Error('Booking bus operator not found for commission refund.');
  }

  const { parentId } = await getCompanyParentId(booking.bus.operator);

  const claimedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, commissionDeducted: true, commissionRefunded: { $ne: true } },
    {
      $set: {
        commissionRefunded: true,
        commissionRefundedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  ).populate('bus');

  if (!claimedBooking) {
    const latestBooking = await Booking.findById(booking._id).populate('bus');
    return { alreadyProcessed: true, booking: latestBooking, wallet: null, transaction: null };
  }

  const refundAmount = round2(claimedBooking.commissionAmount || 0);

  try {
    const result = await creditWallet({
      parentId,
      amount: refundAmount,
      type: 'commission_refund',
      bookingId: claimedBooking._id,
      note: `Commission refund for cancelled booking #${claimedBooking._id.toString().slice(-6)} on bus ${claimedBooking.bus?.busNumber || 'N/A'}`,
      createdBy: actorId,
      createdByRole: actorRole,
    });

    return {
      alreadyProcessed: result.alreadyProcessed,
      booking: claimedBooking,
      wallet: result.wallet,
      transaction: result.transaction,
    };
  } catch (err) {
    await Booking.findByIdAndUpdate(booking._id, {
      $set: {
        commissionRefunded: false,
        commissionRefundedAt: null,
      },
    });
    throw err;
  }
}

module.exports = {
  getCompanyParentId,
  getOrCreateWallet,
  creditWallet,
  debitWallet,
  deductCommissionForBooking,
  refundCommissionForBooking,
};
