import mongoose from 'mongoose'

const promoCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true },
    usageLimit: { type: Number, default: null },
    usedCount: { type: Number, default: 0 },
    expiryDate: { type: Date },
    status: { type: String, enum: ['active', 'inactive', 'expired'], default: 'active' },
  },
  { timestamps: true }
)

export default mongoose.model('PromoCode', promoCodeSchema, 'promo_codes')
