import express from 'express'
import { getPayments, getPaymentByBooking, createPayment, updatePayment, uploadProof } from '../controllers/paymentController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'
import upload from '../middleware/upload.js'

const router = express.Router()

// Public — no auth, called before booking is created
router.post('/upload-proof', upload.single('proof'), uploadProof)

// Protected routes
router.get('/',                    protect, adminOnly, getPayments)
router.get('/booking/:bookingId',  protect, getPaymentByBooking)
router.post('/',                   protect, createPayment)
router.put('/:id',                 protect, adminOnly, updatePayment)

export default router
