import express from 'express'
import {
  getVouchers,
  getAdminVouchers,
  getVoucherById,
  createVoucher,
  updateVoucher,
  deleteVoucher,
  applyVoucher
} from '../controllers/voucherController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getVouchers)                          // public — active only
router.get('/admin', protect, adminOnly, getAdminVouchers) // admin — all
router.post('/apply', applyVoucher)                   // validate code
router.get('/:id', getVoucherById)
router.post('/', protect, adminOnly, createVoucher)
router.put('/:id', protect, adminOnly, updateVoucher)
router.delete('/:id', protect, adminOnly, deleteVoucher)

export default router
