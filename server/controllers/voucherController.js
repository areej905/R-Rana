import asyncHandler from 'express-async-handler'
import Voucher from '../models/Voucher.js'

// Helper to check if voucher is expired
const isExpired = (v) => new Date(v.validTo) < new Date()

// GET /api/vouchers — public: only active & enabled & not expired
export const getVouchers = asyncHandler(async (req, res) => {
  const now = new Date()
  const vouchers = await Voucher.find({
    isEnabled: true,
    validFrom: { $lte: now },
    validTo: { $gte: now }
  }).sort({ createdAt: -1 })
  res.json({ success: true, data: vouchers })
})

// GET /api/vouchers/admin — admin: all vouchers
export const getAdminVouchers = asyncHandler(async (req, res) => {
  const vouchers = await Voucher.find().sort({ createdAt: -1 })
  res.json({ success: true, data: vouchers })
})

// GET /api/vouchers/:id
export const getVoucherById = asyncHandler(async (req, res) => {
  const voucher = await Voucher.findById(req.params.id)
  if (!voucher) { res.status(404); throw new Error('Voucher not found') }
  res.json({ success: true, data: voucher })
})

// POST /api/vouchers — create
export const createVoucher = asyncHandler(async (req, res) => {
  const {
    title, code, eventType, eventLabel, tagline,
    discountType, discountValue, minOrderAmount,
    maxUses, validFrom, validTo, imageUrl, bgColor,
    accentColor, isEnabled, status
  } = req.body

  if (!title) { res.status(400); throw new Error('Voucher title is required') }
  if (!code) { res.status(400); throw new Error('Voucher code is required') }
  if (!validFrom) { res.status(400); throw new Error('Valid from date is required') }
  if (!validTo) { res.status(400); throw new Error('Valid to date is required') }

  const existing = await Voucher.findOne({ code: code.toUpperCase().trim() })
  if (existing) { res.status(400); throw new Error('Voucher code already exists') }

  const voucher = await Voucher.create({
    title,
    code: code.toUpperCase().trim(),
    eventType: eventType || 'custom',
    eventLabel: eventLabel || '',
    tagline: tagline || '',
    discountType: discountType || 'percentage',
    discountValue: Number(discountValue || 0),
    minOrderAmount: Number(minOrderAmount || 0),
    maxUses: Number(maxUses || 0),
    usedCount: 0,
    validFrom: new Date(validFrom),
    validTo: new Date(validTo),
    imageUrl: imageUrl || '',
    bgColor: bgColor || '#1C1528',
    accentColor: accentColor || '#E8A0B4',
    isEnabled: isEnabled !== false,
    status: status || 'active'
  })

  res.status(201).json({ success: true, data: voucher })
})

// PUT /api/vouchers/:id — update (also handles enable/disable)
export const updateVoucher = asyncHandler(async (req, res) => {
  const {
    title, code, eventType, eventLabel, tagline,
    discountType, discountValue, minOrderAmount,
    maxUses, validFrom, validTo, imageUrl, bgColor,
    accentColor, isEnabled, status
  } = req.body

  const updateData = {}
  if (title !== undefined) updateData.title = title
  if (code !== undefined) {
    const existing = await Voucher.findOne({ code: code.toUpperCase().trim(), _id: { $ne: req.params.id } })
    if (existing) { res.status(400); throw new Error('Voucher code already in use') }
    updateData.code = code.toUpperCase().trim()
  }
  if (eventType !== undefined) updateData.eventType = eventType
  if (eventLabel !== undefined) updateData.eventLabel = eventLabel
  if (tagline !== undefined) updateData.tagline = tagline
  if (discountType !== undefined) updateData.discountType = discountType
  if (discountValue !== undefined) updateData.discountValue = Number(discountValue)
  if (minOrderAmount !== undefined) updateData.minOrderAmount = Number(minOrderAmount)
  if (maxUses !== undefined) updateData.maxUses = Number(maxUses)
  if (validFrom !== undefined) updateData.validFrom = new Date(validFrom)
  if (validTo !== undefined) updateData.validTo = new Date(validTo)
  if (imageUrl !== undefined) updateData.imageUrl = imageUrl
  if (bgColor !== undefined) updateData.bgColor = bgColor
  if (accentColor !== undefined) updateData.accentColor = accentColor
  if (isEnabled !== undefined) updateData.isEnabled = isEnabled
  if (status !== undefined) updateData.status = status

  const voucher = await Voucher.findByIdAndUpdate(req.params.id, updateData, { new: true })
  if (!voucher) { res.status(404); throw new Error('Voucher not found') }
  res.json({ success: true, data: voucher })
})

export const deleteVoucher = asyncHandler(async (req, res) => {
  const voucher = await Voucher.findByIdAndDelete(req.params.id)
  if (!voucher) { res.status(404); throw new Error('Voucher not found') }
  res.json({ success: true, message: 'Voucher deleted' })
})

// POST /api/vouchers/apply — validate voucher code
export const applyVoucher = asyncHandler(async (req, res) => {
  const { code, orderAmount } = req.body
  if (!code) { res.status(400); throw new Error('Voucher code is required') }

  const voucher = await Voucher.findOne({ code: code.toUpperCase().trim() })
  if (!voucher) { res.status(404); throw new Error('Invalid voucher code') }
  if (!voucher.isEnabled) { res.status(400); throw new Error('This voucher is currently disabled') }
  if (isExpired(voucher)) { res.status(400); throw new Error('This voucher has expired') }
  if (new Date(voucher.validFrom) > new Date()) { res.status(400); throw new Error('This voucher is not valid yet') }
  if (voucher.maxUses > 0 && voucher.usedCount >= voucher.maxUses) {
    res.status(400); throw new Error('This voucher has reached its usage limit')
  }
  if (voucher.minOrderAmount > 0 && Number(orderAmount || 0) < voucher.minOrderAmount) {
    res.status(400); throw new Error(`Minimum order amount for this voucher is Rs. ${voucher.minOrderAmount}`)
  }

  // Calculate discount
  let discountAmount = 0
  if (voucher.discountType === 'percentage') {
    discountAmount = Math.round((Number(orderAmount || 0) * voucher.discountValue) / 100)
  } else {
    discountAmount = voucher.discountValue
  }

  res.json({
    success: true,
    data: {
      voucherId: voucher._id,
      code: voucher.code,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      discountAmount,
      eventLabel: voucher.eventLabel,
      tagline: voucher.tagline
    }
  })
})
