import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    customer:     { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName: { type: String, required: true },
    customerPic:  { type: String, default: '' },

    targetType:   { type: String, enum: ['service', 'product', 'deal', 'staff'], required: true },
    targetId:     { type: String, required: true },   // ObjectId as string
    targetName:   { type: String, default: '' },

    rating:       { type: Number, required: true, min: 1, max: 5 },
    comment:      { type: String, trim: true, default: '' },

    orderId:      { type: String, default: '' },      // linked order (optional)
    bookingId:    { type: String, default: '' },      // linked booking (optional)

    isApproved:   { type: Boolean, default: false },  // admin must approve before public display
  },
  { timestamps: true }
)

// Ensure a customer can only review the same item once per order/booking
reviewSchema.index({ customer: 1, targetId: 1, orderId: 1, bookingId: 1 }, { unique: true, sparse: true })

export default mongoose.model('Review', reviewSchema, 'reviews')
