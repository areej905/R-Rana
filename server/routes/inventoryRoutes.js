import express from 'express'
import {
  getInventory, getInventoryItemById, createInventoryItem, updateInventoryItem, deleteInventoryItem,
  getInventoryCategories, createInventoryCategory, deleteInventoryCategory,
  getInventoryLogs, addInventoryLog, getShopProducts,
} from '../controllers/inventoryController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public — customer shop (no auth needed)
router.get('/shop', getShopProducts)

// Specific named routes MUST come before /:id wildcard
router.get('/categories/all',     protect, getInventoryCategories)
router.post('/categories/create', protect, adminOnly, createInventoryCategory)
router.delete('/categories/:id',  protect, adminOnly, deleteInventoryCategory)

router.get('/logs/all',  protect, getInventoryLogs)
router.post('/logs/add', protect, addInventoryLog)

// Generic CRUD
router.get('/',     protect, getInventory)
router.get('/:id',  protect, getInventoryItemById)
router.post('/',    protect, adminOnly, createInventoryItem)
router.put('/:id',  protect, adminOnly, updateInventoryItem)
router.delete('/:id', protect, adminOnly, deleteInventoryItem)

export default router
