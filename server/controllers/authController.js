import asyncHandler from 'express-async-handler'
import jwt from 'jsonwebtoken'
import Admin from '../models/Admin.js'
import Staff from '../models/Staff.js'

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' })

// @desc    Login admin
// @route   POST /api/auth/admin/login
export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const admin = await Admin.findOne({ email })
  if (admin && (await admin.matchPassword(password))) {
    res.json({
      success: true,
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      token: generateToken(admin._id),
    })
  } else {
    res.status(401)
    throw new Error('Invalid email or password')
  }
})

// @desc    Login staff
// @route   POST /api/auth/staff/login
export const staffLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const staff = await Staff.findOne({ email })
  if (staff && (await staff.matchPassword(password))) {
    res.json({
      success: true,
      _id: staff._id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      token: generateToken(staff._id),
    })
  } else {
    res.status(401)
    throw new Error('Invalid email or password')
  }
})

// @desc    Register admin
// @route   POST /api/auth/admin/register
export const registerAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body
  const exists = await Admin.findOne({ email })
  if (exists) {
    res.status(400)
    throw new Error('Admin already exists')
  }
  const admin = await Admin.create({ name, email, password })
  res.status(201).json({ success: true, _id: admin._id, name: admin.name, token: generateToken(admin._id) })
})

// @desc    Get current user profile
// @route   GET /api/auth/profile
export const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user })
})
