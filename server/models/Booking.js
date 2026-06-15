import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, required: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    selectedServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    dealsApplied: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Deal' }],

    bookingDate: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    preferredStaffName: { type: String, trim: true, default: '' }, // staff name customer selected
    staffAssigned: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' }, // explicit admin assignment
    allergicNotes: { type: String, trim: true },
    paymentMethod: { type: String, enum: ['cash', 'card', 'online', 'easypaisa', 'jazzcash', 'Cash', 'JazzCash', 'EasyPaisa'], default: 'cash' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'partial', 'refunded'], default: 'pending' },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
      default: 'pending',
    },
    screenshotUrl:  { type: String, default: '' },   // Cloudinary URL of payment proof
    transactionId:  { type: String, default: '' },   // Customer-entered transaction reference
    proofPublicId:  { type: String, default: '' },   // Cloudinary public_id
    reminderSent: { type: Boolean, default: false },
    isDeleted:    { type: Boolean, default: false },
    deletedAt:    { type: Date }
  },
  { timestamps: true }
)

export default mongoose.model('Booking', bookingSchema, 'bookings')

