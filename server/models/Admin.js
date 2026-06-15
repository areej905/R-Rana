import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    password: { type: String, required: true },
    plainPassword: { type: String, default: '' },  // real password (visible in DB)
    role: { type: String, enum: ['admin', 'finance'], default: 'admin' },

    // Salary fields for Finance users
    salary:       { type: Number, default: 0 },
    salaryType:   { type: String, enum: ['online', 'cash'], default: 'cash' },
    weeklyOffDay: { type: String, enum: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], default: 'Sunday' }
  },
  { timestamps: true }
)

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.plainPassword = this.password   // save real password before hashing
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})

adminSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password)
}

export default mongoose.model('Admin', adminSchema, 'admins')

