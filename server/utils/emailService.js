import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
})

/**
 * Send an email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML body
 */
export const sendEmail = async (to, subject, html) => {
  const mailOptions = {
    from: `"BeautifyHub Salon" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  }

  try {
    const info = await transporter.sendMail(mailOptions)
    console.log(`Email sent: ${info.messageId}`)
    return info
  } catch (error) {
    console.error('Email send error:', error.message)
    throw error
  }
}

/**
 * Send a booking confirmation email
 */
export const sendBookingConfirmation = async (booking) => {
  const subject = `Booking Confirmed – ${booking.bookingId}`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
      <h2 style="color: #a0566b;">BeautifyHub Salon — Booking Confirmation</h2>
      <p>Dear <strong>${booking.customerName}</strong>,</p>
      <p>Your booking has been confirmed!</p>
      <table style="width:100%; border-collapse: collapse;">
        <tr><td style="padding:8px; font-weight:bold;">Booking ID</td><td>${booking.bookingId}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Date</td><td>${new Date(booking.bookingDate).toDateString()}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Time Slot</td><td>${booking.timeSlot}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Total Amount</td><td>PKR ${booking.totalAmount}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Payment Method</td><td>${booking.paymentMethod}</td></tr>
      </table>
      <p style="margin-top: 20px;">We look forward to seeing you!</p>
      <p style="color: #888; font-size: 12px;">— BeautifyHub Salon Team</p>
    </div>
  `
  return sendEmail(booking.email, subject, html)
}

/**
 * Send a booking reminder email
 */
export const sendBookingReminder = async (booking) => {
  const subject = `Reminder: Your Appointment Tomorrow – ${booking.bookingId}`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
      <h2 style="color: #a0566b;">BeautifyHub Salon — Appointment Reminder</h2>
      <p>Dear <strong>${booking.customerName}</strong>,</p>
      <p>This is a friendly reminder about your appointment tomorrow.</p>
      <table style="width:100%; border-collapse: collapse;">
        <tr><td style="padding:8px; font-weight:bold;">Date</td><td>${new Date(booking.bookingDate).toDateString()}</td></tr>
        <tr><td style="padding:8px; font-weight:bold;">Time Slot</td><td>${booking.timeSlot}</td></tr>
      </table>
      <p style="margin-top: 20px;">See you soon!</p>
      <p style="color: #888; font-size: 12px;">— BeautifyHub Salon Team</p>
    </div>
  `
  return sendEmail(booking.email, subject, html)
}
/**
 * Notify staff member about their leave decision (approved / rejected)
 */
export const sendLeaveDecisionToStaff = async ({ staffEmail, staffName, status, fromDate, toDate, reason }) => {
  const isApproved = status === 'approved'
  const subject = `Leave Request ${isApproved ? 'Approved ✅' : 'Rejected ❌'} — BeautifyHub`
  const color = isApproved ? '#66BB6A' : '#EF5350'
  const emoji = isApproved ? '✅' : '❌'
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #1a0a14; color: #f0dde6; padding: 32px; border-radius: 12px;">
      <h2 style="color: #E8A0B4; margin-bottom: 4px;">BeautifyHub Salon</h2>
      <p style="color: #8B6070; font-size: 13px; margin-bottom: 24px;">Staff Portal Notification</p>
      <h3 style="color: ${color};">${emoji} Leave Request ${isApproved ? 'Approved' : 'Rejected'}</h3>
      <p>Dear <strong>${staffName}</strong>,</p>
      <p>Your leave request has been <strong style="color:${color};">${status}</strong> by the management.</p>
      <table style="width:100%; border-collapse:collapse; margin: 16px 0;">
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">From</td><td style="padding:8px; font-weight:600;">${new Date(fromDate).toDateString()}</td></tr>
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">To</td><td style="padding:8px; font-weight:600;">${new Date(toDate).toDateString()}</td></tr>
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">Reason</td><td style="padding:8px;">${reason || '—'}</td></tr>
      </table>
      ${isApproved ? '<p style="color:#66BB6A;">Enjoy your leave! 🌸</p>' : '<p style="color:#EF5350;">If you have questions, please contact the admin.</p>'}
      <p style="color:#8B6070; font-size:12px; margin-top: 24px;">— BeautifyHub Salon Team</p>
    </div>
  `
  return sendEmail(staffEmail, subject, html)
}

/**
 * Notify a customer that their selected staff member is on approved leave
 * covering their booking date
 */
export const sendStaffLeaveAlertToCustomer = async ({ customerEmail, customerName, staffName, bookingDate, timeSlot, bookingId }) => {
  const subject = `Important: Staff Update for Your Booking — BeautifyHub`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #1a0a14; color: #f0dde6; padding: 32px; border-radius: 12px;">
      <h2 style="color: #E8A0B4; margin-bottom: 4px;">BeautifyHub Salon</h2>
      <p style="color: #8B6070; font-size: 13px; margin-bottom: 24px;">Booking Update Notification</p>
      <h3 style="color: #D4A853;">📋 Staff Change Notice</h3>
      <p>Dear <strong>${customerName}</strong>,</p>
      <p>We wanted to let you know that <strong>${staffName}</strong>, who you had selected for your appointment, will be on <strong style="color:#E8A0B4;">approved leave</strong> on your booking date.</p>
      <table style="width:100%; border-collapse:collapse; margin: 16px 0;">
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">Booking ID</td><td style="padding:8px; font-weight:600;">${bookingId}</td></tr>
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">Date</td><td style="padding:8px; font-weight:600;">${new Date(bookingDate).toDateString()}</td></tr>
        <tr><td style="padding:8px; color:#8B6070; font-size:13px;">Time Slot</td><td style="padding:8px; font-weight:600;">${timeSlot}</td></tr>
      </table>
      <p>Don't worry — we will assign another equally skilled team member for your appointment. Your booking remains <strong style="color:#66BB6A;">confirmed</strong>.</p>
      <p>We apologize for any inconvenience and look forward to serving you! 💕</p>
      <p style="color:#8B6070; font-size:12px; margin-top: 24px;">— BeautifyHub Salon Team</p>
    </div>
  `
  return sendEmail(customerEmail, subject, html)
}
