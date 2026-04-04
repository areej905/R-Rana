import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, required: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    selectedServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    dealApplied: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal', default: null },
    voucherApplied: { type: mongoose.Schema.Types.ObjectId, ref: 'Voucher', default: null },
    voucherCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    bookingDate: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    preferredStaffName: { type: String, trim: true, default: '' }, // staff name customer selected
    allergicNotes: { type: String, trim: true },
    paymentMethod: { type: String, enum: ['cash', 'card', 'online', 'easypaisa', 'jazzcash'], default: 'cash' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'partial', 'refunded'], default: 'pending' },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
      default: 'pending',
    },
    reminderSent: { type: Boolean, default: false },
    isDeleted:    { type: Boolean, default: false },
    deletedAt:    { type: Date }
  },
  { timestamps: true }
)

export default mongoose.model('Booking', bookingSchema, 'bookings')

