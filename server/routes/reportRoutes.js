import express from 'express'
import {
  getRevenueSummaries, upsertRevenueSummary, getRevenueSummaryOverall,
  getExpenses, createExpense, deleteExpense,
  getDashboardStats,
  downloadRevenueReport,
  getReceipts,
} from '../controllers/reportController.js'
import { protect, adminOnly, adminOrFinance } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/dashboard',          protect, adminOnly,      getDashboardStats)
router.get('/revenue',            protect, adminOrFinance, getRevenueSummaries)
router.get('/revenue/summary',    protect, adminOrFinance, getRevenueSummaryOverall)
router.get('/revenue/download',   protect, adminOnly,      downloadRevenueReport)
router.post('/revenue',           protect, adminOnly,      upsertRevenueSummary)

router.get('/expenses',           protect, adminOrFinance, getExpenses)
router.post('/expenses',          protect, adminOrFinance, createExpense)
router.delete('/expenses/:id',    protect, adminOrFinance, deleteExpense)

router.get('/receipts',           protect, adminOrFinance, getReceipts)

export default router

