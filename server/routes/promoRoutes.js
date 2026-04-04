import express from 'express'
import { getPromos, createPromo, validatePromo, applyPromo, updatePromo, deletePromo } from '../controllers/promoController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', protect, adminOnly, getPromos)
router.post('/', protect, adminOnly, createPromo)
router.post('/validate', validatePromo)
router.post('/apply/:id', applyPromo)
router.put('/:id', protect, adminOnly, updatePromo)
router.delete('/:id', protect, adminOnly, deletePromo)

export default router
