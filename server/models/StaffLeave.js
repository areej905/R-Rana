import mongoose from 'mongoose'

const staffLeaveSchema = new mongoose.Schema(
  {
    staff:     { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
    staffName: { type: String, default: '' },   // readable name in DB
    fromDate:  { type: Date, required: true },
    toDate:    { type: Date, required: true },
    reason:    { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },
    appliedAt:  { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    // Early return / cancellation
    cancellationRequested: { type: Boolean, default: false },
    cancelReason: { type: String, trim: true },
    cancelledAt:  { type: Date },
  },
  { timestamps: true }
)

export default mongoose.model('StaffLeave', staffLeaveSchema, 'staff_leaves')

