import mongoose from 'mongoose'

const staffAttendanceSchema = new mongoose.Schema(
  {
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
    date: { type: Date, required: true },
    checkIn: { type: String },
    checkOut: { type: String },
    status: { type: String, enum: ['present', 'absent', 'late', 'half-day', 'on-leave'], default: 'present' },
  },
  { timestamps: true }
)

export default mongoose.model('StaffAttendance', staffAttendanceSchema, 'staff_attendance')
