import mongoose from 'mongoose'

const staffScheduleSchema = new mongoose.Schema(
  {
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    startTime: { type: String },
    endTime: { type: String },
    isOff: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export default mongoose.model('StaffSchedule', staffScheduleSchema, 'staff_schedules')
