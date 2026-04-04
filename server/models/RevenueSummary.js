import mongoose from 'mongoose'

const revenueSummarySchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true },
    totalRevenue: { type: Number, default: 0 },
    totalBookings: { type: Number, default: 0 },
    completedBookings: { type: Number, default: 0 },
    cancelledBookings: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export default mongoose.model('RevenueSummary', revenueSummarySchema, 'revenue_summary')
