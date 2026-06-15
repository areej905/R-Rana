import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ['cash', 'card', 'online', 'easypaisa', 'jazzcash'], required: true },
    status: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
    transactionId: { type: String, trim: true },
    screenshotUrl:  { type: String },
    proofPublicId:  { type: String },    // Cloudinary public_id
    paidAt: { type: Date },
  },
  { timestamps: true }
)

export default mongoose.model('Payment', paymentSchema, 'payments')
