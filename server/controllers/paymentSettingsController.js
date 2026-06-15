import asyncHandler from 'express-async-handler'
import PaymentSettings from '../models/PaymentSettings.js'

// GET /api/payment-settings — Public: customers need to read account numbers
export const getPaymentSettings = asyncHandler(async (req, res) => {
  let settings = await PaymentSettings.findOne()
  if (!settings) {
    // Create default document if none exists
    settings = await PaymentSettings.create({})
  }
  res.json({ success: true, data: settings })
})

// PUT /api/payment-settings — Admin only: upsert the singleton
export const updatePaymentSettings = asyncHandler(async (req, res) => {
  const {
    jazzcashNumber, jazzcashName,
    easypaisaNumber, easypaisaName,
    bankName, bankAccount, bankHolder,
    onlineNote
  } = req.body

  let settings = await PaymentSettings.findOne()
  if (!settings) {
    settings = await PaymentSettings.create({
      jazzcashNumber:  jazzcashNumber  || '',
      jazzcashName:    jazzcashName    || '',
      easypaisaNumber: easypaisaNumber || '',
      easypaisaName:   easypaisaName   || '',
      bankName:        bankName        || '',
      bankAccount:     bankAccount     || '',
      bankHolder:      bankHolder      || '',
      onlineNote:      onlineNote      || '',
    })
  } else {
    if (jazzcashNumber  !== undefined) settings.jazzcashNumber  = jazzcashNumber
    if (jazzcashName    !== undefined) settings.jazzcashName    = jazzcashName
    if (easypaisaNumber !== undefined) settings.easypaisaNumber = easypaisaNumber
    if (easypaisaName   !== undefined) settings.easypaisaName   = easypaisaName
    if (bankName        !== undefined) settings.bankName        = bankName
    if (bankAccount     !== undefined) settings.bankAccount     = bankAccount
    if (bankHolder      !== undefined) settings.bankHolder      = bankHolder
    if (onlineNote      !== undefined) settings.onlineNote      = onlineNote
    await settings.save()
  }

  res.json({ success: true, data: settings })
})
