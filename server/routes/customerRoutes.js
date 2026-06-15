import express from 'express'
import {
  emailLogin, getMyOrders, getMyBookings, customerConfirmReceived,
  submitReview, getReviews, getAllCustomers,
  adminGetAllReviews, adminApproveReview, adminDeleteReview, adminDeleteCustomer
} from '../controllers/customerController.js'
import { customerAuth } from '../middleware/customerAuthMiddleware.js'
import { protect, adminOrFinance } from '../middleware/authMiddleware.js'

const router = express.Router()

// ── Public ────────────────────────────────────────────────────────────────────
router.post('/auth/email', emailLogin)          // Email-based login
router.get('/reviews', getReviews)              // Public reviews (approved only)

// ── Customer (requires login token) ──────────────────────────────────────────
router.get('/orders', customerAuth, getMyOrders)
router.get('/bookings', customerAuth, getMyBookings)
router.put('/orders/:orderId/received', customerAuth, customerConfirmReceived)
router.post('/reviews', customerAuth, submitReview)

// ── Admin / Finance: view all customers ──────────────────────────────────────
router.get('/admin/list', protect, adminOrFinance, getAllCustomers)
router.delete('/admin/list/:id', protect, adminOrFinance, adminDeleteCustomer)

// ── Admin: Manage Reviews (approve / reject / delete) ────────────────────────
router.get('/admin/reviews', protect, adminGetAllReviews)
router.put('/admin/reviews/:id/approve', protect, adminApproveReview)
router.delete('/admin/reviews/:id', protect, adminDeleteReview)

export default router
