import express from 'express'
import {
  getBookings, getBookingById, createBooking, updateBooking, deleteBooking, getBookingReceipt,
} from '../controllers/bookingController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', protect, getBookings)
router.get('/:id', protect, getBookingById)
router.post('/', createBooking)
router.put('/:id', protect, updateBooking)
router.delete('/:id', protect, adminOnly, deleteBooking)
router.get('/:id/receipt', protect, getBookingReceipt)

export default router
