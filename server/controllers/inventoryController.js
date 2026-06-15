import asyncHandler from 'express-async-handler'
import Inventory from '../models/Inventory.js'
import InventoryCategory from '../models/InventoryCategory.js'
import InventoryLog from '../models/InventoryLog.js'
import Notification from '../models/Notification.js'
import Admin from '../models/Admin.js'

// ─── Helper: Broadcast Low Stock Notification ─────────────────────────────────
const checkLowStock = async (item) => {
  const threshold = item.lowStockThreshold || 5
  if (item.quantity <= threshold && !item.isDeleted) {
    const admins = await Admin.find({}).select('_id').lean()
    const notifications = admins.map(a => ({
      recipient: a._id,
      recipientModel: 'Admin',
      message: `⚠️ Low Stock Alert: ${item.productName} has dropped to ${item.quantity} ${item.unit || 'units'}!`,
      type: 'inventory'
    }))
    if (notifications.length > 0) {
      await Notification.insertMany(notifications)
    }
  }
}

// ─── Categories ───────────────────────────────────────────────────────────────

export const getInventoryCategories = asyncHandler(async (req, res) => {
  const categories = await InventoryCategory.find()
  res.json({ success: true, data: categories })
})

export const createInventoryCategory = asyncHandler(async (req, res) => {
  const category = await InventoryCategory.create(req.body)
  res.status(201).json({ success: true, data: category })
})

export const deleteInventoryCategory = asyncHandler(async (req, res) => {
  const category = await InventoryCategory.findByIdAndDelete(req.params.id)
  if (!category) { res.status(404); throw new Error('Category not found') }
  res.json({ success: true, message: 'Category deleted' })
})

// ─── Inventory Items ──────────────────────────────────────────────────────────

export const getInventory = asyncHandler(async (req, res) => {
  const items = await Inventory.find({ isDeleted: { $ne: true } }).populate('category', 'name')
  res.json({ success: true, data: items })
})

// Public — all products admin has enabled for shop (or default ON)
export const getShopProducts = asyncHandler(async (req, res) => {
  const items = await Inventory.find({ isDeleted: { $ne: true }, showInShop: true })
    .populate('category', 'name')
    .select('productName price imageUrl unit quantity category showInShop')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: items })
})

export const getInventoryItemById = asyncHandler(async (req, res) => {
  const item = await Inventory.findById(req.params.id).populate('category', 'name')
  if (!item) { res.status(404); throw new Error('Item not found') }
  res.json({ success: true, data: item })
})

export const createInventoryItem = asyncHandler(async (req, res) => {
  const item = await Inventory.create(req.body)
  res.status(201).json({ success: true, data: item })
})

export const updateInventoryItem = asyncHandler(async (req, res) => {
  const oldItem = await Inventory.findById(req.params.id)
  if (!oldItem) { res.status(404); throw new Error('Item not found') }

  const item = await Inventory.findByIdAndUpdate(
    req.params.id,
    { ...req.body, lastUpdated: new Date() },
    { new: true }
  )

  // If quantity was directly modified, log it
  if (req.body.quantity !== undefined && oldItem.quantity !== req.body.quantity) {
    const diff = req.body.quantity - oldItem.quantity
    await InventoryLog.create({
      product: item._id,
      changeType: diff > 0 ? 'add' : 'adjust',
      quantityChanged: Math.abs(diff),
      note: 'Admin manual update'
    })
  }

  // Check low stock
  if (req.body.quantity !== undefined && req.body.quantity < oldItem.quantity) {
    await checkLowStock(item)
  }

  res.json({ success: true, data: item })
})

export const deleteInventoryItem = asyncHandler(async (req, res) => {
  const item = await Inventory.findByIdAndUpdate(
    req.params.id,
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  )
  if (!item) { res.status(404); throw new Error('Item not found') }
  res.json({ success: true, message: 'Item removed' })
})

// ─── Logs ─────────────────────────────────────────────────────────────────────

export const getInventoryLogs = asyncHandler(async (req, res) => {
  const logs = await InventoryLog.find().populate('product', 'productName').sort({ changedAt: -1 })
  res.json({ success: true, data: logs })
})

export const addInventoryLog = asyncHandler(async (req, res) => {
  const log = await InventoryLog.create(req.body)

  // Update product quantity
  const multiplier = req.body.changeType === 'remove' ? -1 : 1
  const updatedItem = await Inventory.findByIdAndUpdate(req.body.product, {
    $inc: { quantity: multiplier * req.body.quantityChanged },
    lastUpdated: new Date(),
  }, { new: true })

  if (multiplier === -1 && updatedItem) {
    await checkLowStock(updatedItem)
  }

  res.status(201).json({ success: true, data: log })
})
