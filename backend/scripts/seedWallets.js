/**
 * One-time, dev-only idempotent script to seed starter wallets for existing
 * approved parent operators that do not have a Wallet document yet.
 *
 * Usage (from backend/):
 *   node scripts/seedWallets.js        # defaults to Rs 1000
 *   node scripts/seedWallets.js 1500   # custom starter credit
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');

async function seedWallets() {
  const rawArg = process.argv[2];
  const amount = rawArg !== undefined ? Number(rawArg) : 1000;

  if (!Number.isFinite(amount) || amount <= 0) {
    console.error('Error: Starter wallet amount must be a positive number.');
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    console.error('Error: MONGO_URI is not set in backend/.env.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const parentOperators = await User.find({
    role: 'operator',
    verificationStatus: 'approved',
    parentOperator: null,
  }).select('_id name email');

  let seededCount = 0;
  let skippedCount = 0;

  for (const op of parentOperators) {
    const existingWallet = await Wallet.findOne({ operator: op._id }).select('_id balance');
    if (existingWallet) {
      console.log(`- Skipped ${op.name} (${op.email}): wallet already exists (balance ₹${existingWallet.balance})`);
      skippedCount++;
      continue;
    }

    await Wallet.create({
      operator: op._id,
      balance: amount,
    });

    await WalletTransaction.create({
      operator: op._id,
      type: 'admin_adjustment',
      direction: 'credit',
      amount,
      balanceAfter: amount,
      note: 'Demo starter credit',
      createdBy: null,
      createdByRole: 'system',
    });

    console.log(`+ Seeded ${op.name} (${op.email}) with ₹${amount}`);
    seededCount++;
  }

  console.log(`\nDone. Seeded: ${seededCount}, Skipped: ${skippedCount}`);
  await mongoose.disconnect();
  process.exit(0);
}

seedWallets().catch(async (err) => {
  console.error('seedWallets error:', err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
