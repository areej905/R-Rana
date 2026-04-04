import mongoose from 'mongoose'

const voucherSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  eventType: {
    type: String,
    enum: ['eid', 'newyear', 'independence', 'christmas', 'holiday', 'custom'],
    default: 'custom'
  },
  eventLabel: { type: String, default: '' }, // e.g. "Eid Mubarak 2025"
  tagline: { type: String, default: '' },    // e.g. "Celebrate with a glow-up!"
  discountType: {
    type: String,
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  },
  discountValue: { type: Number, default: 0 },
  minOrderAmount: { type: Number, default: 0 },
  maxUses: { type: Number, default: 0 },         // 0 = unlimited
  usedCount: { type: Number, default: 0 },
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true },
  imageUrl: { type: String, default: '' },
  bgColor: { type: String, default: '#1C1528' },  // card background color
  accentColor: { type: String, default: '#E8A0B4' }, // accent color
  isEnabled: { type: Boolean, default: true },    // admin toggle
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired'],
    default: 'active'
  },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date }
}, { timestamps: true, collection: 'vouchers' })

export default mongoose.model('Voucher', voucherSchema, 'vouchers')
