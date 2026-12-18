# Implementation Plan: Prepaid Operator Wallet System

> **Status**: Planning only — awaiting explicit approval before Phase 1 implementation.  
> **Scope**: Replace customer online payments with a prepaid operator company wallet model. Customers pay Cash or UPI directly to the origin branch (or to the driver for mid-road stops); platform commission is automatically deducted from the parent operator's prepaid wallet at parcel receipt/pickup.

---

## Global Rules & Architecture Guardrails

1. **Untouched Auth Files**: Do **not** modify `frontend/src/context/AuthContext.jsx`, `backend/routes/auth.js`, or `backend/middleware/auth.js`. Role/hierarchy flags needed by the frontend (`isParent`, `callerIsParent`) are returned by wallet and booking endpoints.
2. **Wallet Ownership (`parentId`)**: Every company wallet belongs to the top-level parent operator (`parentId = user.parentOperator || user._id`, resolved via `getOperatorScopeIds` logic). All branches under a parent company share this single wallet; branches have read-only access and cannot top up. No wallet fields are added to `backend/models/User.js`.
3. **Reads Must Not Write**: `GET /api/wallet/my-wallet`, `GET /api/wallet/transactions`, `GET /api/admin/wallets`, and `GET /api/admin/wallets/:operatorId/transactions` must **never** create a `Wallet` document. If none exists, treat `balance` as `0`. `Wallet` documents are created only on the first `creditWallet` or `debitWallet`.
4. **Atomic Balance Updates**: All balance changes use atomic MongoDB `$inc` via `Wallet.findOneAndUpdate(..., { $inc: { balance: delta } }, { returnDocument: 'after' })` (never read-modify-write). `balanceAfter` is recorded directly from the returned post-update document. `getOrCreateWallet` uses atomic upsert (`$setOnInsert`) so concurrent creation cannot throw duplicate-key errors or overwrite an existing balance.
5. **Two-Layer Idempotent Commission Deduction & Crash Recovery**:
   * **Layer 1 — Atomic Claim on `Booking`**: `deductCommissionForBooking` first runs:
     ```js
     Booking.findOneAndUpdate(
       { _id: booking._id, commissionDeducted: { $ne: true } },
       {
         $set: {
           commissionDeducted: true,
           commissionRate,
           commissionAmount,
           commissionDeductedAt: new Date(),
         },
       },
       { returnDocument: 'after' }
     )
     ```
     Using `{ $ne: true }` covers both `false` and legacy documents missing the field. Under concurrent requests (double-clicks, retries, or driver/branch races), MongoDB guarantees only **one** request wins the update and receives a non-null document; all other callers see `null` and exit as a no-op.
   * **Layer 2 — Unique Partial Index on `WalletTransaction`**: `WalletTransaction` defines a unique partial index on `{ booking: 1, type: 1 }` restricted to `type: { $in: ['commission_deduction', 'commission_refund'] }`. Before running the `$inc` debit, `walletService` checks `WalletTransaction.exists(...)`, and during `WalletTransaction.create(...)` it catches MongoDB duplicate-key error (`err.code === 11000`) and treats it as "already done" (rolling back the wallet `$inc` if a race ever reached insert) rather than throwing a `500` error.
   * **Crash Behavior Between Claim and Debit/Ledger**: If the Node process crashes *after* `Booking` is claimed (`commissionDeducted: true`) but *before* `Wallet` `$inc` or `WalletTransaction.create` completes, the booking will show `commissionDeducted: true` with **no** matching `commission_deduction` ledger entry in `WalletTransaction`.
     * **Detection & Repair**: Phase 6 adds `GET /api/admin/wallets/reconcile`, which finds bookings where `commissionDeducted === true` without a `commission_deduction` `WalletTransaction` (or `commissionRefunded === true` without a `commission_refund` `WalletTransaction`). Admins can inspect the wallet balance and repair either via `POST /api/admin/wallets/:operatorId/adjust` (`admin_adjustment`) or by inserting the missing ledger/debit manually.
   * **Idempotent Refund**: `refundCommissionForBooking` uses the same two-layer pattern: atomic claim `{ _id: booking._id, commissionDeducted: true, commissionRefunded: { $ne: true } }` → `$set: { commissionRefunded: true, commissionRefundedAt: new Date() }`, paired with the unique partial index on `(booking, 'commission_refund')`.
6. **Commission Snapshot**: `commissionAmount = Math.round(fare * platformFeePercentage) / 100` (rounded to 2 decimals) is captured from `PlatformSettings` at deduction time and saved on `Booking`, so later rate edits never alter historical bookings.
7. **Admin / System `createdBy` Handling**: Because the admin JWT uses `userId: 'admin'` (not a valid `ObjectId`), `WalletTransaction` adds `createdByRole` (`enum: ['operator', 'admin', 'system', 'customer']`). `createdBy` (`ObjectId`, ref `'User'`) is set **only** when the actor is a real `User` document; for `'admin'` adjustments and `'system'` entries, `createdBy` is `null` and `createdByRole` records `'admin'` or `'system'`. No admin route may ever pass `req.user.userId` into an `ObjectId` field.
8. **Route Ordering & Role Checks**: Static/named Express routes must always be registered before parameterized (`/:id`) routes. Every endpoint checks `req.user.role` and company ownership via `getOperatorScopeIds` / `getCompanyParentId`.
9. **Phase Execution**: Implement **one phase at a time**, stopping after each phase for user testing.

---

## Phase 1: Wallet Foundation (Backend Only)

### Files to Create

1. **`backend/models/Wallet.js`**
   * **Imports**:
     ```js
     const mongoose = require('mongoose');
     ```
   * **Changes**:
     * `operator`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }`
     * `balance`: `{ type: Number, required: true, default: 0 }`
     * Schema options: `{ timestamps: true }`

2. **`backend/models/WalletTransaction.js`**
   * **Imports**:
     ```js
     const mongoose = require('mongoose');
     ```
   * **Changes**:
     * `operator`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }`
     * `type`: `{ type: String, enum: ['topup', 'commission_deduction', 'commission_refund', 'admin_adjustment'], required: true }`
     * `direction`: `{ type: String, enum: ['credit', 'debit'], required: true }`
     * `amount`: `{ type: Number, required: true, min: 0 }`
     * `balanceAfter`: `{ type: Number, required: true }`
     * `booking`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null }`
     * `note`: `{ type: String, default: '' }`
     * `gatewayRef`: `{ type: String, default: null }`
     * `createdBy`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }`
     * `createdByRole`: `{ type: String, enum: ['operator', 'admin', 'system', 'customer'], required: true, default: 'system' }`
     * `createdAt`: `{ type: Date, default: Date.now, index: true }`
     * **Unique Partial Index**:
       ```js
       walletTransactionSchema.index(
         { booking: 1, type: 1 },
         {
           unique: true,
           partialFilterExpression: {
             type: { $in: ['commission_deduction', 'commission_refund'] },
           },
         }
       );
       ```

3. **`backend/utils/paymentGateway.js`**
   * **Imports**: *(none)*
   * **Changes**:
     * Export `async function createTopup(amount, operatorId)` returning:
       ```js
       {
         success: true,
         gatewayRef: `FAKE-${Date.now()}`,
         provider: 'demo_gateway',
         amount: Number(amount),
         operatorId: operatorId.toString(),
       }
       ```
     * Isolates gateway logic so Razorpay/Stripe can later replace only this module without changing `routes/wallet.js`.

4. **`backend/utils/walletService.js`**
   * **Imports**:
     ```js
     const mongoose = require('mongoose');
     const User = require('../models/User');
     const Wallet = require('../models/Wallet');
     const WalletTransaction = require('../models/WalletTransaction');
     const Booking = require('../models/Booking');
     const PlatformSettings = require('../models/PlatformSettings');
     const { createNotification } = require('./createNotification');
     const { getOperatorScopeIds } = require('./getOperatorScope');
     ```
   * **Changes**:
     * `getCompanyParentId(userId)`: looks up `User.findById(userId).select('_id parentOperator role')` (and cross-checks `getOperatorScopeIds(userId)`), returning `{ parentId, isParent: !user.parentOperator, user }`.
     * `getOrCreateWallet(parentId)`: atomic upsert:
       ```js
       Wallet.findOneAndUpdate(
         { operator: parentId },
         { $setOnInsert: { operator: parentId, balance: 0 } },
         { upsert: true, returnDocument: 'after' }
       );
       ```
       *(Used ONLY on write paths `creditWallet` and `debitWallet`, never on read endpoints.)*
     * `resolveActorFields(createdBy, createdByRole)`: sets `createdBy` to `createdBy` only when `createdBy && mongoose.Types.ObjectId.isValid(createdBy) && !['admin', 'system'].includes(createdByRole)`, otherwise `null`; always records `createdByRole`.
     * `creditWallet({ parentId, amount, type, bookingId = null, note = '', gatewayRef = null, createdBy = null, createdByRole = 'system' })`:
       * Ensures wallet exists via `getOrCreateWallet(parentId)`.
       * Atomically updates `Wallet.findOneAndUpdate({ operator: parentId }, { $inc: { balance: amount } }, { returnDocument: 'after' })`.
       * Computes `balanceAfter = updatedWallet.balance` and `balanceBefore = balanceAfter - amount`.
       * Inserts `WalletTransaction` (`direction: 'credit'`); catches `err.code === 11000` (if `bookingId` + `type` already exists), atomically rolls back `$inc: { balance: -amount }`, and returns `{ alreadyProcessed: true, wallet: rolledBackWallet, transaction: null }`.
       * Reads `PlatformSettings` (`minWalletBalance ?? 100`): if `balanceBefore < minWalletBalance && balanceAfter >= minWalletBalance`, triggers positional `createNotification(parentId, 'Wallet balance restored (₹' + balanceAfter + '). Your buses are now visible for new bookings.', 'payment')`.
     * `debitWallet({ parentId, amount, type, bookingId = null, note = '', createdBy = null, createdByRole = 'system' })`:
       * Ensures wallet exists via `getOrCreateWallet(parentId)`.
       * Atomically updates `Wallet.findOneAndUpdate({ operator: parentId }, { $inc: { balance: -amount } }, { returnDocument: 'after' })` (allows negative balance so active parcels are never blocked).
       * Computes `balanceAfter = updatedWallet.balance` and `balanceBefore = balanceAfter + amount`.
       * Inserts `WalletTransaction` (`direction: 'debit'`); catches `err.code === 11000`, atomically rolls back `$inc: { balance: amount }`, and returns `{ alreadyProcessed: true, wallet: rolledBackWallet, transaction: null }`.
       * Reads `PlatformSettings` (`minWalletBalance ?? 100`): if `balanceBefore >= minWalletBalance && balanceAfter < minWalletBalance`, triggers positional `createNotification(parentId, 'Low wallet balance (₹' + balanceAfter + '). Your buses are hidden from search until you top up above ₹' + minWalletBalance + '.', 'payment')`.
     * `deductCommissionForBooking(bookingOrId, actorId = null, actorRole = 'system')`:
       * Loads booking (and populates `bus` if needed).
       * Pre-checks `if (booking.commissionDeducted) return { alreadyProcessed: true, booking }`.
       * Pre-checks `WalletTransaction.exists({ booking: booking._id, type: 'commission_deduction' })`; if present, ensures booking flags are synced and exits idempotently.
       * Resolves `parentId` from `booking.bus.operator` via `getCompanyParentId`.
       * Reads `PlatformSettings.findOne()`: `rate = settings?.platformFeePercentage ?? 5.0`, `commissionAmount = Math.round((Number(booking.fare) || 0) * rate) / 100`.
       * Atomically claims booking: `Booking.findOneAndUpdate({ _id: booking._id, commissionDeducted: { $ne: true } }, { $set: { commissionDeducted: true, commissionRate: rate, commissionAmount, commissionDeductedAt: new Date() } }, { returnDocument: 'after' })`. If `null`, returns `{ alreadyProcessed: true }`.
       * Calls `debitWallet` for `commissionAmount` (`type: 'commission_deduction'`, `bookingId: booking._id`, note mentioning bus & booking ID, `createdBy: actorId`, `createdByRole: actorRole`). If `debitWallet` throws an unexpected non-`11000` error, rolls back `commissionDeducted: false` and rethrows.
     * `refundCommissionForBooking(bookingOrId, actorId = null, actorRole = 'system')`:
       * Loads booking + `bus` if needed.
       * Pre-checks `if (!booking.commissionDeducted || booking.commissionRefunded) return { alreadyProcessed: true, booking }`.
       * Atomically claims `{ _id: booking._id, commissionDeducted: true, commissionRefunded: { $ne: true } }` → `$set: { commissionRefunded: true, commissionRefundedAt: new Date() }`. If `null`, returns `{ alreadyProcessed: true }`.
       * Calls `creditWallet` for `booking.commissionAmount || 0` (`type: 'commission_refund'`, `bookingId: booking._id`, `createdBy: actorId`, `createdByRole: actorRole`), rolling back `commissionRefunded: false` only on unexpected non-`11000` error.

5. **`backend/routes/wallet.js`**
   * **Imports**:
     ```js
     const express = require('express');
     const router = express.Router();
     const authMiddleware = require('../middleware/auth');
     const User = require('../models/User');
     const Wallet = require('../models/Wallet');
     const WalletTransaction = require('../models/WalletTransaction');
     const PlatformSettings = require('../models/PlatformSettings');
     const { getCompanyParentId, creditWallet } = require('../utils/walletService');
     const { createTopup } = require('../utils/paymentGateway');
     ```
   * **Routes (all static routes, protected by `authMiddleware` + `req.user.role === 'operator'`)**:
     * `GET /my-wallet`:
       * Resolves `{ parentId, isParent }` via `getCompanyParentId(req.user.userId)`.
       * Reads `Wallet.findOne({ operator: parentId })` (**no write / no auto-create**; `balance = wallet?.balance ?? 0`).
       * Reads `PlatformSettings.findOne()` (`minWalletBalance = settings?.minWalletBalance ?? 100`).
       * Reads recent 10 `WalletTransaction.find({ operator: parentId }).sort({ createdAt: -1 }).limit(10)`.
       * Returns `{ balance, minWalletBalance, isParent, isLow: balance < minWalletBalance, walletExists: Boolean(wallet), transactions }`.
     * `GET /transactions`:
       * Resolves `{ parentId, isParent }`.
       * Filters `WalletTransaction` by `operator: parentId`, optional `type`, optional `startDate` / `endDate`, paginated (`page`, `limit`, defaults `1` and `20`). Returns `{ transactions, total, page, totalPages, isParent }`. (**No wallet creation**.)
     * `POST /topup`:
       * Checks `{ parentId, isParent, user } = await getCompanyParentId(req.user.userId)`.
       * If `!isParent`: returns `403` (`"Only the parent company operator can top up the wallet."`).
       * **Decision (Q4)**: Requires `user.verificationStatus === 'approved'`; otherwise returns `403` (`"Your operator account must be approved by System Admin before topping up."`).
       * Validates `amount` is a finite number between `100` and `50000` (`400` if invalid).
       * Calls `await createTopup(amount, parentId)`.
       * Calls `await creditWallet({ parentId, amount, type: 'topup', gatewayRef: gwResult.gatewayRef, note: 'Wallet top-up via demo gateway', createdBy: req.user.userId, createdByRole: 'operator' })`.
       * Returns `200` with `{ message, balance, transaction, gatewayRef }`.

### Files to Modify

1. **`backend/models/PlatformSettings.js`**
   * **Imports**: *(unchanged)*
   * **Changes**: Add `minWalletBalance: { type: Number, default: 100 }`.

2. **`backend/models/Booking.js`**
   * **Imports**: *(unchanged)*
   * **Changes**: Add:
     * `commissionRate: { type: Number, default: null }`
     * `commissionAmount: { type: Number, default: null }`
     * `commissionDeducted: { type: Boolean, default: false }`
     * `commissionDeductedAt: { type: Date, default: null }`
     * `commissionRefunded: { type: Boolean, default: false }`
     * `commissionRefundedAt: { type: Date, default: null }`

3. **`backend/routes/bus.js`**
   * **Imports**: *(unchanged)*
   * **Changes**: In `GET /platform-info`, include `minWalletBalance: settings.minWalletBalance ?? 100`.

4. **`backend/server.js`**
   * **Imports**: add `const walletRoutes = require('./routes/wallet');`
   * **Changes**: Mount `app.use('/api/wallet', walletRoutes);`.

### Backward Compatibility (Phase 1)
* All new schema fields have safe defaults (`minWalletBalance: 100`, `commissionDeducted: false`, `commissionRefunded: false`). Existing `Booking`, `PlatformSettings`, `Bus`, and `User` documents continue working with zero migration required.

**→ STOP after Phase 1 for testing.**

---

## Phase 2: Operator Wallet UI

### Files to Create

1. **`frontend/src/pages/operator/Wallet.jsx`**
   * **Imports**:
     ```js
     import { useState, useEffect } from 'react';
     import api from '../../api/axios';
     import OperatorHeader from './OperatorHeader';
     import './Wallet.css';
     ```
   * **Changes**:
     * Calls `GET /api/wallet/my-wallet` (never creates a wallet document) and `GET /api/wallet/transactions` with `type` / `startDate` / `endDate` / `page` filters.
     * Renders **Company Wallet Balance Card** (`balance`, `minWalletBalance`, low-balance warning banner when `isLow` is true).
     * Renders **Top-Up Panel** only when `isParent === true` (and displays read-only company wallet notice for branch accounts): numeric input + quick-amount buttons (`+₹500`, `+₹1,000`, `+₹2,000`, `+₹5,000`), clear banner `"Demo payment, no real money is charged"`, and submit button calling `POST /api/wallet/topup`.
     * Renders **Transaction Ledger Table** with type badges (`topup`, `commission_deduction`, `commission_refund`, `admin_adjustment`), `+₹` / `-₹` signed formatting via `direction`, `balanceAfter`, `gatewayRef`, `createdByRole`, and pagination controls.

2. **`frontend/src/pages/operator/Wallet.css`**
   * Warm cream & terracotta styling matching `Dashboard.css` / `MyBuses.css` (`#fcf8f5`, `#fdf8f4`, `#a04e18`, `Playfair Display`, `Plus Jakarta Sans`).

### Files to Modify

1. **`frontend/src/pages/operator/OperatorHeader.jsx`**
   * **Imports**:
     ```js
     import { useState, useEffect } from 'react';
     import { useNavigate, Link, useLocation } from 'react-router-dom';
     import { useAuth } from '../../context/AuthContext';
     import api from '../../api/axios';
     import NotificationBell from '../../components/NotificationBell';
     import AnnouncementBanner from '../../components/AnnouncementBanner';
     import './OperatorHeader.css';
     ```
   * **Changes**:
     * Fetch `GET /api/wallet/my-wallet` on mount/location change (read-only).
     * Add `"Wallet"` nav link (`/operator/wallet`) displaying a live balance pill (`₹{balance}`), styled warning/red when `isLow`.
     * Fix `!user?.parentOperator` bug (**Decision Q6**): replace `!user?.parentOperator` on `Manage Branches` link with `walletInfo.isParent` (default `false` while loading or explicitly `Boolean(walletInfo?.isParent)`), without modifying `AuthContext.jsx`.

2. **`frontend/src/pages/operator/OperatorHeader.css`**
   * **Changes**: Add `.op-hdr__wallet-pill` and `.op-hdr__wallet-pill--low` badge styling inside the nav bar and mobile drawer.

3. **`frontend/src/App.jsx`**
   * **Imports**: add `import OperatorWallet from './pages/operator/Wallet';`
   * **Changes**: Add `<Route path="/operator/wallet" element={<ProtectedRoute allowedRoles={['operator']}><OperatorWallet /></ProtectedRoute>} />`.

### Backward Compatibility (Phase 2)
* Purely additive frontend route and header pill; existing customer checkout and operator dashboards remain untouched.

**→ STOP after Phase 2 for testing.**

---

## Phase 3: Commission Deduction and Payment Capture

### Files to Modify (Backend First)

1. **`backend/routes/booking.js`**
   * **Imports**: add `const { deductCommissionForBooking, refundCommissionForBooking, getCompanyParentId } = require('../utils/walletService');`
   * **`PATCH /:bookingId/mark-received`**:
     * Authorization: unchanged (`operator` who is `handoverStop.linkedBranch` or parent operator in `getOperatorScopeIds`).
     * **Accepted statuses (Change 2)**: allow `['booking_confirmed', 'waiting_for_pickup'].includes(booking.status)` (returns `400` otherwise).
     * If `booking.paymentStatus !== 'paid'`:
       * Require `req.body.paymentMethod` in `['cash', 'upi']`; otherwise return `400` (`"Please select payment method ('cash' or 'upi') collected from the customer."`).
       * Set `booking.paymentMethod = req.body.paymentMethod` and `booking.paymentStatus = 'paid'`.
     * Legacy support: if `booking.paymentStatus === 'paid'` already, keep existing `booking.paymentMethod` untouched.
     * Set `booking.status = 'dropped_at_origin'`, `booking.waitingSince = null`, `await booking.save()`.
     * Call `await deductCommissionForBooking(booking, req.user.userId, 'operator')` (wallet may go negative; never blocks parcel).
     * Re-fetch or return updated `booking` + `deduction` status.
   * **`PATCH /:bookingId/status` (Driver route — Change 1)**:
     * Keep existing driver assignment and stop-type-aware allowed statuses.
     * **Branch handover stops (`isHandoverBranch === true`)**:
       * If `['in_transit', 'reached_destination'].includes(status)` and `booking.paymentStatus !== 'paid'`: reject with `400` `"Payment has not been collected. The origin branch must mark the parcel received first."`.
       * Before allowing `'in_transit'` (or `'reached_destination'`) on any paid booking where `booking.commissionDeducted !== true` (legacy prepaid bookings), call `await deductCommissionForBooking(booking, req.user.userId, 'driver')`.
     * **Non-branch (mid-road / legacy) handover stops (`!isHandoverBranch`)**:
       * On **any forward transition** (`['collected', 'dropped_at_origin', 'in_transit', 'reached_destination'].includes(status)`):
         * If `booking.paymentStatus !== 'paid'`: require `req.body.paymentCollected === true` and `req.body.paymentMethod` in `['cash', 'upi']`; otherwise return `400` (`"Please confirm roadside payment collection (cash or upi) before updating status."`).
         * Set `booking.paymentStatus = 'paid'` and `booking.paymentMethod = req.body.paymentMethod`.
       * Save status transition (`await booking.save()`).
       * Call `await deductCommissionForBooking(booking, req.user.userId, 'driver')` for any forward transition (`collected`, `dropped_at_origin`, `in_transit`, `reached_destination`) — idempotent so already-deducted bookings are untouched and legacy paid bookings are deducted once before/during transit.
   * **Legacy `PATCH /:bookingId/confirm-cash` (Decision Q2)**:
     * Keep this route strictly for legacy bookings where `booking.paymentMethod === 'cash'` and `booking.paymentStatus === 'pending'`.
     * After setting `booking.paymentStatus = 'paid'` and saving, if the parcel is already past pickup (`['collected', 'dropped_at_origin', 'loaded_on_bus', 'in_transit', 'reached_destination', 'unloaded_at_destination'].includes(booking.status)`), call `await deductCommissionForBooking(booking, req.user.userId, 'driver')` (idempotent; never deducts twice).
   * **`PATCH /:bookingId/verify-delivery` (Change 1)**:
     * Keep `if (booking.paymentStatus !== 'paid')` guard.
     * After `booking.status = 'delivered'` and `await booking.save()`, call `await deductCommissionForBooking(booking, req.user.userId, req.user.role)` as a final idempotent safety net so no delivered parcel can ever escape commission.
   * **`PATCH /:bookingId/cancel` (Customer Cancel)**:
     * If `booking.commissionDeducted === true`, call `await refundCommissionForBooking(booking, req.user.userId, 'customer')`.
     * *(Plan Note)*: Because customers can only cancel in `'booking_confirmed'` or `'waiting_for_pickup'` (`L449`), and commission is only deducted once the parcel is received/collected (`mark-received` or driver forward status), this commission refund branch is **effectively unreachable** under normal flow. The code path is kept intentionally for defensive consistency in case a booking state was modified externally or rules change later.
     * Update `refundNote` when `booking.paymentStatus === 'paid'`: `"Any amount paid at the branch will be refunded directly by the operator."` (no longer claims platform/online refund).
   * **`GET /bus/:busId` and `GET /bus-number/:busNumber` (Decision Q6)**:
     * When `req.user.role === 'operator'`, resolve `{ isParent }` via `getCompanyParentId(req.user.userId)` and return `callerIsParent: isParent` in the JSON response so frontend pages do not rely on `!user?.parentOperator`.

2. **`backend/routes/bus.js`**
   * **Imports**: add `const { refundCommissionForBooking } = require('../utils/walletService');`
   * **`PATCH /:busId/cancel`**:
     * Inside the active bookings loop: if `booking.commissionDeducted === true`, call `await refundCommissionForBooking(booking, req.user.userId, 'operator')`.
     * Update `refundNote` when `booking.paymentStatus === 'paid'`: `` `Bus cancelled by operator. Any amount paid (₹${booking.fare}) will be refunded directly by the operator.` ``.

### Files to Modify (Frontend Branch & Driver Capture)

3. **`frontend/src/pages/operator/BusBookings.jsx`** & **`frontend/src/pages/operator/BusNumberBookings.jsx`**
   * **Imports**: *(no new module imports needed; uses existing `useState`, `useEffect`, `api`, `OperatorHeader`)*.
   * **Changes**:
     * Store `callerIsParent` from `/booking/bus/:busId` and `/booking/bus-number/:busNumber` response instead of `!user?.parentOperator`.
     * Render `📥 Mark Received at Hub` when `isOriginBranch && ['booking_confirmed', 'waiting_for_pickup'].includes(booking.status)` (Change 2).
     * When `booking.paymentStatus !== 'paid'`, show a `Cash` / `UPI` payment selector right next to `📥 Mark Received at Hub` and send `{ paymentMethod }` in `PATCH /booking/:id/mark-received`. When already `'paid'` (legacy booking), allow clicking without re-selecting.
     * Update local `booking` state with `status`, `paymentStatus`, `paymentMethod`, and `commissionAmount` from `res.data.booking`, and show commission feedback.

4. **`frontend/src/pages/driver/AssignedBusBookings.jsx`**
   * **Imports**: *(no new module imports needed)*.
   * **Changes**:
     * When the driver clicks **any forward status button** (`collected`, `dropped_at_origin`, `in_transit`, `reached_destination`) on an unpaid mid-road booking (`!isHandoverBranch && booking.paymentStatus !== 'paid'`), show an inline `Cash` / `UPI` payment collection prompt before submitting `{ status, paymentCollected: true, paymentMethod }` to `PATCH /booking/:id/status`.
     * Update local booking state (`status`, `paymentStatus`, `paymentMethod`) from `res.data.booking`.
     * If `!isHandoverBranch` is false (branch stop) and `booking.paymentStatus !== 'paid'`, disable or warn on `Mark In Transit` with the branch-payment message.

### Backward Compatibility (Phase 3)
* Bookings already marked `paymentStatus: 'paid'` via the legacy online flow skip payment capture without overwriting `paymentMethod` and still trigger `deductCommissionForBooking` once at pickup/received/transit/delivery. Legacy pending `'cash'` bookings still work via `confirm-cash`.

**→ STOP after Phase 3 for testing.**

---

## Phase 4: Customer Flow Switch

### Reference Verification
* Confirmed across `frontend/` and `backend/`: only `App.jsx`, `BusDetail.jsx`, and `MyBookings.jsx` reference `Payment.jsx` / `/customer/payment/*`; only `Payment.jsx` imports `Payment.css` and calls `PATCH /booking/:bookingId/pay`.

### Files to Modify

1. **`frontend/src/pages/customer/BusDetail.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**:
     * After `POST /booking/create` succeeds, change `navigate(`/customer/payment/${booking._id}`)` to `navigate('/customer/my-bookings')`.
     * Update submit button label from `"Proceed to Pay (₹...)"` to `"Confirm Booking"`.
     * Add clear notice in the fare/form box: `"Pay ₹${estimatedFare} (Cash or UPI) at the origin branch when dropping off your parcel (or directly to the driver for mid-road stops). Your delivery OTP will be visible immediately."`

2. **`frontend/src/pages/customer/MyBookings.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**:
     * Remove the `(isPaid || isCash)` payment gate around Delivery OTP: show the OTP + Copy button for all `!isCancelled` bookings immediately after creation.
     * Remove `"Complete payment to generate delivery OTP"` and the `"Pay Online Now →"` button.
     * Update payment badges:
       * `pending` → `"Pay at Branch (Pending)"` (or `"Cash Payment — Pay at Handover"` for legacy `paymentMethod === 'cash'`).
       * `paid` → `"Paid (Cash)"`, `"Paid (UPI)"`, or `"Paid (${method})"` for legacy online methods.
     * Keep `📄 Receipt` button for `isPaid` (`booking.paymentStatus === 'paid'`) bookings.

3. **`frontend/src/utils/statusStyles.js`**
   * **Imports**: *(none)*
   * **Changes**: Update `getPaymentStatusStyle(paymentStatus, paymentMethod)` to return `"Paid (Cash)"`, `"Paid (UPI)"`, `"Paid (Online)"` (for legacy `'upi'`/`'card'`/`'netbanking'`/`'wallet'`/`'online'`), and `"Pay at Branch"` for pending.

4. **`frontend/src/App.jsx`**
   * **Imports**: remove `import Payment from './pages/customer/Payment';`
   * **Changes**: Remove `<Route path="/customer/payment/:id" ...>` and `<Route path="/customer/payment/:bookingId" ...>`.

5. **`backend/routes/booking.js`**
   * **Imports**: *(unchanged)*
   * **Changes**:
     * Confirm `POST /create` leaves `paymentStatus: 'pending'` and `paymentMethod: null`.
     * Remove `router.patch('/:bookingId/pay', ...)` (confirmed unused after `Payment.jsx` removal).

### Files to Delete
* `frontend/src/pages/customer/Payment.jsx`
* `frontend/src/pages/customer/Payment.css`

### Backward Compatibility (Phase 4)
* Existing paid bookings keep receipts and accurate method badges (`Paid (Cash)` / `Paid (UPI)` / `Paid (CARD)` etc.). Any unpaid bookings created before Phase 4 now display their OTP and direct customers to pay at the branch.

**→ STOP after Phase 4 for testing.**

---

## Phase 5: Low-Balance Gate and Notifications

### Existing Operators & Exposure Limit Notes
* **Missing Wallets & Dev Seed Script (Decision Q1)**: Reads treat a missing `Wallet` document as balance `0`. To keep existing test buses visible when Phase 5 lands, create `backend/scripts/seedWallets.js` (dev-only, **not executed automatically**) which inserts starter wallets only for approved parent operators that currently have no `Wallet`.
* **Low-Balance Exposure Limit**: Bookings created *before* an operator's wallet drops below `minWalletBalance` remain in progress and are never blocked at `mark-received`, mid-road pickup, or `verify-delivery`. Therefore, if multiple pre-existing bookings are received after the wallet goes low, deductions can push the wallet balance **negative** (worst-case exposure = sum of commissions on open undeducted bookings).

### Files to Create

1. **`backend/scripts/seedWallets.js`** *(dev-only; do NOT run automatically)*
   * **Imports**:
     ```js
     require('dotenv').config();
     const mongoose = require('mongoose');
     const User = require('../models/User');
     const Wallet = require('../models/Wallet');
     const WalletTransaction = require('../models/WalletTransaction');
     ```
   * **Changes**:
     * Reads starter amount from CLI arg (`const amount = Number(process.argv[2]) || 1000;`).
     * Connects to `process.env.MONGO_URI`.
     * Finds all operators with `{ role: 'operator', verificationStatus: 'approved', parentOperator: null }`.
     * Idempotent: checks `await Wallet.findOne({ operator: op._id })`; if missing, creates `Wallet` with `balance: amount` and writes a `WalletTransaction` (`type: 'admin_adjustment'`, `direction: 'credit'`, `amount`, `balanceAfter: amount`, `createdBy: null`, `createdByRole: 'system'`, `note: 'Demo starter credit'`). Logs summary and exits cleanly.
     * **Exact command for you to run manually** (from `backend/`):
       ```bash
       node scripts/seedWallets.js        # defaults to Rs 1000
       # or:
       node scripts/seedWallets.js 1000
       ```

### Files to Modify

1. **`backend/routes/bus.js`**
   * **Imports**: add `const Wallet = require('../models/Wallet');`
   * **`GET /available`** (bulk lookup — no per-bus queries):
     * After `await updateBusesStatus(buses)`, collect unique `bus.operator` IDs (`opIds`).
     * Bulk query `User.find({ _id: { $in: opIds } }).select('_id parentOperator')` → map each operator ID to `parentId = (u.parentOperator || u._id).toString()`.
     * Bulk query `Wallet.find({ operator: { $in: uniqueParentIds } }).select('operator balance')` → build `balanceByParentMap` (missing wallet = `0`).
     * Read `PlatformSettings.findOne()` → `minWalletBalance = settings?.minWalletBalance ?? 100`.
     * Filter `availableBuses` to include only buses where `(balanceByParentMap[parentId] ?? 0) >= minWalletBalance`.
   * **`GET /:id`**:
     * Resolve `bus.operator`'s `parentId`, read `Wallet.findOne({ operator: parentId })` (no write; default `0`) and `PlatformSettings.findOne()` (`minWalletBalance ?? 100`).
     * Return `{ bus, acceptingBookings: balance >= minWalletBalance }`.

2. **`backend/routes/booking.js`**
   * **Imports**: add `const Wallet = require('../models/Wallet');` (reuses `getCompanyParentId` added in Phase 3).
   * **`POST /create`**:
     * After fetching `bus` and `settings`: resolve `{ parentId }` via `getCompanyParentId(bus.operator)`, fetch `Wallet.findOne({ operator: parentId })` (`balance = wallet?.balance ?? 0`), check against `minWalletBalance = settings?.minWalletBalance ?? 100`.
     * If `balance < minWalletBalance`: return `400` `{ message: 'This operator is not accepting new bookings right now' }` (no wallet balance or internal reason exposed).

3. **`backend/utils/walletService.js`**
   * Confirm `creditWallet` and `debitWallet` check `balanceBefore` vs `balanceAfter` against `minWalletBalance` and call `createNotification(parentId, message, 'payment')` using **positional arguments** only on threshold crossing (eliminating spam notifications).

4. **`frontend/src/pages/customer/BusDetail.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**:
     * Store `acceptingBookings` from `GET /api/bus/:id` (`res.data.acceptingBookings !== false`).
     * When `acceptingBookings === false`, show banner `"This operator is not accepting new bookings right now"` and disable/hide the booking form submit button.

### Backward Compatibility (Phase 5)
* `GET /bus/:id` defaults `acceptingBookings` safely; all already-booked parcels continue moving through `mark-received`, `mark-loaded`, `mark-unloaded`, and `verify-delivery` regardless of low/negative wallet balance.

**→ STOP after Phase 5 for testing.**

---

## Phase 6: Admin Wallet Oversight & Bug Fixes

### Files to Create

1. **`frontend/src/pages/admin/Wallets.jsx`**
   * **Imports**:
     ```js
     import { useState, useEffect } from 'react';
     import AdminHeader from './AdminHeader';
     import api from '../../api/axios';
     ```
   * **Changes**:
     * Fetches `GET /api/admin/wallets` (and `GET /api/admin/wallets/reconcile` to surface any crash-orphaned bookings needing attention).
     * Displays every parent operator company with `balance`, `minWalletBalance`, `Low Balance` / `Healthy` badge, and actions:
       * **View Ledger**: calls `GET /api/admin/wallets/:operatorId/transactions` and shows paginated `WalletTransaction` rows (`type`, `direction`, `amount`, `balanceAfter`, `note`, `createdByRole`, `createdAt`).
       * **Adjust Balance**: modal/panel with `Credit` / `Debit` selector, `amount`, and required `reason`, submitting `POST /api/admin/wallets/:operatorId/adjust`. (Debits may take the wallet negative per Decision Q5.)

### Files to Modify

1. **`backend/routes/admin.js`**
   * **Imports**: add:
     ```js
     const Wallet = require('../models/Wallet');
     const WalletTransaction = require('../models/WalletTransaction');
     const { creditWallet, debitWallet, getCompanyParentId } = require('../utils/walletService');
     ```
   * **New Admin Wallet Routes** (all verify `req.user.role === 'admin'`; static routes placed **before** parameterized routes):
     * `GET /wallets`: queries all parent operators (`role: 'operator', parentOperator: null`), bulk-queries `Wallet`s (never creates documents; missing wallet = `balance: 0`) and `PlatformSettings` (`minWalletBalance ?? 100`), returns `{ wallets, minWalletBalance }`.
     * `GET /wallets/reconcile` *(static, placed BEFORE `/:operatorId`)*: queries bookings where `commissionDeducted: true` with no matching `commission_deduction` `WalletTransaction` (or `commissionRefunded: true` with no matching `commission_refund` `WalletTransaction`) so admins can detect/repair crash-interrupted claims.
     * `GET /wallets/:operatorId/transactions`: resolves `parentId` via `getCompanyParentId`, reads `Wallet.findOne` (never creates) and paginated/filterable `WalletTransaction`s.
     * `POST /wallets/:operatorId/adjust`: validates `direction` in `['credit', 'debit']`, `amount > 0`, and non-empty `reason`. Resolves `parentId`. Calls `creditWallet` or `debitWallet` with `type: 'admin_adjustment'`, `note: reason.trim()`, **`createdBy: null`**, **`createdByRole: 'admin'`** (never passes `req.user.userId` `'admin'` into an `ObjectId` field). Debit may drive wallet negative.
   * **`GET /settings` & `PATCH /settings`**:
     * Support reading and updating `minWalletBalance` (`typeof minWalletBalance === 'number' && minWalletBalance >= 0`).
   * **Fix Existing Bugs in `admin.js`**:
     * `GET /dashboard-stats` (`L81-83`): replace `{ $or: [{ isPaid: true }, { status: 'delivered' }] }` with `{ paymentStatus: 'paid', status: { $ne: 'cancelled' } }`.
     * `L186`, `L306`, `L546`, `L613`: fix `createNotification({ recipient, message })` → positional `createNotification(targetUserId, message, 'general')`. Confirm zero routes pass `req.user.userId` (`'admin'`) into any `ObjectId` field.

2. **`frontend/src/pages/admin/Settings.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**: Add `minWalletBalance` state (default `100`), hydrate from `GET /admin/settings`, render numeric input `"Minimum Operator Wallet Balance (₹)"`, and include `minWalletBalance: Number(minWalletBalance)` in `PATCH /admin/settings`.

3. **`frontend/src/pages/admin/Bookings.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**: Fix line `265` from `{b.isPaid ? 'PAID' : 'PENDING'}` to `{b.paymentStatus === 'paid' ? 'PAID' : 'PENDING'}`.

4. **`frontend/src/pages/admin/AdminHeader.jsx`** & **`frontend/src/pages/admin/Dashboard.jsx`**
   * **Imports**: *(unchanged)*
   * **Changes**: Add `{ to: '/admin/wallets', label: 'Wallets' }` in `AdminHeader.jsx` and a Wallet Oversight shortcut card/button in `admin/Dashboard.jsx`.

5. **`frontend/src/App.jsx`**
   * **Imports**: add `import AdminWallets from './pages/admin/Wallets';`
   * **Changes**: Add `<Route path="/admin/wallets" element={<ProtectedRoute allowedRoles={['admin']}><AdminWallets /></ProtectedRoute>} />`.

### Backward Compatibility (Phase 6)
* Existing `PlatformSettings` documents default cleanly to `minWalletBalance: 100`; fixing `isPaid` and `createNotification` restores broken metrics and admin notifications without schema breakage.

**→ STOP after Phase 6 for testing.**

---

## Phase 7: Revenue and Reports Cleanup

### Files to Modify

1. **`backend/routes/booking.js`**
   * **`GET /operator-revenue`**:
     * Query `{ bus: { $in: busIds }, paymentStatus: 'paid', status: { $ne: 'cancelled' } }` (excludes cancelled bookings).
     * Compute `platformCommissionAmount` as the sum of stored `b.commissionAmount` for bookings with `b.commissionDeducted === true && b.commissionAmount != null`, falling back to `Math.round(((b.fare || 0) * platformCommissionFeePercentage) / 100)` **only** for legacy paid bookings lacking a snapshot. Round total cleanly to 2 decimals.
     * Fix `revenueByMethod` mismatch to return `{ cash: 0, upi: 0, online: 0 }`:
       * `'cash'` → `revenueByMethod.cash`
       * `'upi'` → `revenueByMethod.upi`
       * legacy `'card' | 'netbanking' | 'wallet' | 'online'` → `revenueByMethod.online`
     * Read company wallet balance (`Wallet.findOne`, default `0`, no write) + `minWalletBalance` and return them alongside revenue stats.
   * **`GET /driver-cash-summary`** (**Decision Q3**):
     * Query `{ bus: { $in: busIds }, paymentMethod: 'cash', paymentStatus: 'paid', status: { $ne: 'cancelled' } }`, populate `bus` (`stops`), and include **only mid-road pickups** (`handoverStop?.stopType !== 'branch'`; legacy stops without `stopType` treated as mid-road) so cash collected at origin branches is never misattributed to driver cash-in-hand.

2. **`backend/routes/admin.js`**
   * **`GET /reports-summary`**:
     * Exclude cancelled bookings: `paidBookings = await Booking.find({ paymentStatus: 'paid', status: { $ne: 'cancelled' } })`.
     * Compute `totalPlatformCommission` from `WalletTransaction` ledger (`sum(commission_deduction) - sum(commission_refund)`) plus fallback calculation for any legacy paid bookings (`commissionDeducted !== true`), and compute `netOperatorRevenue = totalGrossRevenue - totalPlatformCommission`.

3. **`frontend/src/pages/operator/Dashboard.jsx`**
   * **Imports**: *(unchanged; already imports `useAuth`, `api`, `OperatorHeader`, `Link`)*
   * **Changes**:
     * Fetch `GET /api/wallet/my-wallet` alongside `/booking/operator-revenue`, `/auth/me`, and `/bus/platform-info`.
     * Display **Company Wallet Balance** (with low-balance alert/badge & link to `/operator/wallet`) and **Commission Paid** (`platformFeeAmount` using snapshots).
     * Fix fallbacks: `L47` `?? 10` → `?? 5` (for commission %), `L48` `?? 500` → `?? 50` (for max parcel weight).
     * Update Payment Channel cards, Payment Ratio donut, and CSV export to report `Cash` vs `UPI` (and show legacy `Online` separately if > 0).

### Backward Compatibility (Phase 7)
* Legacy paid bookings with `'card'`/`'netbanking'`/`'wallet'`/`'online'` and no `commissionAmount` snapshot seamlessly fall back to rate-based estimation while new bookings use exact `commissionAmount` snapshots and `WalletTransaction` ledger records.

**→ STOP after Phase 7 for final testing.**

---

## Flagged Items (Unchanged Unless Explicitly Requested)

1. **`checkAndAutoCancelBookings` (`backend/utils/bookingTimeout.js`) — Decision Q6**:
   * Currently imported at `backend/routes/booking.js:8` and **never invoked**.
   * Without online customer prepayment, bookings start with `paymentStatus: 'pending'` and no commission is deducted until drop-off/pickup, so `defaultCancellationFee` (`₹20`) and `"Refund of ₹X"` have no customer balance to deduct from or refund.
   * **Plan**: Left un-wired as confirmed.
2. **`!user?.parentOperator` Bug (`OperatorHeader.jsx`, `BusBookings.jsx`, `BusNumberBookings.jsx`) — Decision Q6**:
   * Resolved without modifying `AuthContext.jsx`, `routes/auth.js`, or `middleware/auth.js` by consuming `isParent` from `GET /api/wallet/my-wallet` in `OperatorHeader.jsx` and `callerIsParent` from `GET /api/booking/bus/:busId` & `GET /api/booking/bus-number/:busNumber` in `BusBookings.jsx` / `BusNumberBookings.jsx`.
3. **Multiple Fare & Commission Formulas Across the Repo**:
   * **Fare**: Production bookings use `distanceKm * 5` (`booking.js:54`, `BusDetail.jsx:194`); search preview uses `Math.max(30, minGap * 5)` (`customer/Dashboard.jsx:158`); static landing modals (`PricingSection.jsx`, `BookingModal.jsx`) use mock weight-based formulas unrelated to `booking.js`.
   * **Commission**: Previously calculated only on aggregate totals (`Math.round((total * pct) / 100)` in `booking.js:351` and `admin.js:720`), with `operator/Dashboard.jsx:47` defaulting to `10%` instead of `5%`. Standardized in Phases 1, 3, and 7 to per-booking 2-decimal snapshots (`Math.round(fare * rate) / 100`) and a consistent `5%` fallback.
