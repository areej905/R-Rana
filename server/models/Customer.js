import mongoose from 'mongoose'

const customerSchema = new mongoose.Schema(
  {
    googleId:      { type: String, unique: true, sparse: true }, // Google OAuth ID
    name:          { type: String, required: true, trim: true },
    username:      { type: String, trim: true },                  // derived from email (before @)
    email:         { type: String, required: true, trim: true, lowercase: true, unique: true },
    picture:       { type: String, default: '' },                 // Google profile photo
    phone:         { type: String, trim: true, default: '' },
    totalBookings: { type: Number, default: 0 },
    lastLoginAt:   { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export default mongoose.model('Customer', customerSchema, 'customers')
