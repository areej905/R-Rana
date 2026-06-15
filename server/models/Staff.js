import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    skills: [{ type: String }],
    assignedServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    workingHours: { type: String, default: '' },
    breakTime: { type: String, default: '' },
    commissionPercent: { type: Number, default: 0 },
    role: { type: String, default: 'staff' },
    // Salary fields
    salary:       { type: Number, default: 0 },
    salaryType:   { type: String, enum: ['online', 'cash'], default: 'cash' },
    weeklyOffDay: { type: String, enum: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], default: 'Sunday' }
  },
  { timestamps: true, collection: 'staff' }
)

// Hash password before saving
staffSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})

// Compare entered password with hashed password in DB
staffSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password)
}

export default mongoose.model('Staff', staffSchema)
