import mongoose from 'mongoose'
import asyncHandler from 'express-async-handler'
import Service from '../models/Service.js'
import ServiceCategory from '../models/ServiceCategory.js'

// ─── Service Categories ───────────────────────────────────────────────────────

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await ServiceCategory.find().sort({ createdAt: -1 })
  res.json({ success: true, data: categories })
})

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, status } = req.body
  if (!name) { res.status(400); throw new Error('Category name is required') }
  const exists = await ServiceCategory.findOne({ name: name.trim() })
  if (exists) { res.status(400); throw new Error('Category already exists') }
  const category = await ServiceCategory.create({ name: name.trim(), description, status: status || 'active' })
  res.status(201).json({ success: true, data: category })
})

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await ServiceCategory.findByIdAndUpdate(req.params.id, req.body, { new: true })
  if (!category) { res.status(404); throw new Error('Category not found') }
  res.json({ success: true, data: category })
})

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await ServiceCategory.findByIdAndDelete(req.params.id)
  if (!category) { res.status(404); throw new Error('Category not found') }
  res.json({ success: true, message: 'Category deleted' })
})

// ─── Services ────────────────────────────────────────────────────────────────

export const getServices = asyncHandler(async (req, res) => {
  const services = await Service.find()
    .populate('category', 'name')
    .sort({ createdAt: -1 })
  res.json({ success: true, data: services })
})

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate('category', 'name')
  if (!service) { res.status(404); throw new Error('Service not found') }
  res.json({ success: true, data: service })
})

export const createService = asyncHandler(async (req, res) => {
  const { name, category, description, duration, price, discount, status, imageUrl, subCategories } = req.body
  if (!name) { res.status(400); throw new Error('Service name is required') }
  if (!category) { res.status(400); throw new Error('Category is required') }
  if (!mongoose.Types.ObjectId.isValid(category)) {
    res.status(400); throw new Error('Invalid category ID')
  }
  if (!duration) { res.status(400); throw new Error('Duration is required') }
  if (!price) { res.status(400); throw new Error('Price is required') }
  const service = await Service.create({
    name,
    category: new mongoose.Types.ObjectId(category),
    description: description || '',
    duration: Number(duration),
    price: Number(price),
    discount: Number(discount || 0),
    status: status || 'active',
    imageUrl: imageUrl || '',
    subCategories: subCategories || []
  })
  const populated = await service.populate('category', 'name')
  res.status(201).json({ success: true, data: populated })
})

export const updateService = asyncHandler(async (req, res) => {
  const { name, category, description, duration, price, discount, status, imageUrl, subCategories } = req.body
  const updateData = {}
  if (name !== undefined) updateData.name = name
  if (category !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(category)) {
      res.status(400); throw new Error('Invalid category ID')
    }
    updateData.category = new mongoose.Types.ObjectId(category)
  }
  if (description !== undefined) updateData.description = description
  if (duration !== undefined) updateData.duration = Number(duration)
  if (price !== undefined) updateData.price = Number(price)
  if (discount !== undefined) updateData.discount = Number(discount)
  if (status !== undefined) updateData.status = status
  if (imageUrl !== undefined) updateData.imageUrl = imageUrl
  if (subCategories !== undefined) updateData.subCategories = subCategories
  const service = await Service.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('category', 'name')
  if (!service) { res.status(404); throw new Error('Service not found') }
  res.json({ success: true, data: service })
})

export const addSubCategory = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id)
  if (!service) { res.status(404); throw new Error('Service not found') }
  service.subCategories.push(req.body)
  await service.save()
  const populated = await service.populate('category', 'name')
  res.json({ success: true, data: populated })
})

export const removeSubCategory = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id)
  if (!service) { res.status(404); throw new Error('Service not found') }
  service.subCategories = service.subCategories.filter(
    s => s._id.toString() !== req.params.subId
  )
  await service.save()
  const populated = await service.populate('category', 'name')
  res.json({ success: true, data: populated })
})

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id)
  if (!service) { res.status(404); throw new Error('Service not found') }
  res.json({ success: true, message: 'Service deleted' })
})
