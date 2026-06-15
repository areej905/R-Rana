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

// @desc    Get public contact info (for footer)
// @route   GET /api/auth/contact-info
export const getContactInfo = asyncHandler(async (req, res) => {
  // Find the primary admin (or first admin created)
  const admin = await Admin.findOne({ role: 'admin' }).sort({ createdAt: 1 })
  if (!admin) {
    return res.json({ success: true, email: 'info@beautifyhub.com', phone: '0300-1234567' })
  }
  res.json({ 
    success: true, 
    email: admin.email || 'info@beautifyhub.com', 
    phone: admin.phone || '0300-1234567' 
  })
})

// @desc    Change Password (Admin/Finance)
// @route   POST /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const admin = await Admin.findById(req.user._id)
  
  if (!admin) {
    res.status(404)
    throw new Error('User not found')
  }

  if (!(await admin.matchPassword(currentPassword))) {
    res.status(401)
    throw new Error('Incorrect current password')
  }

  admin.password = newPassword
  await admin.save()

  res.json({ success: true, message: 'Password updated successfully' })
})

// @desc    Change Staff Password
// @route   POST /api/auth/staff/change-password
export const changeStaffPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const staff = await Staff.findById(req.user._id)
  
  if (!staff) {
    res.status(404)
    throw new Error('User not found')
  }

  if (!(await staff.matchPassword(currentPassword))) {
    res.status(401)
    throw new Error('Incorrect current password')
  }

  staff.password = newPassword
  await staff.save()

  res.json({ success: true, message: 'Password updated successfully' })
})

// @desc    Update Admin/Finance Profile
// @route   PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, phone } = req.body
  const admin = await Admin.findById(req.user._id)

  if (!admin) {
    res.status(404)
    throw new Error('User not found')
  }

  if (email && email !== admin.email) {
    const existing = await Admin.findOne({ email })
    if (existing) {
      res.status(400)
      throw new Error('Email is already in use by another account')
    }
    admin.email = email
  }

  admin.name = name || admin.name
  admin.phone = phone !== undefined ? phone : admin.phone

  await admin.save()

  res.json({
    success: true,
    user: {
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      phone: admin.phone,
      role: admin.role,
    }
  })
})

// ── Finance Management by Admin ────────────────────────────────────────────────
// @desc    Get all finance users
// @route   GET /api/auth/finance
export const getFinanceUsers = asyncHandler(async (req, res) => {
  const financeUsers = await Admin.find({ role: 'finance' }).select('-password')
  res.json({ success: true, data: financeUsers })
})

// @desc    Create finance user
// @route   POST /api/auth/finance
export const createFinanceUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, salary, salaryType, weeklyOffDay } = req.body
  const exists = await Admin.findOne({ email })
  if (exists) {
    res.status(400)
    throw new Error('Email already in use')
  }
  const finance = await Admin.create({ 
    name, email, password, phone, role: 'finance',
    salary: Number(salary || 0),
    salaryType: salaryType || 'cash',
    weeklyOffDay: weeklyOffDay || 'Sunday'
  })
  res.status(201).json({ success: true, data: { _id: finance._id, name: finance.name, email: finance.email, phone: finance.phone, role: finance.role, salary: finance.salary, salaryType: finance.salaryType, weeklyOffDay: finance.weeklyOffDay } })
})

// @desc    Update finance user
// @route   PUT /api/auth/finance/:id
export const updateFinanceUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, salary, salaryType, weeklyOffDay } = req.body
  const finance = await Admin.findOne({ _id: req.params.id, role: 'finance' })
  if (!finance) {
    res.status(404)
    throw new Error('Finance user not found')
  }
  
  if (email && email !== finance.email) {
    const exists = await Admin.findOne({ email })
    if (exists) {
      res.status(400)
      throw new Error('Email already in use')
    }
    finance.email = email
  }
  
  if (name) finance.name = name
  if (phone !== undefined) finance.phone = phone
  if (password) finance.password = password
  if (salary !== undefined) finance.salary = Number(salary)
  if (salaryType) finance.salaryType = salaryType
  if (weeklyOffDay) finance.weeklyOffDay = weeklyOffDay
  
  await finance.save()
  res.json({ success: true, data: { _id: finance._id, name: finance.name, email: finance.email, phone: finance.phone, role: finance.role, salary: finance.salary, salaryType: finance.salaryType, weeklyOffDay: finance.weeklyOffDay } })
})

// @desc    Delete finance user
// @route   DELETE /api/auth/finance/:id
export const deleteFinanceUser = asyncHandler(async (req, res) => {
  const finance = await Admin.findOneAndDelete({ _id: req.params.id, role: 'finance' })
  if (!finance) {
    res.status(404)
    throw new Error('Finance user not found')
  }
  res.json({ success: true, message: 'Finance user deleted' })
})
