import express from 'express'
import { getDeals, getDealById, createDeal, updateDeal, deleteDeal } from '../controllers/dealController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getDeals)
router.get('/:id', getDealById)
router.post('/', protect, adminOnly, createDeal)
router.put('/:id', protect, adminOnly, updateDeal)
router.delete('/:id', protect, adminOnly, deleteDeal)

export default router
