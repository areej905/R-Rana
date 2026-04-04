import mongoose from 'mongoose'

const dealSchema = new mongoose.Schema({
  title:           { type: String, required: true, trim: true },
  description:     { type: String, default: '' },

  // Which service category this deal applies to (e.g. Haircut, Facial)
  serviceCategory: { type: String, default: '' },

  // Individual service items linked to this deal
  services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],

  discountType:  { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
  discountValue: { type: Number, default: 0 },
  originalPrice: { type: Number, required: true },
  dealPrice:     { type: Number, required: true },

  startDate: { type: Date, required: true },
  endDate:   { type: Date, required: true },

  imageUrl: { type: String, default: '' },
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired'],
    default: 'active'
  },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date }
}, {
  timestamps: true,      // createdAt & updatedAt auto-saved
  collection: 'deals'
})

export default mongoose.model('Deal', dealSchema, 'deals')

