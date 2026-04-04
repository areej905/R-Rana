import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  customerName: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5 },
  comment: { type: String, default: '' },
  date: { type: Date, default: Date.now }
}, { _id: true })

const subCategorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true },
  duration: { type: Number, required: true },
  imageUrl: { type: String, default: '' },
  reviews: [reviewSchema]
}, { _id: true })

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceCategory',
    required: true
  },
  description: { type: String, default: '' },
  duration: { type: Number, required: true },
  price: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  imageUrl: { type: String, default: '' },
  subCategories: [subCategorySchema],
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date }
}, { timestamps: true, collection: 'services' })

export default mongoose.model('Service', serviceSchema, 'services')
