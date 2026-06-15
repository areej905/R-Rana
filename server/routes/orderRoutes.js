import express from 'express'
import {
  placeOrder, trackOrder, getAllOrders,
  updateOrderStatus, deleteOrder, getOrdersFinanceSummary,
} from '../controllers/orderController.js'
import { protect, adminOnly, adminOrFinance } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public routes (no auth)
router.post('/', placeOrder)                          // customer places order
router.get('/track/:orderId', trackOrder)             // customer tracks by Order ID (polled every 30s)

// Finance summary (finance + admin)
router.get('/finance-summary', protect, adminOrFinance, getOrdersFinanceSummary)

// Admin + Finance routes
router.get('/', protect, adminOrFinance, getAllOrders)
router.put('/:id/status', protect, adminOrFinance, updateOrderStatus)

// Admin only
router.delete('/:id', protect, adminOnly, deleteOrder)

export default router
