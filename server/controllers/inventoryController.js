import asyncHandler from 'express-async-handler'
import Inventory from '../models/Inventory.js'
import InventoryCategory from '../models/InventoryCategory.js'
import InventoryLog from '../models/InventoryLog.js'

// ─── Categories ───────────────────────────────────────────────────────────────

export const getInventoryCategories = asyncHandler(async (req, res) => {
  const categories = await InventoryCategory.find()
  res.json({ success: true, data: categories })
})

export const createInventoryCategory = asyncHandler(async (req, res) => {
  const category = await InventoryCategory.create(req.body)
  res.status(201).json({ success: true, data: category })
})

// ─── Inventory Items ──────────────────────────────────────────────────────────

export const getInventory = asyncHandler(async (req, res) => {
  const items = await Inventory.find({ isDeleted: { $ne: true } }).populate('category', 'name')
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
  const item = await Inventory.findByIdAndUpdate(
    req.params.id,
    { ...req.body, lastUpdated: new Date() },
    { new: true }
  )
  if (!item) { res.status(404); throw new Error('Item not found') }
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
  await Inventory.findByIdAndUpdate(req.body.product, {
    $inc: { quantity: multiplier * req.body.quantityChanged },
    lastUpdated: new Date(),
  })

  res.status(201).json({ success: true, data: log })
})
