import express from 'express'
import {
  getBookings, getBookingById, createBooking, updateBooking, deleteBooking, getBookingReceipt, markPaymentReceived, trackBooking
} from '../controllers/bookingController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/track/:bookingId', trackBooking)
router.get('/', protect, getBookings)
router.get('/:id', protect, getBookingById)
router.post('/', createBooking)
router.put('/:id', protect, updateBooking)
router.delete('/:id', protect, adminOnly, deleteBooking)
router.get('/:id/receipt', protect, getBookingReceipt)
router.put('/:id/payment-received', protect, markPaymentReceived)

export default router
