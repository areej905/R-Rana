import asyncHandler from 'express-async-handler'
import jwt from 'jsonwebtoken'
import Order from '../models/Order.js'
import Inventory from '../models/Inventory.js'
import Admin from '../models/Admin.js'
import Notification from '../models/Notification.js'
import Customer from '../models/Customer.js'
import InventoryLog from '../models/InventoryLog.js'
import { upsertDailyRevenueHelper } from './reportController.js'

// ── Generate unique Order ID ─────────────────────────────────────
const generateOrderId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let id = 'ORD-'
  for (let i = 0; i < 7; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return id
}

// ── Place Order (Public) ─────────────────────────────────────────
// POST /api/orders
export const placeOrder = asyncHandler(async (req, res) => {
  const { customerName, phone, email, items, deliveryType, address, paymentMethod, screenshotUrl, transactionId, note } = req.body

  if (!customerName || !phone || !items?.length || !deliveryType || !paymentMethod) {
    res.status(400); throw new Error('Missing required fields')
  }
  if (deliveryType === 'online_delivery' && !address) {
    res.status(400); throw new Error('Address required for online delivery')
  }

  // Validate items + calculate totals from DB prices
  let totalAmount = 0
  const validatedItems = []
  for (const item of items) {
    const product = await Inventory.findById(item.product)
    if (!product || product.isDeleted || !product.showInShop) {
      res.status(400); throw new Error(`Product not available: ${item.productName}`)
    }
    if (product.quantity < item.quantity) {
      res.status(400); throw new Error(`Insufficient stock for: ${product.productName}`)
    }
    const subtotal = product.price * item.quantity
    totalAmount += subtotal
    validatedItems.push({
      product: product._id,
      productName: product.productName,
      imageUrl: product.imageUrl || '',
      quantity: item.quantity,
      price: product.price,
      subtotal,
    })
  }

  // Generate unique orderId
  let orderId, exists = true
  while (exists) {
    orderId = generateOrderId()
    exists = await Order.findOne({ orderId })
  }

  // Optional: if customer is logged in, attach their ID
  let customerId = null
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET)
      if (decoded.type === 'customer') customerId = decoded.id
    } catch (_) { /* token invalid or expired — ignore */ }
  }

  const order = await Order.create({
    orderId,
    customerId,   // ← linked to customer account (null if guest)
    customerName, phone, email: (email || '').trim().toLowerCase(),
    items: validatedItems,
    deliveryType, address: address || '',
    paymentMethod,
    paymentStatus: 'pending',
    screenshotUrl: screenshotUrl || '',
    transactionId: transactionId || '',
    totalAmount, note: note || '',
  })

  // Deduct stock and log
  for (const item of validatedItems) {
    const updatedProduct = await Inventory.findByIdAndUpdate(item.product, {
      $inc: { quantity: -item.quantity },
      lastUpdated: new Date(),
    }, { new: true })

    if (updatedProduct) {
      // 1. Create Inventory Log
      await InventoryLog.create({
        product: updatedProduct._id,
        changeAmount: -item.quantity,
        reason: 'Order placed',
        note: `Order ID: ${orderId}`
      }).catch(() => {})

      // 2. Check for Low Stock (below 5)
      if (updatedProduct.quantity < 5) {
        try {
          const admin = await Admin.findOne({ role: 'admin' })
          if (admin) {
            await Notification.create({
              recipient: admin._id,
              recipientModel: 'Admin',
              message: `⚠️ Low Stock Alert: ${updatedProduct.productName} is running low (${updatedProduct.quantity} left).`,
              type: 'system',
            })
          }
        } catch (_) {}
      }
    }
  }

  // ── Notify admin of new order ──
  try {
    const admin = await Admin.findOne({ role: 'admin' })
    if (admin) {
      Notification.create({
        recipient: admin._id,
        recipientModel: 'Admin',
        message: `🛍️ New order by ${customerName} (${phone}) — ${orderId} — Rs. ${totalAmount.toLocaleString()}`,
        type: 'order',
      }).catch(() => {})
    }
  } catch {}

  // ── Save / update customer record ──
  if (phone) {
    Customer.findOneAndUpdate(
      { phone },
      { name: customerName, email: email || '', $inc: { totalOrders: 1 } },
      { upsert: true }
    ).catch(() => {})
  }

  res.status(201).json({ success: true, orderId: order.orderId, _id: order._id })
})

// ── Track Order by OrderId (Public) ─────────────────────────────
// GET /api/orders/track/:orderId
export const trackOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId, isDeleted: { $ne: true } })
    .select('-isDeleted -deletedAt -__v')
  if (!order) { res.status(404); throw new Error('Order not found. Check your Order ID.') }
  res.json({ success: true, data: order })
})

// ── Get All Orders (Admin + Finance) ────────────────────────────
// GET /api/orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const filter = { isDeleted: { $ne: true } }
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus

  const orders = await Order.find(filter).sort({ createdAt: -1 })
  res.json({ success: true, data: orders })
})

// ── Update Order Status (Admin + Finance) ───────────────────────
// PUT /api/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, paymentStatus, note } = req.body
  const update = { updatedAt: new Date() }
  if (status) update.status = status
  if (paymentStatus) update.paymentStatus = paymentStatus

  // Push history entry if a status change is made
  if (status) {
    update.$push = {
      statusHistory: {
        status,
        changedBy: 'admin',
        note: note || '',
        changedAt: new Date(),
      }
    }
  }

  const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true })
  if (!order) { res.status(404); throw new Error('Order not found') }

  // ── Upsert Revenue if marked as Paid ─────────────────────
  if (paymentStatus === 'paid') {
    await upsertDailyRevenueHelper(order.createdAt)
  }

  // ── Auto-notify Admin + Finance when order is DELIVERED ───────
  if (status === 'delivered') {
    try {
      const allAdmins = await Admin.find({}, '_id role') // both admin & finance roles
      const deliveryLabel = order.deliveryType === 'online_delivery' ? '🚚 Home Delivery' : '🏪 Salon Pickup'
      const notifMessage = `✅ Order ${order.orderId} has been DELIVERED to ${order.customerName} (${deliveryLabel}) — Rs. ${order.totalAmount?.toLocaleString()}`

      await Promise.all(
        allAdmins.map(admin =>
          Notification.create({
            recipient: admin._id,
            recipientModel: 'Admin',
            message: notifMessage,
            type: 'general',
          })
        )
      )
    } catch (err) {
      console.error('Notification error (non-blocking):', err.message)
    }
  }

  res.json({ success: true, data: order })
})

// ── Delete Order (Admin only) ────────────────────────────────────
// DELETE /api/orders/:id
export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  )
  if (!order) { res.status(404); throw new Error('Order not found') }
  res.json({ success: true, message: 'Order removed' })
})

// ── Finance Summary (Finance Panel) ─────────────────────────────
// GET /api/orders/finance-summary
export const getOrdersFinanceSummary = asyncHandler(async (req, res) => {
  const { from, to } = req.query
  const match = { isDeleted: { $ne: true } }
  if (from || to) {
    match.createdAt = {}
    if (from) match.createdAt.$gte = new Date(from)
    if (to) { const t = new Date(to); t.setHours(23,59,59,999); match.createdAt.$lte = t }
  }

  const orders = await Order.find(match)

  const totalOrders   = orders.length
  const totalRevenue  = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.totalAmount, 0)
  const pendingOrders = orders.filter(o => o.status === 'pending').length
  const delivered     = orders.filter(o => o.status === 'delivered').length
  const cancelled     = orders.filter(o => o.status === 'cancelled').length
  const codPending    = orders.filter(o => o.paymentMethod === 'cod' && o.paymentStatus === 'pending' && o.status !== 'cancelled').reduce((s, o) => s + o.totalAmount, 0)
  const paidOnline    = orders.filter(o => o.paymentMethod !== 'cod' && o.paymentStatus === 'paid').reduce((s, o) => s + o.totalAmount, 0)

  res.json({ success: true, data: { totalOrders, totalRevenue, pendingOrders, delivered, cancelled, codPending, paidOnline } })
})
