import express from 'express'
import {
  getRevenueSummaries, upsertRevenueSummary,
  getExpenses, createExpense, deleteExpense,
  getFeedbacks, submitFeedback,
  getDashboardStats,
  downloadRevenueReport,
} from '../controllers/reportController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/dashboard', protect, adminOnly, getDashboardStats)
router.get('/revenue', protect, adminOnly, getRevenueSummaries)
router.post('/revenue', protect, adminOnly, upsertRevenueSummary)
router.get('/revenue/download', protect, adminOnly, downloadRevenueReport)

router.get('/expenses', protect, adminOnly, getExpenses)
router.post('/expenses', protect, adminOnly, createExpense)
router.delete('/expenses/:id', protect, adminOnly, deleteExpense)

router.get('/feedback', protect, adminOnly, getFeedbacks)
router.post('/feedback', submitFeedback)

export default router
