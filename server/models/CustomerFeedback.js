import mongoose from 'mongoose'

const customerFeedbackSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    customerName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
  },
  { timestamps: true }
)

export default mongoose.model('CustomerFeedback', customerFeedbackSchema, 'customer_feedback')
