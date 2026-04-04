import express from 'express'
import { getPayments, getPaymentByBooking, createPayment, updatePayment } from '../controllers/paymentController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', protect, adminOnly, getPayments)
router.get('/booking/:bookingId', protect, getPaymentByBooking)
router.post('/', protect, createPayment)
router.put('/:id', protect, adminOnly, updatePayment)

export default router
