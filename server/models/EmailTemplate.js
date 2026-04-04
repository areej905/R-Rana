import mongoose from 'mongoose'

const emailTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    subject: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    type: {
      type: String,
      enum: ['booking_confirmation', 'booking_reminder', 'payment_confirmation', 'general'],
      default: 'general',
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

export default mongoose.model('EmailTemplate', emailTemplateSchema, 'email_templates')
