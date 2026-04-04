import asyncHandler from 'express-async-handler'
import Payment from '../models/Payment.js'
import Booking from '../models/Booking.js'

export const getPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find().populate('bookingId', 'bookingId customerName totalAmount')
  res.json({ success: true, data: payments })
})

export const getPaymentByBooking = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ bookingId: req.params.bookingId }).populate('bookingId')
  if (!payment) { res.status(404); throw new Error('Payment not found') }
  res.json({ success: true, data: payment })
})

export const createPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.create(req.body)

  // Update booking payment status
  if (req.body.status === 'completed') {
    await Booking.findByIdAndUpdate(req.body.bookingId, {
      paymentStatus: 'paid',
      paymentMethod: req.body.method,
    })
  }

  res.status(201).json({ success: true, data: payment })
})

export const updatePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, { new: true })
  if (!payment) { res.status(404); throw new Error('Payment not found') }
  res.json({ success: true, data: payment })
})
