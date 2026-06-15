import asyncHandler from 'express-async-handler'
import ExpenseRecord from '../models/ExpenseRecord.js'
import Booking from '../models/Booking.js'
import Order from '../models/Order.js'
import Receipt from '../models/Receipt.js'
import { generateRevenueReport } from '../utils/pdfGenerator.js'

// ─────────────────────────────────────────────────────────────
//  Helper: re-calculate & upsert a day's revenue (called by orderController)
// ─────────────────────────────────────────────────────────────
export const upsertDailyRevenueHelper = async (date) => {
  // Revenue is computed live from bookings — no separate collection needed.
  // This function is intentionally a no-op; it exists so orderController can
  // import it without crashing.  Extend here if you later add a cache table.
  return true
}

// ─────────────────────────────────────────────────────────────
//  GET /api/reports/revenue  → daily revenue from real bookings
// ─────────────────────────────────────────────────────────────
export const getRevenueSummaries = asyncHandler(async (req, res) => {
  const { from, to } = req.query
  const match = { isDeleted: { $ne: true } }
  if (from || to) {
    match.bookingDate = {}
    if (from) match.bookingDate.$gte = new Date(from)
    if (to)   match.bookingDate.$lte = new Date(new Date(to).setHours(23, 59, 59))
  }

  const daily = await Booking.aggregate([
    { $match: match },
    {
      $group: {
        _id:           { $dateToString: { format: '%Y-%m-%d', date: '$bookingDate' } },
        totalRevenue:  { $sum: '$totalAmount' },
        totalBookings: { $sum: 1 },
        completed:     { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        confirmed:     { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
        cancelled:     { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        pending:       { $sum: { $cond: [{ $eq: ['$status', 'pending'] },   1, 0] } },
        cashRev:       { $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] },      '$totalAmount', 0] } },
        jazzcashRev:   { $sum: { $cond: [{ $eq: ['$paymentMethod', 'JazzCash'] },  '$totalAmount', 0] } },
        easypaisaRev:  { $sum: { $cond: [{ $eq: ['$paymentMethod', 'EasyPaisa'] }, '$totalAmount', 0] } },
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0, date: '$_id',
        totalRevenue: 1, totalBookings: 1,
        completed: 1, confirmed: 1, cancelled: 1, pending: 1,
        cashRev: 1, jazzcashRev: 1, easypaisaRev: 1,
      }
    }
  ])

  res.json({ success: true, data: daily })
})

// ─────────────────────────────────────────────────────────────
//  GET /api/reports/revenue/summary  → overall totals for cards
// ─────────────────────────────────────────────────────────────
export const getRevenueSummaryOverall = asyncHandler(async (req, res) => {
  const { from, to } = req.query
  const matchBooking = { isDeleted: { $ne: true } }
  const matchOrder   = { isDeleted: { $ne: true }, status: { $ne: 'cancelled' } }
  const matchExp     = {}
  const matchSalary  = { status: { $in: ['sent', 'claimed'] } }

  if (from || to) {
    matchBooking.bookingDate = {}
    matchOrder.createdAt     = {}
    matchExp.date            = {}
    matchSalary.sentAt       = {}
    const fromDate = from ? new Date(from) : null
    const toDate   = to   ? new Date(new Date(to).setHours(23,59,59)) : null
    if (fromDate) {
      matchBooking.bookingDate.$gte = fromDate
      matchOrder.createdAt.$gte    = fromDate
      matchExp.date.$gte           = fromDate
      matchSalary.sentAt.$gte      = fromDate
    }
    if (toDate) {
      matchBooking.bookingDate.$lte = toDate
      matchOrder.createdAt.$lte    = toDate
      matchExp.date.$lte           = toDate
      matchSalary.sentAt.$lte      = toDate
    }
  }

  let SalaryCycle
  try { SalaryCycle = (await import('../models/SalaryCycle.js')).default } catch (_) {}

  const [[agg], orderAgg, bookingsList, ordersList, expensesList, salariesList] = await Promise.all([
    Booking.aggregate([
      { $match: matchBooking },
      {
        $group: {
          _id: null,
          totalRevenue:  { $sum: '$totalAmount' },
          totalBookings: { $sum: 1 },
          completed:     { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          confirmed:     { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
          cancelled:     { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          pending:       { $sum: { $cond: [{ $eq: ['$status', 'pending'] },   1, 0] } },
          cashRev:       { $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] },      '$totalAmount', 0] } },
          jazzcashRev:   { $sum: { $cond: [{ $eq: ['$paymentMethod', 'JazzCash'] },  '$totalAmount', 0] } },
          easypaisaRev:  { $sum: { $cond: [{ $eq: ['$paymentMethod', 'EasyPaisa'] }, '$totalAmount', 0] } },
        }
      }
    ]),
    Order.aggregate([
      { $match: matchOrder },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ]),
    Booking.find(matchBooking, { bookingId: 1, customerName: 1, bookingDate: 1, paymentStatus: 1, totalAmount: 1 }).sort({ bookingDate: -1 }).limit(100).lean(),
    Order.find(matchOrder, { orderId: 1, customerName: 1, createdAt: 1, status: 1, totalAmount: 1 }).sort({ createdAt: -1 }).limit(100).lean(),
    ExpenseRecord.find(matchExp).sort({ date: -1 }).limit(100).lean(),
    SalaryCycle ? SalaryCycle.find(matchSalary).populate('staff', 'name').sort({ sentAt: -1 }).limit(100).lean() : Promise.resolve([]),
  ])

  const orderRevenue    = orderAgg[0]?.total || 0
  const orderCount      = orderAgg[0]?.count || 0
  const totalExpenses   = expensesList.reduce((s, e) => s + (e.amount || 0), 0)
  const totalSalariesPaid = salariesList.reduce((s, e) => s + (e.finalAmount || 0), 0)

  // Salary list with staff name
  const salaryListMapped = salariesList.map(s => ({
    ...s,
    staffName: s.staff?.name || 'Unknown'
  }))

  res.json({
    success: true,
    data: {
      ...(agg || {}),
      totalOrderRevenue: orderRevenue,
      totalOrders:       orderCount,
      totalExpenses,
      totalSalariesPaid,
      bookingsList,
      ordersList,
      expensesList,
      salariesList: salaryListMapped,
    }
  })
})


// ─────────────────────────────────────────────────────────────
//  GET /api/reports/revenue/download  → PDF blob
// ─────────────────────────────────────────────────────────────
export const downloadRevenueReport = asyncHandler(async (req, res) => {
  const { from, to } = req.query
  const match = { isDeleted: { $ne: true } }
  if (from || to) {
    match.bookingDate = {}
    if (from) match.bookingDate.$gte = new Date(from)
    if (to)   match.bookingDate.$lte = new Date(new Date(to).setHours(23, 59, 59))
  }

  const daily = await Booking.aggregate([
    { $match: match },
    {
      $group: {
        _id:           { $dateToString: { format: '%Y-%m-%d', date: '$bookingDate' } },
        totalRevenue:  { $sum: '$totalAmount' },
        totalBookings: { $sum: 1 },
        completed:     { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        confirmed:     { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
        cancelled:     { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        cashRev:       { $sum: { $cond: [{ $eq: ['$paymentMethod', 'Cash'] },      '$totalAmount', 0] } },
        jazzcashRev:   { $sum: { $cond: [{ $eq: ['$paymentMethod', 'JazzCash'] },  '$totalAmount', 0] } },
        easypaisaRev:  { $sum: { $cond: [{ $eq: ['$paymentMethod', 'EasyPaisa'] }, '$totalAmount', 0] } },
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0, date: '$_id',
        totalRevenue: 1, totalBookings: 1, completed: 1, confirmed: 1, cancelled: 1,
        cashRev: 1, jazzcashRev: 1, easypaisaRev: 1,
      }
    }
  ])

  const expenses = await ExpenseRecord.find().sort({ date: 1 }).lean()
  await generateRevenueReport(res, daily, expenses, { from, to })
})

// ─────────────────────────────────────────────────────────────
//  Expenses CRUD
// ─────────────────────────────────────────────────────────────
export const getExpenses = asyncHandler(async (req, res) => {
  const expenses = await ExpenseRecord.find().sort({ date: -1 })
  res.json(expenses)
})

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await ExpenseRecord.create(req.body)
  res.status(201).json(expense)
})

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await ExpenseRecord.findByIdAndDelete(req.params.id)
  if (!expense) { res.status(404); throw new Error('Expense not found') }
  res.json({ success: true, message: 'Expense deleted' })
})


// ─────────────────────────────────────────────────────────────
//  Dashboard Stats
// ─────────────────────────────────────────────────────────────
export const getDashboardStats = asyncHandler(async (req, res) => {
  const base = { isDeleted: { $ne: true } }
  const orderBase = { isDeleted: { $ne: true }, status: { $ne: 'cancelled' } }

  // Last 7 days window
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  sevenDaysAgo.setHours(0, 0, 0, 0)

  // Run ALL queries in parallel — much faster
  const [
    totalBookings,
    completedBookings,
    cancelledBookings,
    pendingBookings,
    confirmedBookings,
    revResult,
    recentBookings,
    productOrderAgg,
    weeklyBookingsAgg,
    weeklyOrdersAgg,
  ] = await Promise.all([
    Booking.countDocuments(base),
    Booking.countDocuments({ ...base, status: 'completed' }),
    Booking.countDocuments({ ...base, status: 'cancelled' }),
    Booking.countDocuments({ ...base, status: 'pending' }),
    Booking.countDocuments({ ...base, status: 'confirmed' }),
    Booking.aggregate([
      { $match: base },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]),
    Booking.find(base, {
      bookingId: 1, customerName: 1, bookingDate: 1,
      totalAmount: 1, paymentStatus: 1, status: 1, createdAt: 1
    }).sort({ createdAt: -1 }).limit(5).lean(),
    // Total product order revenue
    Order.aggregate([
      { $match: orderBase },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]),
    // Weekly booking revenue (last 7 days)
    Booking.aggregate([
      { $match: { ...base, bookingDate: { $gte: sevenDaysAgo } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$bookingDate' } },
        rev: { $sum: '$totalAmount' }
      }},
      { $sort: { _id: 1 } }
    ]),
    // Weekly order revenue (last 7 days)
    Order.aggregate([
      { $match: { ...orderBase, createdAt: { $gte: sevenDaysAgo } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        rev: { $sum: '$totalAmount' }
      }},
      { $sort: { _id: 1 } }
    ]),
  ])

  const totalRevenue        = revResult[0]?.total || 0
  const productOrderRevenue = productOrderAgg[0]?.total || 0
  const combinedRevenue     = totalRevenue + productOrderRevenue

  // Build weekly chart data for last 7 days
  const days = []
  const dayLabels = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0]
    days.push(key)
    dayLabels.push(d.toLocaleDateString('en-PK', { weekday: 'short' }))
  }
  const bMap = Object.fromEntries(weeklyBookingsAgg.map(r => [r._id, r.rev]))
  const oMap = Object.fromEntries(weeklyOrdersAgg.map(r => [r._id, r.rev]))
  const weeklyData = {
    labels:    dayLabels,
    data:      days.map(d => bMap[d] || 0),
    orderData: days.map(d => oMap[d] || 0),
  }

  // Low stock — non-blocking, don't slow dashboard for this
  let lowStockItems = []
  try {
    const Inventory = (await import('../models/Inventory.js')).default
    lowStockItems = await Inventory.find(
      { $expr: { $lte: ['$quantity', { $ifNull: ['$lowStockThreshold', 5] }] } },
      { productName: 1, quantity: 1, unit: 1 }
    ).limit(10).lean()
  } catch (e) {}

  res.json({
    success: true,
    stats: {
      totalBookings, completedBookings, cancelledBookings, pendingBookings, confirmedBookings,
      totalRevenue, productOrderRevenue, combinedRevenue
    },
    recentBookings,
    lowStockItems,
    weeklyData,
  })
})


// ─────────────────────────────────────────────────────────────
//  GET /api/reports/receipts  → Paid bookings + Delivered orders as receipts
// ─────────────────────────────────────────────────────────────
export const getReceipts = asyncHandler(async (req, res) => {
  const [paidBookings, deliveredOrders] = await Promise.all([
    Booking.find({ isDeleted: { $ne: true }, paymentStatus: 'paid' })
      .populate('selectedServices', 'name price')
      .sort({ updatedAt: -1 })
      .lean(),
    Order.find({ isDeleted: { $ne: true }, status: 'delivered' })
      .sort({ updatedAt: -1 })
      .lean(),
  ])

  const bookingReceipts = paidBookings.map(b => ({
    id:            b.bookingId,
    receiptId:     b.bookingId,
    type:          'booking',
    customerName:  b.customerName,
    phone:         b.phone,
    email:         b.email,
    totalAmount:   b.totalAmount || 0,
    paymentMethod: b.paymentMethod || 'Cash',
    date:          b.bookingDate || b.createdAt,
    updatedAt:     b.updatedAt,
    items: (b.selectedServices || []).map(s => ({
      name:     s.name,
      price:    s.price,
      quantity: 1,
    })),
  }))

  const orderReceipts = deliveredOrders.map(o => ({
    id:            o.orderId,
    receiptId:     o.orderId,
    type:          'order',
    customerName:  o.customerName,
    phone:         o.phone,
    email:         o.email,
    totalAmount:   o.totalAmount || 0,
    paymentMethod: o.paymentMethod === 'cod' ? 'Cash on Delivery' : o.paymentMethod,
    date:          o.createdAt,
    updatedAt:     o.updatedAt,
    items: (o.items || []).map(i => ({
      name:     i.productName,
      price:    i.subtotal || i.price,
      quantity: i.quantity,
    })),
  }))

  const all = [...bookingReceipts, ...orderReceipts].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  )

  res.json({ success: true, data: all })
})


export const upsertRevenueSummary = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Revenue is computed live from bookings' })
})

