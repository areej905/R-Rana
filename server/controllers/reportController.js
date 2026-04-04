import asyncHandler from 'express-async-handler'
import RevenueSummary from '../models/RevenueSummary.js'
import ExpenseRecord from '../models/ExpenseRecord.js'
import Booking from '../models/Booking.js'
import CustomerFeedback from '../models/CustomerFeedback.js'
import { generateRevenueReport } from '../utils/pdfGenerator.js'

// @desc  Get revenue summaries
export const getRevenueSummaries = asyncHandler(async (req, res) => {
  const summaries = await RevenueSummary.find().sort({ date: -1 })
  res.json(summaries)
})

// @desc  Create/update a revenue summary entry
export const upsertRevenueSummary = asyncHandler(async (req, res) => {
  const { date, ...rest } = req.body
  const summary = await RevenueSummary.findOneAndUpdate(
    { date: new Date(date) },
    rest,
    { upsert: true, new: true }
  )
  res.json({ success: true, data: summary })
})

// @desc  Get expense records
export const getExpenses = asyncHandler(async (req, res) => {
  const expenses = await ExpenseRecord.find().sort({ date: -1 })
  res.json(expenses)
})

// @desc  Create expense record
export const createExpense = asyncHandler(async (req, res) => {
  const expense = await ExpenseRecord.create(req.body)
  res.status(201).json(expense)
})

// @desc  Delete expense record
export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await ExpenseRecord.findByIdAndDelete(req.params.id)
  if (!expense) { res.status(404); throw new Error('Expense not found') }
  res.json({ success: true, message: 'Expense deleted' })
})

// @desc  Get customer feedbacks
export const getFeedbacks = asyncHandler(async (req, res) => {
  const feedbacks = await CustomerFeedback.find().populate('booking', 'bookingId customerName').sort({ createdAt: -1 })
  res.json(feedbacks)
})

// @desc  Submit feedback
export const submitFeedback = asyncHandler(async (req, res) => {
  const feedback = await CustomerFeedback.create(req.body)
  res.status(201).json({ success: true, data: feedback })
})

// @desc  Dashboard overview stats
export const getDashboardStats = asyncHandler(async (req, res) => {
  const totalBookings = await Booking.countDocuments()
  const completedBookings = await Booking.countDocuments({ status: 'completed' })
  const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' })
  const pendingBookings = await Booking.countDocuments({ status: 'pending' })

  const revenueAgg = await Booking.aggregate([
    { $match: { paymentStatus: 'paid' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } },
  ])
  const totalRevenue = revenueAgg[0]?.total || 0

  const recentBookings = await Booking.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .lean()

  let lowStockItems = []
  try {
    const Inventory = (await import('../models/Inventory.js')).default
    const allItems = await Inventory.find().lean()
    lowStockItems = allItems.filter(
      i => i.quantity <= (i.lowStockThreshold || i.minStock || 5)
    )
  } catch (e) { /* inventory model optional */ }

  res.json({
    success: true,
    stats: { totalBookings, completedBookings, cancelledBookings, pendingBookings, totalRevenue },
    recentBookings,
    lowStockItems,
  })
})

// @desc  Download revenue report PDF
export const downloadRevenueReport = asyncHandler(async (req, res) => {
  const data = await RevenueSummary.find().sort({ date: 1 })
  generateRevenueReport(res, data)
})
