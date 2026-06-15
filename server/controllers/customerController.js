import asyncHandler from 'express-async-handler'
import jwt from 'jsonwebtoken'
import Customer from '../models/Customer.js'
import Order from '../models/Order.js'
import Admin from '../models/Admin.js'
import Notification from '../models/Notification.js'
import Review from '../models/Review.js'
import Booking from '../models/Booking.js'

const generateToken = (id) =>
  jwt.sign({ id, type: 'customer' }, process.env.JWT_SECRET, { expiresIn: '30d' })

// ── Email Login / Register (No OAuth — just name + Gmail) ─────────────────────
// POST /api/customer/auth/email
// Frontend sends { name, email }
export const emailLogin = asyncHandler(async (req, res) => {
  const { name, email } = req.body
  if (!email) { res.status(400); throw new Error('Email is required') }

  const cleanEmail = email.trim().toLowerCase()
  const cleanName  = (name || '').trim()

  // Validate it looks like a Gmail
  if (!cleanEmail.includes('@')) { res.status(400); throw new Error('Enter a valid email address') }

  // Find or create customer
  let customer = await Customer.findOne({ email: cleanEmail })
  if (customer) {
    // Existing — update name + last login
    if (cleanName) customer.name = cleanName
    customer.username    = cleanEmail.split('@')[0]
    customer.lastLoginAt = new Date()
    await customer.save()
  } else {
    // New customer — create account
    if (!cleanName) { res.status(400); throw new Error('Name is required for first-time login') }
    customer = await Customer.create({
      name:        cleanName,
      username:    cleanEmail.split('@')[0],
      email:       cleanEmail,
      lastLoginAt: new Date(),
    })
  }

  res.json({
    success: true,
    token: generateToken(customer._id),
    customer: {
      _id:       customer._id,
      name:      customer.name,
      username:  customer.username,
      email:     customer.email,
      createdAt: customer.createdAt,
    },
  })
})

// ── Get My Orders ─────────────────────────────────────────────────────────────
// GET /api/customer/orders  (requires customerAuth)
export const getMyOrders = asyncHandler(async (req, res) => {
  const { _id, email } = req.customer

  // Match by customerId OR by email (catches old orders placed before login fix)
  const orders = await Order.find({
    $or: [
      { customerId: _id },
      { email: email.toLowerCase() },
    ],
    isDeleted: { $ne: true },
  }).sort({ createdAt: -1 })

  res.json({ success: true, data: orders })
})

// ── Get My Bookings ───────────────────────────────────────────────────────────
// GET /api/customer/bookings  (requires customerAuth)
export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    email: req.customer.email.toLowerCase(),
    isDeleted: { $ne: true },
  })
    .populate('selectedServices', 'name price')
    .populate('dealsApplied', 'title price')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: bookings })
})

// ── Customer Confirms Received ────────────────────────────────────────────────
// PUT /api/customer/orders/:orderId/received
export const customerConfirmReceived = asyncHandler(async (req, res) => {
  const { _id, email } = req.customer

  const order = await Order.findOne({
    orderId: req.params.orderId,
    $or: [
      { customerId: _id },
      { email: email.toLowerCase() },
    ],
    isDeleted: { $ne: true },
  })

  if (!order) { res.status(404); throw new Error('Order not found or not yours') }
  if (order.customerConfirmedReceived) {
    return res.json({ success: true, message: 'Already confirmed', data: order })
  }

  order.customerConfirmedReceived = true
  order.customerConfirmedAt = new Date()
  order.status = 'delivered'
  // Removed automatic paymentStatus = 'paid' for COD. Only Admin can mark cash payments as paid.
  await order.save()

  const deliveryLabel = order.deliveryType === 'online_delivery' ? '🚚 Home Delivery' : '🏪 Salon Pickup'
  const msg = `📦 Customer ${req.customer.name} confirmed receipt of Order ${order.orderId} (${deliveryLabel}) — Rs. ${order.totalAmount?.toLocaleString()}`
  const allAdmins = await Admin.find({}, '_id')
  await Promise.all(allAdmins.map(a =>
    Notification.create({ recipient: a._id, recipientModel: 'Admin', message: msg, type: 'general' })
  ))

  res.json({ success: true, message: 'Order marked as received!', data: order })
})

// ── Submit Review ─────────────────────────────────────────────────────────────
// POST /api/customer/reviews
export const submitReview = asyncHandler(async (req, res) => {
  const { targetType, targetId, targetName, rating, comment, orderId, bookingId } = req.body
  if (!targetType || !targetId || !rating) {
    res.status(400); throw new Error('targetType, targetId and rating are required')
  }
  // Prevent duplicate reviews for same item from same order/booking
  const dupFilter = { customer: req.customer._id, targetId }
  if (orderId)   dupFilter.orderId   = orderId
  if (bookingId) dupFilter.bookingId = bookingId
  const existing = await Review.findOne(dupFilter)
  if (existing) { res.status(400); throw new Error('You already reviewed this item') }

  const review = await Review.create({
    customer:     req.customer._id,
    customerName: req.customer.name,
    customerPic:  req.customer.picture || '',
    targetType, targetId, targetName,
    rating:    Number(rating),
    comment:   comment || '',
    orderId:   orderId   || '',
    bookingId: bookingId || '',
    isApproved: false, // admin must approve first
  })

  // Notify admin of new review pending approval
  try {
    const allAdmins = await Admin.find({}, '_id')
    const msg = `⭐ New ${targetType} review from ${req.customer.name} for "${targetName}" — ${rating}/5 stars (pending approval)`
    await Promise.all(allAdmins.map(a =>
      Notification.create({ recipient: a._id, recipientModel: 'Admin', message: msg, type: 'general' })
    ))
  } catch (_) { /* non-blocking */ }

  res.status(201).json({ success: true, data: review })
})

// ── Get Reviews — PUBLIC (only approved) ─────────────────────────────────────
// GET /api/customer/reviews?targetId=xxx&targetType=service
export const getReviews = asyncHandler(async (req, res) => {
  const filter = { isApproved: true }
  if (req.query.targetId)   filter.targetId   = req.query.targetId
  if (req.query.targetType) filter.targetType = req.query.targetType
  const reviews = await Review.find(filter).sort({ createdAt: -1 })
  res.json({ success: true, data: reviews })
})

// ── Admin: Get ALL Reviews (pending + approved) ───────────────────────────────
// GET /api/customer/admin/reviews
export const adminGetAllReviews = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.isApproved !== undefined) filter.isApproved = req.query.isApproved === 'true'
  if (req.query.targetType) filter.targetType = req.query.targetType
  const reviews = await Review.find(filter).sort({ createdAt: -1 })
  res.json({ success: true, data: reviews })
})

// ── Admin: Approve Review ─────────────────────────────────────────────────────
// PUT /api/customer/admin/reviews/:id/approve
export const adminApproveReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isApproved: true },
    { new: true }
  )
  if (!review) { res.status(404); throw new Error('Review not found') }
  res.json({ success: true, data: review })
})

// ── Admin: Reject / Delete Review ────────────────────────────────────────────
// DELETE /api/customer/admin/reviews/:id
export const adminDeleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id)
  if (!review) { res.status(404); throw new Error('Review not found') }
  res.json({ success: true, message: 'Review deleted' })
})

// ── Admin: Delete Customer ───────────────────────────────────────────────────
// DELETE /api/customer/admin/list/:id
export const adminDeleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findByIdAndDelete(req.params.id)
  if (!customer) { res.status(404); throw new Error('Customer not found') }
  res.json({ success: true, message: 'Customer deleted successfully' })
})

// ── Admin: Get All Customers ──────────────────────────────────────────────────
// GET /api/customer/admin/list
export const getAllCustomers = asyncHandler(async (req, res) => {
  const customers = await Customer.find()
    .select('name username email lastLoginAt createdAt')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: customers })
})
