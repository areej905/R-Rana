import express from 'express'
import {
  getInventory, getInventoryItemById, createInventoryItem, updateInventoryItem, deleteInventoryItem,
  getInventoryCategories, createInventoryCategory,
  getInventoryLogs, addInventoryLog,
} from '../controllers/inventoryController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', protect, getInventory)
router.get('/:id', protect, getInventoryItemById)
router.post('/', protect, adminOnly, createInventoryItem)
router.put('/:id', protect, adminOnly, updateInventoryItem)
router.delete('/:id', protect, adminOnly, deleteInventoryItem)

router.get('/categories/all', protect, getInventoryCategories)
router.post('/categories/create', protect, adminOnly, createInventoryCategory)

router.get('/logs/all', protect, getInventoryLogs)
router.post('/logs/add', protect, addInventoryLog)

export default router
