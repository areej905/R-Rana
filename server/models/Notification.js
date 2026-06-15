import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'recipientModel' },
    recipientModel: { type: String, required: true, enum: ['Admin', 'Staff'] },
    message: { type: String, required: true, trim: true },
    type: { type: String, enum: ['booking', 'order', 'payment', 'leave', 'inventory', 'salary', 'system', 'general'], default: 'general' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export default mongoose.model('Notification', notificationSchema, 'notifications')
