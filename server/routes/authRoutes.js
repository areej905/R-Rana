import express from 'express'
import { adminLogin, staffLogin, registerAdmin, getProfile } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/admin/login', adminLogin)
router.post('/admin/register', registerAdmin)
router.post('/staff/login', staffLogin)
router.get('/profile', protect, getProfile)

export default router
