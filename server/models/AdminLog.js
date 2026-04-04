import mongoose from 'mongoose'

const adminLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
    action: { type: String, required: true, trim: true },
    targetModel: { type: String, trim: true },
    targetId: { type: mongoose.Schema.Types.ObjectId },
    details: { type: String, trim: true },
  },
  { timestamps: true }
)

export default mongoose.model('AdminLog', adminLogSchema, 'admin_logs')
