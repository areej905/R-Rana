import express from 'express'
import { adminLogin, staffLogin, registerAdmin, getProfile, changePassword, changeStaffPassword, updateProfile, getContactInfo, getFinanceUsers, createFinanceUser, updateFinanceUser, deleteFinanceUser } from '../controllers/authController.js'
import { protect, adminOrFinance, staffOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/admin/login', adminLogin)
router.post('/admin/register', registerAdmin)
router.post('/staff/login', staffLogin)
router.get('/profile', protect, getProfile)
router.put('/profile', protect, adminOrFinance, updateProfile)

// Public contact info for footer
router.get('/contact-info', getContactInfo)

// ── Password change routes ─────────────────────────────────────────────────
router.post('/change-password',       protect, adminOrFinance, changePassword)
router.post('/staff/change-password', protect, changeStaffPassword)

// ── Finance Management ───────────────────────────────────────────────────────
router.get('/finance',        protect, adminOrFinance, getFinanceUsers)
router.post('/finance',       protect, adminOrFinance, createFinanceUser)
router.put('/finance/:id',    protect, adminOrFinance, updateFinanceUser)
router.delete('/finance/:id', protect, adminOrFinance, deleteFinanceUser)

export default router

