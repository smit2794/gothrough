const { createNotification } = require('./createNotification');
const PlatformSettings = require('../models/PlatformSettings');

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

async function checkAndAutoCancelBooking(booking) {
  if (
    booking.status === 'waiting_for_pickup' &&
    booking.waitingSince &&
    (Date.now() - new Date(booking.waitingSince).getTime()) > FIFTEEN_MINUTES_MS
  ) {
    const settings = await PlatformSettings.findOne();
    const cancellationFee = settings?.defaultCancellationFee ?? 20;

    booking.status = 'cancelled';
    booking.cancellationReason = 'auto_timeout';

    if (booking.paymentStatus === 'paid') {
      if (booking.fare > cancellationFee) {
        const refundAmount = booking.fare - cancellationFee;
        booking.refundNote = `Refund of ₹${refundAmount} will be processed (₹${cancellationFee} cancellation fee applies for missed pickup).`;
      } else {
        booking.refundNote = 'Full fare forfeited as cancellation fee for missed pickup.';
      }
    } else {
      booking.refundNote = null;
    }

    await booking.save();

    const notifMsg = `Your booking was automatically cancelled — driver waited over 15 minutes at pickup. ${booking.refundNote || ''}`.trim();
    await createNotification(booking.customer, notifMsg, 'auto_cancelled', booking._id);
  }

  return booking;
}

async function checkAndAutoCancelBookings(bookings) {
  const results = [];
  for (const booking of bookings) {
    const updated = await checkAndAutoCancelBooking(booking);
    results.push(updated);
  }
  return results;
}

module.exports = { checkAndAutoCancelBooking, checkAndAutoCancelBookings };