import jwt from 'jsonwebtoken'
import asyncHandler from 'express-async-handler'
import Customer from '../models/Customer.js'

// Protect customer routes — verifies customer JWT
export const customerAuth = asyncHandler(async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer')) {
    res.status(401); throw new Error('Not authorized — please login with Google')
  }
  try {
    const token = auth.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (decoded.type !== 'customer') {
      res.status(401); throw new Error('Invalid token type')
    }
    const customer = await Customer.findById(decoded.id).select('-__v')
    if (!customer) { res.status(401); throw new Error('Customer not found') }
    req.customer = customer
    next()
  } catch (err) {
    res.status(401)
    throw new Error(err.message || 'Token invalid')
  }
})
