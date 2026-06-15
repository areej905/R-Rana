import mongoose from 'mongoose'

const paymentSettingsSchema = new mongoose.Schema(
  {
    jazzcashNumber:  { type: String, default: '' },
    jazzcashName:    { type: String, default: '' },
    easypaisaNumber: { type: String, default: '' },
    easypaisaName:   { type: String, default: '' },
    bankName:        { type: String, default: '' },
    bankAccount:     { type: String, default: '' },
    bankHolder:      { type: String, default: '' },
    onlineNote:      { type: String, default: 'Please send the payment first, then upload your proof to proceed.' },
  },
  { timestamps: true }
)

export default mongoose.model('PaymentSettings', paymentSettingsSchema, 'payment_settings')
