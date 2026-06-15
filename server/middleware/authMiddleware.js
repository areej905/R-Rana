import jwt from 'jsonwebtoken'
import asyncHandler from 'express-async-handler'
import Admin from '../models/Admin.js'
import Staff from '../models/Staff.js'

export const protect = asyncHandler(async (req, res, next) => {
  let token

  if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer')) {
    res.status(401)
    throw new Error('Not authorized, no token')
  }

  try {
    token = req.headers.authorization.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Try Admin first, then Staff
    let adminUser = await Admin.findById(decoded.id).select('-password')
    if (adminUser) {
      // Ensure role field is set even if old document missing it
      if (!adminUser.role) {
        adminUser = await Admin.findByIdAndUpdate(
          decoded.id,
          { role: 'admin' },
          { new: true }
        ).select('-password')
      }
      req.user = adminUser
      req.userType = 'admin'
    } else {
      const staffUser = await Staff.findById(decoded.id).select('-password')
      if (staffUser) {
        req.user = staffUser
        req.userType = 'staff'
      }
    }

    if (!req.user) {
      res.status(401)
      throw new Error('Not authorized, user not found')
    }

    next()
  } catch (error) {
    if (res.statusCode === 200) res.status(401)
    throw new Error(error.message || 'Not authorized, token failed')
  }
})

export const adminOnly = (req, res, next) => {
  // Only 'admin' role — finance users must NOT get through here
  if (req.user && req.user.role === 'admin') {
    next()
  } else {
    res.status(403)
    throw new Error('Access denied: Admins only')
  }
}

export const staffOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'staff' || req.user.role === 'admin' || req.userType === 'admin' || req.userType === 'staff')) {
    next()
  } else {
    res.status(403)
    throw new Error('Access denied: Staff or Admins only')
  }
}

export const financeOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'finance' || req.user.role === 'admin')) {
    next()
  } else {
    res.status(403)
    throw new Error('Access denied: Finance or Admins only')
  }
}

export const adminOrFinance = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'finance')) {
    next()
  } else {
    res.status(403)
    throw new Error('Access denied: Admin or Finance only')
  }
}
