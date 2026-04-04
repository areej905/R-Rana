import asyncHandler from 'express-async-handler'
import Deal from '../models/Deal.js'

export const getDeals = asyncHandler(async (req, res) => {
  const deals = await Deal.find()
    .populate('services', 'name price')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: deals })
})

export const getDealById = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id).populate('services', 'name price')
  if (!deal) { res.status(404); throw new Error('Deal not found') }
  res.json({ success: true, data: deal })
})

export const createDeal = asyncHandler(async (req, res) => {
  const { title, description, serviceCategory, services, discountType,
          discountValue, originalPrice, dealPrice,
          startDate, endDate, imageUrl, status } = req.body
  if (!title)         { res.status(400); throw new Error('Deal title is required') }
  if (!originalPrice) { res.status(400); throw new Error('Original price is required') }
  if (!dealPrice)     { res.status(400); throw new Error('Deal price is required') }
  if (!startDate)     { res.status(400); throw new Error('Start date is required') }
  if (!endDate)       { res.status(400); throw new Error('End date is required') }
  const deal = await Deal.create({
    title,
    description:     description || '',
    serviceCategory: serviceCategory || '',
    services:        services || [],
    discountType:    discountType || 'percentage',
    discountValue:   Number(discountValue || 0),
    originalPrice:   Number(originalPrice),
    dealPrice:       Number(dealPrice),
    startDate:       new Date(startDate),
    endDate:         new Date(endDate),
    imageUrl:        imageUrl || '',
    status:          status || 'active'
  })
  const populated = await deal.populate('services', 'name price')
  res.status(201).json({ success: true, data: populated })
})

export const updateDeal = asyncHandler(async (req, res) => {
  const { title, description, serviceCategory, services, discountType,
          discountValue, originalPrice, dealPrice,
          startDate, endDate, imageUrl, status } = req.body
  const updateData = {}
  if (title !== undefined)           updateData.title = title
  if (description !== undefined)     updateData.description = description
  if (serviceCategory !== undefined) updateData.serviceCategory = serviceCategory
  if (services !== undefined)        updateData.services = services
  if (discountType !== undefined)    updateData.discountType = discountType
  if (discountValue !== undefined)   updateData.discountValue = Number(discountValue)
  if (originalPrice !== undefined)   updateData.originalPrice = Number(originalPrice)
  if (dealPrice !== undefined)       updateData.dealPrice = Number(dealPrice)
  if (startDate !== undefined)       updateData.startDate = new Date(startDate)
  if (endDate !== undefined)         updateData.endDate = new Date(endDate)
  if (imageUrl !== undefined)        updateData.imageUrl = imageUrl
  if (status !== undefined)          updateData.status = status
  const deal = await Deal.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('services', 'name price')
  if (!deal) { res.status(404); throw new Error('Deal not found') }
  res.json({ success: true, data: deal })
})

export const deleteDeal = asyncHandler(async (req, res) => {
  const deal = await Deal.findByIdAndDelete(req.params.id)
  if (!deal) { res.status(404); throw new Error('Deal not found') }
  res.json({ success: true, message: 'Deal deleted' })
})
