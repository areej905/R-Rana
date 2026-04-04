import asyncHandler from 'express-async-handler'
import crypto from 'crypto'
import Booking from '../models/Booking.js'
import BookingStatusLog from '../models/BookingStatusLog.js'
import Customer from '../models/Customer.js'
import Voucher from '../models/Voucher.js'
import { sendBookingConfirmation } from '../utils/emailService.js'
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

  // Upsert customer record
  await Customer.findOneAndUpdate(
    { phone: booking.phone },
    { name: booking.customerName, email: booking.email, $inc: { totalBookings: 1 } },
    { upsert: true, new: true }
  )

  // Send confirmation email if email provided
  if (booking.email) {
    try { await sendBookingConfirmation(booking) } catch (_) {}
  }

  // Increment voucher usedCount if a voucher was applied
  if (booking.voucherApplied) {
    try { await Voucher.findByIdAndUpdate(booking.voucherApplied, { $inc: { usedCount: 1 } }) } catch (_) {}
  }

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
  generateBookingReceipt(res, booking)
})
