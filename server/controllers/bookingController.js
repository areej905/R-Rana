import asyncHandler from 'express-async-handler'
import crypto from 'crypto'
import Booking from '../models/Booking.js'
import BookingStatusLog from '../models/BookingStatusLog.js'
import Customer from '../models/Customer.js'
import Admin from '../models/Admin.js'
import Notification from '../models/Notification.js'
import { sendBookingStatusEmail } from '../utils/emailService.js'
import { generateBookingReceipt } from '../utils/pdfGenerator.js'

// Helper: generate unique booking ID using crypto (no extra dependency)
const genBookingId = () => `BK-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`

export const getBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ isDeleted: { $ne: true } }).populate('selectedServices', 'name price').sort({ createdAt: -1 })
  res.json({ success: true, data: bookings })
})

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('selectedServices dealApplied')
  if (!booking) { res.status(404); throw new Error('Booking not found') }
  res.json({ success: true, data: booking })
})

export const createBooking = asyncHandler(async (req, res) => {
  const bookingId = genBookingId()
  const booking = await Booking.create({ ...req.body, bookingId })

  // ── Save / update customer record in DB (name, phone, email) ──
  if (booking.phone) {
    await Customer.findOneAndUpdate(
      { phone: booking.phone },
      {
        name:  booking.customerName,
        email: booking.email || '',
        $inc:  { totalBookings: 1 },
      },
      { upsert: true, new: true }
    )
  }

  // ── Notify admin of new booking ──────────────────────────────
  try {
    const admin = await Admin.findOne({ role: 'admin' })
    if (admin) {
      Notification.create({
        recipient: admin._id,
        recipientModel: 'Admin',
        message: `📅 New booking by ${booking.customerName} (${booking.phone}) — ${bookingId} — Rs. ${(booking.totalAmount || 0).toLocaleString()}`,
        type: 'booking',
      }).catch(() => {})
    }
  } catch (_) {}

  // NOTE: No email sent on creation — email is sent ONLY when admin
  // changes status to "confirmed" or "cancelled" via updateBooking below.

  res.status(201).json({ success: true, data: booking })
})


export const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
  if (!booking) { res.status(404); throw new Error('Booking not found') }

  const oldStatus = booking.status
  Object.assign(booking, req.body)
  await booking.save()

  // Log status change
  if (req.body.status && req.body.status !== oldStatus) {
    await BookingStatusLog.create({
      booking: booking._id,
      oldStatus,
      newStatus: req.body.status,
      changedBy: req.user._id,
      changedByModel: req.user.role === 'admin' ? 'Admin' : 'Staff',
    })

    // Send real-time email to customer when admin confirms or cancels
    if (booking.email) {
      try { await sendBookingStatusEmail(booking, req.body.status) } catch (_) {}
    }
  }

  res.json({ success: true, data: booking })
})

export const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  )
  if (!booking) { res.status(404); throw new Error('Booking not found') }
  res.json({ success: true, message: 'Booking removed' })
})

export const getBookingReceipt = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('selectedServices', 'name price')
  if (!booking) { res.status(404); throw new Error('Booking not found') }
  await generateBookingReceipt(res, booking)
})

// ── Track Booking by bookingId (Public) ─────────────────────────
export const trackBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingId: req.params.bookingId, isDeleted: { $ne: true } })
    .select('-isDeleted -deletedAt -__v')
    .populate('selectedServices', 'name price')
  if (!booking) { res.status(404); throw new Error('Booking not found. Check your Booking ID.') }
  res.json({ success: true, data: booking })
})

// ── Mark Payment Received (Admin) ───────────────────────────────
export const markPaymentReceived = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { paymentStatus: 'paid' },
    { new: true }
  )
  if (!booking) { res.status(404); throw new Error('Booking not found') }
  res.json({ success: true, data: booking })
})
