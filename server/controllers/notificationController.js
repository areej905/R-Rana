import asyncHandler from 'express-async-handler'
import Notification from '../models/Notification.js'

export const getNotifications = asyncHandler(async (req, res) => {
  const filter = req.query.recipient ? { recipient: req.query.recipient } : {}
  const notifications = await Notification.find(filter).sort({ createdAt: -1 })
  res.json({ success: true, data: notifications })
})

export const createNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.create(req.body)
  res.status(201).json({ success: true, data: notification })
})

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findByIdAndUpdate(
    req.params.id,
    { isRead: true },
    { new: true }
  )
  if (!notification) { res.status(404); throw new Error('Notification not found') }
  res.json({ success: true, data: notification })
})

export const markAllAsRead = asyncHandler(async (req, res) => {
  const { recipientId } = req.body
  const filter = { isRead: false }
  if (recipientId && recipientId !== 'null') filter.recipient = recipientId
  await Notification.updateMany(filter, { isRead: true })
  res.json({ success: true, message: 'All notifications marked as read' })
})

export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findByIdAndDelete(req.params.id)
  if (!notification) { res.status(404); throw new Error('Notification not found') }
  res.json({ success: true, message: 'Notification deleted' })
})

export const clearAllNotifications = asyncHandler(async (req, res) => {
  const { recipientId } = req.query
  const filter = {}
  if (recipientId && recipientId !== 'null') filter.recipient = recipientId
  await Notification.deleteMany(filter)
  res.json({ success: true, message: 'All notifications cleared' })
})
