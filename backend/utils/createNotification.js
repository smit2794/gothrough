const Notification = require('../models/Notification');

async function createNotification(userId, message, type = 'general', relatedBookingId = null) {
  try {
    if (!userId || !message) return null;
    const notification = new Notification({
      user: userId,
      message,
      type,
      relatedBookingId: relatedBookingId || null,
    });
    await notification.save();
    return notification;
  } catch (err) {
    console.error('Error creating notification:', err);
    return null;
  }
}

module.exports = { createNotification };
