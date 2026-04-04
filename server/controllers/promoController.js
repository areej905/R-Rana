import asyncHandler from 'express-async-handler'
import PromoCode from '../models/PromoCode.js'

export const getPromos = asyncHandler(async (req, res) => {
  const promos = await PromoCode.find()
  res.json({ success: true, data: promos })
})

export const createPromo = asyncHandler(async (req, res) => {
  const promo = await PromoCode.create(req.body)
  res.status(201).json({ success: true, data: promo })
})

export const validatePromo = asyncHandler(async (req, res) => {
  const { code } = req.body
  const promo = await PromoCode.findOne({ code: code.toUpperCase(), status: 'active' })
  if (!promo) { res.status(404); throw new Error('Invalid or expired promo code') }
  if (promo.expiryDate && new Date() > promo.expiryDate) {
    await PromoCode.findByIdAndUpdate(promo._id, { status: 'expired' })
    res.status(400); throw new Error('Promo code has expired')
  }
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit) {
    res.status(400); throw new Error('Promo code usage limit reached')
  }
  res.json({ success: true, data: promo })
})

export const applyPromo = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findByIdAndUpdate(
    req.params.id,
    { $inc: { usedCount: 1 } },
    { new: true }
  )
  if (!promo) { res.status(404); throw new Error('Promo code not found') }
  res.json({ success: true, data: promo })
})

export const updatePromo = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findByIdAndUpdate(req.params.id, req.body, { new: true })
  if (!promo) { res.status(404); throw new Error('Promo code not found') }
  res.json({ success: true, data: promo })
})

export const deletePromo = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findByIdAndDelete(req.params.id)
  if (!promo) { res.status(404); throw new Error('Promo code not found') }
  res.json({ success: true, message: 'Promo code deleted' })
})
