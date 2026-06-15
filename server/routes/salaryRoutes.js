import express from 'express'
import {
  getAllSalaryCycles,
  getSalaryRecipients,
  getMySalaryCycles,
  previewSalary,
  sendSalary,
  claimSalary,
  deleteSalaryCycle,
} from '../controllers/salaryController.js'
import { protect, adminOnly, adminOrFinance } from '../middleware/authMiddleware.js'

const router = express.Router()

// Admin + Finance routes
router.get('/',             protect, adminOrFinance, getAllSalaryCycles)
router.get('/recipients',   protect, adminOrFinance, getSalaryRecipients)
router.get('/preview',      protect, adminOrFinance, previewSalary)
router.post('/send',      protect, adminOrFinance, sendSalary)
router.delete('/:id',     protect, adminOrFinance, deleteSalaryCycle)

// Staff routes
router.get('/mine',       protect, getMySalaryCycles)
router.put('/:id/claim',  protect, claimSalary)

export default router
