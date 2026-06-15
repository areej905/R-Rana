import nodemailer from 'nodemailer'

// Generic SMTP transport — lazy init so env vars are loaded first
// Fill SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in server/.env
const getTransporter = () => nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT  || '587'),
  secure: parseInt(process.env.SMTP_PORT  || '587') === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: { rejectUnauthorized: false },
})

// Check if SMTP is configured
const isEmailConfigured = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS)


// ─────────────────────────────────────────────
//  Shared premium email wrapper
// ─────────────────────────────────────────────
const emailWrapper = (bodyContent) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>BeautifyHub</title>
</head>
<body style="margin:0;padding:0;background:#0d0610;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0d0610;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:linear-gradient(160deg,#1a0a20 0%,#120818 100%);border-radius:24px;border:1px solid rgba(232,160,180,0.2);overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,0.6);">

        <!-- HEADER -->
        <tr>
          <td style="background:linear-gradient(135deg,#2d0f2a 0%,#1a0a20 100%);padding:32px 40px;text-align:center;border-bottom:1px solid rgba(232,160,180,0.15);">
            <div style="font-size:28px;margin-bottom:8px;">💄</div>
            <h1 style="margin:0;font-size:26px;font-weight:800;color:#E8A0B4;letter-spacing:3px;">BEAUTIFYHUB</h1>
            <p style="margin:6px 0 0;font-size:12px;color:#8B6070;letter-spacing:3px;text-transform:uppercase;">Premium Beauty Salon</p>
          </td>
        </tr>

        <!-- BODY -->
        <tr>
          <td style="padding:36px 40px;">
            ${bodyContent}
          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="background:rgba(0,0,0,0.3);padding:24px 40px;text-align:center;border-top:1px solid rgba(232,160,180,0.1);">
            <p style="margin:0 0 8px;font-size:13px;color:#8B6070;">© 2025 BeautifyHub Salon · All rights reserved</p>
            <p style="margin:0;font-size:12px;color:#5a3d4a;">This is an automated email. Please do not reply.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`

// Shared table row helper
const bookingRow = (label, value, valueColor = '#FAF0F5') => `
  <tr>
    <td style="padding:10px 16px;color:#8B6070;font-size:13px;border-bottom:1px solid rgba(232,160,180,0.07);width:42%;">${label}</td>
    <td style="padding:10px 16px;font-weight:600;font-size:13px;color:${valueColor};border-bottom:1px solid rgba(232,160,180,0.07);">${value}</td>
  </tr>`

// ─────────────────────────────────────────────
//  1. Core send function
// ─────────────────────────────────────────────
export const sendEmail = async (to, subject, html) => {
  if (!isEmailConfigured()) {
    console.warn(`⚠️  SMTP not configured — skipping email to ${to}. Add SMTP_USER & SMTP_PASS to .env`)
    return
  }
  const fromName = process.env.SMTP_FROM_NAME || 'BeautifyHub Salon'
  const mailOptions = {
    from: `"${fromName} 💄" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  }
  try {
    const info = await getTransporter().sendMail(mailOptions)
    console.log(`✅ Email sent to ${to}: ${info.messageId}`)
    return info
  } catch (error) {
    console.error('❌ Email send error:', error.message)
    throw error
  }
}

// ─────────────────────────────────────────────
//  2. Booking Placed (Pending) — sent on booking submit
// ─────────────────────────────────────────────
export const sendBookingConfirmation = async (booking) => {
  const subject = `⏳ Booking Received — ${booking.bookingId} | BeautifyHub`

  const body = `
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:52px;margin-bottom:12px;">🌸</div>
      <h2 style="margin:0;color:#FAF0F5;font-size:22px;font-weight:800;">Booking Received!</h2>
      <div style="display:inline-block;margin-top:10px;background:rgba(255,183,77,0.12);color:#FFB74D;padding:5px 20px;border-radius:20px;font-size:12px;font-weight:700;letter-spacing:2px;border:1px solid rgba(255,183,77,0.25);">
        ⏳ PENDING — ADMIN REVIEW
      </div>
    </div>

    <p style="color:#c9a8b8;font-size:14px;margin-bottom:24px;line-height:1.7;">
      Dear <strong style="color:#FAF0F5;">${booking.customerName}</strong>,<br/><br/>
      Thank you for choosing <strong style="color:#E8A0B4;">BeautifyHub</strong>! We have received your booking request. Our team will review it and you will receive a confirmation email shortly. 💕
    </p>

    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(232,160,180,0.15);border-radius:16px;overflow:hidden;margin-bottom:24px;">
      <div style="background:rgba(232,160,180,0.08);padding:12px 16px;border-bottom:1px solid rgba(232,160,180,0.1);">
        <span style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#E8A0B4;font-weight:700;">📋 Booking Details</span>
      </div>
      <table width="100%" cellpadding="0" cellspacing="0">
        ${bookingRow('Booking ID', `<span style="font-family:monospace;color:#E8A0B4;font-weight:800;">${booking.bookingId}</span>`, '#FAF0F5')}
        ${bookingRow('Date', new Date(booking.bookingDate).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' }))}
        ${bookingRow('Time Slot', booking.timeSlot)}
        ${bookingRow('Payment Method', booking.paymentMethod)}
        ${bookingRow('Total Amount', `Rs. ${(booking.totalAmount || 0).toLocaleString()}`, '#D4A853')}
        ${booking.preferredStaffName ? bookingRow('Preferred Staff', booking.preferredStaffName) : ''}
      </table>
    </div>

    <div style="background:rgba(255,183,77,0.07);border:1px solid rgba(255,183,77,0.2);border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="color:#FFB74D;font-weight:700;margin:0 0 4px;font-size:14px;">⏳ What happens next?</p>
      <p style="color:#c9a8b8;font-size:13px;margin:0;line-height:1.6;">Our admin will review your booking and send you a confirmation email. This usually takes less than 1 hour.</p>
    </div>

    <p style="color:#8B6070;font-size:13px;text-align:center;">We look forward to pampering you! 💅✨</p>
  `

  return sendEmail(booking.email, subject, emailWrapper(body))
}

// ─────────────────────────────────────────────
//  3. Booking Status Update (Confirmed / Cancelled)
// ─────────────────────────────────────────────
export const sendBookingStatusEmail = async (booking, newStatus) => {
  if (!booking.email) return

  const isConfirmed = newStatus === 'confirmed'
  const isCancelled = newStatus === 'cancelled'
  if (!isConfirmed && !isCancelled) return

  const subject = isConfirmed
    ? `✅ Booking Confirmed — ${booking.bookingId} | BeautifyHub`
    : `❌ Booking Cancelled — ${booking.bookingId} | BeautifyHub`

  const statusColor  = isConfirmed ? '#66BB6A' : '#EF5350'
  const statusBg     = isConfirmed ? 'rgba(102,187,106,0.08)' : 'rgba(239,83,80,0.08)'
  const statusBorder = isConfirmed ? 'rgba(102,187,106,0.25)' : 'rgba(239,83,80,0.25)'
  const statusEmoji  = isConfirmed ? '✅' : '❌'
  const statusText   = isConfirmed ? 'Confirmed!' : 'Cancelled'
  const statusMsg    = isConfirmed
    ? 'Great news! Your appointment has been <strong style="color:#66BB6A;">confirmed</strong> by our team. We are excited to serve you!'
    : 'We are sorry to inform you that your booking has been <strong style="color:#EF5350;">cancelled</strong>. Please contact us or re-book at your convenience.'
  const statusNote   = isConfirmed
    ? '📍 Please arrive 5 minutes before your scheduled time. See you soon! 💕'
    : '📞 For any questions, please visit us or call the salon directly.'

  const body = `
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:56px;margin-bottom:14px;">${statusEmoji}</div>
      <h2 style="margin:0;color:#FAF0F5;font-size:24px;font-weight:800;">Booking ${statusText}</h2>
      <div style="width:60px;height:3px;background:linear-gradient(90deg,#E8A0B4,#D4A853);margin:14px auto 0;border-radius:10px;"></div>
    </div>

    <p style="color:#c9a8b8;font-size:14px;margin-bottom:24px;line-height:1.7;">
      Dear <strong style="color:#FAF0F5;">${booking.customerName}</strong>,<br/><br/>
      ${statusMsg}
    </p>

    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(232,160,180,0.15);border-radius:16px;overflow:hidden;margin-bottom:20px;">
      <div style="background:rgba(232,160,180,0.08);padding:12px 16px;border-bottom:1px solid rgba(232,160,180,0.1);">
        <span style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#E8A0B4;font-weight:700;">📋 Your Booking</span>
      </div>
      <table width="100%" cellpadding="0" cellspacing="0">
        ${bookingRow('Booking ID', `<span style="font-family:monospace;color:#E8A0B4;font-weight:800;">${booking.bookingId}</span>`, '#FAF0F5')}
        ${bookingRow('Date', new Date(booking.bookingDate).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' }))}
        ${bookingRow('Time Slot', booking.timeSlot)}
        ${bookingRow('Payment', booking.paymentMethod)}
        ${bookingRow('Total Amount', `Rs. ${(booking.totalAmount || 0).toLocaleString()}`, '#D4A853')}
        ${bookingRow('Status', `<span style="color:${statusColor};font-weight:800;">${statusText}</span>`, '#FAF0F5')}
      </table>
    </div>

    <div style="background:${statusBg};border:1px solid ${statusBorder};border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="color:${statusColor};font-weight:600;margin:0;font-size:13px;line-height:1.6;">${statusNote}</p>
    </div>

    ${isConfirmed ? `
    <div style="text-align:center;background:linear-gradient(135deg,rgba(232,160,180,0.08),rgba(212,168,83,0.06));border:1px solid rgba(232,160,180,0.15);border-radius:14px;padding:20px;">
      <p style="font-size:20px;margin:0 0 8px;">💄✨💅</p>
      <p style="color:#E8A0B4;font-weight:700;margin:0;font-size:15px;">We can't wait to see you!</p>
      <p style="color:#8B6070;font-size:13px;margin:6px 0 0;">Your beauty experience awaits at BeautifyHub Salon</p>
    </div>` : ''}
  `

  return sendEmail(booking.email, subject, emailWrapper(body))
}

// ─────────────────────────────────────────────
//  4. Booking Reminder (day before)
// ─────────────────────────────────────────────
export const sendBookingReminder = async (booking) => {
  const subject = `⏰ Reminder: Appointment Tomorrow — ${booking.bookingId} | BeautifyHub`

  const body = `
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:52px;margin-bottom:12px;">⏰</div>
      <h2 style="margin:0;color:#FAF0F5;font-size:22px;font-weight:800;">Appointment Tomorrow!</h2>
      <div style="width:60px;height:3px;background:linear-gradient(90deg,#E8A0B4,#D4A853);margin:14px auto 0;border-radius:10px;"></div>
    </div>

    <p style="color:#c9a8b8;font-size:14px;margin-bottom:24px;line-height:1.7;">
      Dear <strong style="color:#FAF0F5;">${booking.customerName}</strong>,<br/><br/>
      This is a friendly reminder about your beauty appointment <strong style="color:#D4A853;">tomorrow</strong>. We're all set to pamper you! 💕
    </p>

    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(232,160,180,0.15);border-radius:16px;overflow:hidden;margin-bottom:20px;">
      <div style="background:rgba(232,160,180,0.08);padding:12px 16px;border-bottom:1px solid rgba(232,160,180,0.1);">
        <span style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#E8A0B4;font-weight:700;">📋 Appointment Details</span>
      </div>
      <table width="100%" cellpadding="0" cellspacing="0">
        ${bookingRow('Booking ID', `<span style="font-family:monospace;color:#E8A0B4;">${booking.bookingId}</span>`, '#FAF0F5')}
        ${bookingRow('Date', new Date(booking.bookingDate).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' }))}
        ${bookingRow('Time Slot', booking.timeSlot)}
      </table>
    </div>

    <div style="background:rgba(212,168,83,0.07);border:1px solid rgba(212,168,83,0.2);border-radius:12px;padding:16px 20px;">
      <p style="color:#D4A853;font-weight:600;margin:0;font-size:13px;">📍 Please arrive 5 minutes early. See you tomorrow! ✨</p>
    </div>
  `

  return sendEmail(booking.email, subject, emailWrapper(body))
}

// ─────────────────────────────────────────────
//  5. Staff Leave Decision
// ─────────────────────────────────────────────
export const sendLeaveDecisionToStaff = async ({ staffEmail, staffName, status, fromDate, toDate, reason }) => {
  const isApproved = status === 'approved'
  const subject = `${isApproved ? '✅ Leave Approved' : '❌ Leave Rejected'} — BeautifyHub`
  const statusColor = isApproved ? '#66BB6A' : '#EF5350'

  const body = `
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:48px;margin-bottom:12px;">${isApproved ? '✅' : '❌'}</div>
      <h2 style="margin:0;color:#FAF0F5;font-size:22px;font-weight:800;">Leave Request ${isApproved ? 'Approved' : 'Rejected'}</h2>
    </div>

    <p style="color:#c9a8b8;font-size:14px;margin-bottom:24px;line-height:1.7;">
      Dear <strong style="color:#FAF0F5;">${staffName}</strong>,<br/><br/>
      Your leave request has been <strong style="color:${statusColor};">${status}</strong> by management.
    </p>

    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(232,160,180,0.15);border-radius:16px;overflow:hidden;margin-bottom:20px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${bookingRow('From', new Date(fromDate).toDateString())}
        ${bookingRow('To', new Date(toDate).toDateString())}
        ${bookingRow('Reason', reason || '—')}
        ${bookingRow('Status', `<span style="color:${statusColor};font-weight:800;">${status.toUpperCase()}</span>`, '#FAF0F5')}
      </table>
    </div>

    <p style="color:#8B6070;font-size:13px;text-align:center;">
      ${isApproved ? 'Enjoy your leave! 🌸 Rest well.' : 'For any concerns, please contact management.'}
    </p>
  `

  return sendEmail(staffEmail, subject, emailWrapper(body))
}

// ─────────────────────────────────────────────
//  6. Staff Leave Alert to Customer
// ─────────────────────────────────────────────
export const sendStaffLeaveAlertToCustomer = async ({ customerEmail, customerName, staffName, bookingDate, timeSlot, bookingId }) => {
  const subject = `📋 Staff Update for Your Booking — BeautifyHub`

  const body = `
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:48px;margin-bottom:12px;">📋</div>
      <h2 style="margin:0;color:#FAF0F5;font-size:22px;font-weight:800;">Staff Change Notice</h2>
    </div>

    <p style="color:#c9a8b8;font-size:14px;margin-bottom:24px;line-height:1.7;">
      Dear <strong style="color:#FAF0F5;">${customerName}</strong>,<br/><br/>
      <strong>${staffName}</strong>, who you had selected for your appointment, will be on approved leave on your booking date. Don't worry — we will assign another equally skilled team member. Your booking remains <strong style="color:#66BB6A;">confirmed</strong>. 💕
    </p>

    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(232,160,180,0.15);border-radius:16px;overflow:hidden;margin-bottom:20px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${bookingRow('Booking ID', `<span style="font-family:monospace;color:#E8A0B4;">${bookingId}</span>`, '#FAF0F5')}
        ${bookingRow('Date', new Date(bookingDate).toDateString())}
        ${bookingRow('Time Slot', timeSlot)}
      </table>
    </div>

    <p style="color:#8B6070;font-size:13px;text-align:center;">We apologize for any inconvenience. We look forward to serving you! 💄</p>
  `

  return sendEmail(customerEmail, subject, emailWrapper(body))
}
