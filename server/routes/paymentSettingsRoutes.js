import express from 'express'
import { getPaymentSettings, updatePaymentSettings } from '../controllers/paymentSettingsController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/',    getPaymentSettings)                       // Public — customer reads numbers
router.put('/',    protect, adminOnly, updatePaymentSettings) // Admin only

export default router
