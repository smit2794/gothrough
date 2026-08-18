const nodemailer = require('nodemailer');

/**
 * Sends a parcel delivery verification OTP to the receiver's email via Nodemailer (Gmail SMTP).
 * 
 * @param {string|null} receiverEmail - Optional receiver email address.
 * @param {string} otp - 4-digit verification OTP.
 * @param {string} busNumber - Bus plate/registration number.
 * @param {string} handoverPlace - Dispatch/handover stop name.
 * @param {string} collectionPlace - Destination/collection stop name.
 */
async function sendOtpEmail(receiverEmail, otp, busNumber, handoverPlace, collectionPlace) {
  try {
    if (!receiverEmail || !receiverEmail.trim()) {
      console.log('ℹ️ [sendOtpEmail] No receiver email provided — skipping email dispatch.');
      return;
    }

    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_APP_PASSWORD;

    if (!emailUser || !emailPass) {
      console.log('⚠️ [sendOtpEmail] EMAIL_USER or EMAIL_APP_PASSWORD not set in environment variables — skipping OTP email dispatch.');
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    const mailOptions = {
      from: `"GoThrough Parcel Network" <${emailUser}>`,
      to: receiverEmail.trim(),
      subject: `Your GoThrough Delivery OTP — Bus ${busNumber}`,
      text: `Hello,\n\nYou have an incoming parcel scheduled for delivery on bus ${busNumber}.\n\nCollection Stop: ${collectionPlace}\nHandover Stop: ${handoverPlace}\n\nYour 4-Digit Delivery OTP is: ${otp}\n\nPlease share this OTP with the driver upon pickup to verify and collect your parcel.\n\nThank you for using GoThrough Parcel Delivery Network!`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background-color: #faf7f2; border: 1px solid #ebdccb; border-radius: 16px; color: #231f20;">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="display: inline-block; background-color: #b85d19; color: #ffffff; font-weight: 800; padding: 8px 16px; border-radius: 8px; font-size: 18px; letter-spacing: 0.5px;">
              🚌 GoThrough Parcel Network
            </div>
          </div>
          
          <h2 style="font-size: 20px; font-weight: 700; color: #231f20; margin-top: 0; text-align: center;">
            Incoming Parcel Delivery Notification
          </h2>
          
          <p style="font-size: 14px; color: #5a5047; line-height: 1.6;">
            A parcel has been booked for you on intercity bus <strong>#${busNumber}</strong>. Please present the collection OTP below to the driver when picking up your shipment.
          </p>

          <div style="background-color: #ffffff; border: 1px border #ebdccb; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px dashed #b85d19;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 1px; color: #8b8075; margin-bottom: 6px;">
              Your 4-Digit Delivery Verification OTP
            </div>
            <div style="font-family: monospace; font-size: 36px; font-weight: 900; color: #b85d19; letter-spacing: 6px;">
              ${otp}
            </div>
          </div>

          <div style="background-color: #ffffff; border-radius: 12px; padding: 16px; border: 1px solid #ebdccb; margin-bottom: 20px; font-size: 13px;">
            <div style="margin-bottom: 8px;">📍 <strong>Handover Stop:</strong> ${handoverPlace}</div>
            <div>🏁 <strong>Collection Stop:</strong> ${collectionPlace}</div>
            <div style="margin-top: 8px;">🚌 <strong>Bus Plate:</strong> #${busNumber}</div>
          </div>

          <p style="font-size: 12px; color: #8b8075; text-align: center; margin-bottom: 0;">
            Do not share this OTP with anyone other than the driver at pickup time.
          </p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ [sendOtpEmail] Delivery OTP successfully sent to ${receiverEmail} (Msg ID: ${info.messageId})`);
  } catch (err) {
    console.error(`❌ [sendOtpEmail] Failed to send OTP email to ${receiverEmail}:`, err.message);
  }
}

module.exports = { sendOtpEmail };
