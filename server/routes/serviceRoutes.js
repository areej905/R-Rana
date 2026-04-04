import express from 'express'
import {
  getServices, getServiceById, createService, updateService, deleteService,
  getCategories, createCategory, updateCategory, deleteCategory,
  addSubCategory, removeSubCategory,
} from '../controllers/serviceController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// ── Categories (MUST be before /:id routes) ───────────────────────────────────
router.get('/categories/all', getCategories)
router.post('/categories/create', protect, adminOnly, createCategory)
router.put('/categories/:id', protect, adminOnly, updateCategory)
router.delete('/categories/:id', protect, adminOnly, deleteCategory)

// ── Services ──────────────────────────────────────────────────────────────────
router.get('/', getServices)
router.post('/', protect, adminOnly, createService)
router.get('/:id', getServiceById)
router.put('/:id', protect, adminOnly, updateService)
router.delete('/:id', protect, adminOnly, deleteService)

// ── SubCategories ─────────────────────────────────────────────────────────────
router.post('/:id/subcategories', protect, adminOnly, addSubCategory)
router.delete('/:id/subcategories/:subId', protect, adminOnly, removeSubCategory)

export default router

