import mongoose from 'mongoose'

const bookingStatusLogSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    oldStatus: { type: String, required: true },
    newStatus: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, refPath: 'changedByModel' },
    changedByModel: { type: String, enum: ['Admin', 'Staff'] },
    changedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export default mongoose.model('BookingStatusLog', bookingStatusLogSchema, 'booking_status_logs')
