import asyncHandler from 'express-async-handler'
import Payment from '../models/Payment.js'
import Booking from '../models/Booking.js'
import cloudinary from '../utils/cloudinary.js'
import { Readable } from 'stream'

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

// POST /api/payments/upload-proof — Public (called before booking exists, no auth)
export const uploadProof = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400)
    throw new Error('No image file provided')
  }

  // Check Cloudinary is configured
  if (!process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME === 'your_cloud_name') {
    res.status(503)
    throw new Error('Cloudinary is not configured yet. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env')
  }

  // Stream buffer to Cloudinary
  const uploadResult = await new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'beautifyhub/payment_proofs',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) reject(error)
        else resolve(result)
      }
    )
    const readableStream = new Readable()
    readableStream.push(req.file.buffer)
    readableStream.push(null)
    readableStream.pipe(uploadStream)
  })

  res.json({
    success: true,
    data: {
      url:      uploadResult.secure_url,
      publicId: uploadResult.public_id,
    }
  })
})

