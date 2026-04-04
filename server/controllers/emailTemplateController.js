import asyncHandler from 'express-async-handler'
import EmailTemplate from '../models/EmailTemplate.js'

// @desc    Get all email templates
// @route   GET /api/email-templates
// @access  Admin
export const getEmailTemplates = asyncHandler(async (req, res) => {
  const templates = await EmailTemplate.find().sort({ createdAt: -1 })
  res.json({ success: true, data: templates })
})

// @desc    Get single email template by ID
// @route   GET /api/email-templates/:id
// @access  Admin
export const getEmailTemplateById = asyncHandler(async (req, res) => {
  const template = await EmailTemplate.findById(req.params.id)
  if (!template) {
    res.status(404)
    throw new Error('Email template not found')
  }
  res.json({ success: true, data: template })
})

// @desc    Create email template
// @route   POST /api/email-templates
// @access  Admin
export const createEmailTemplate = asyncHandler(async (req, res) => {
  const { name, subject, body, type, isActive } = req.body
  const template = await EmailTemplate.create({ name, subject, body, type, isActive })
  res.status(201).json({ success: true, data: template })
})

// @desc    Update email template
// @route   PUT /api/email-templates/:id
// @access  Admin
export const updateEmailTemplate = asyncHandler(async (req, res) => {
  const template = await EmailTemplate.findById(req.params.id)
  if (!template) {
    res.status(404)
    throw new Error('Email template not found')
  }
  const { name, subject, body, type, isActive } = req.body
  template.name = name ?? template.name
  template.subject = subject ?? template.subject
  template.body = body ?? template.body
  template.type = type ?? template.type
  template.isActive = isActive ?? template.isActive
  const updated = await template.save()
  res.json({ success: true, data: updated })
})

// @desc    Delete email template
// @route   DELETE /api/email-templates/:id
// @access  Admin
export const deleteEmailTemplate = asyncHandler(async (req, res) => {
  const template = await EmailTemplate.findById(req.params.id)
  if (!template) {
    res.status(404)
    throw new Error('Email template not found')
  }
  await template.deleteOne()
  res.json({ success: true, message: 'Email template deleted' })
})
