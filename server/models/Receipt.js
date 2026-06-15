import mongoose from 'mongoose'

const receiptSchema = new mongoose.Schema(
  {
    receiptId:     { type: String, required: true, unique: true },
    type:          { type: String, enum: ['booking', 'order', 'salary'], required: true },
    referenceId:   { type: mongoose.Schema.Types.ObjectId, required: true }, // Polymorphic ref (Booking, Order, SalaryCycle)
    customerName:  { type: String, required: true },
    phone:         { type: String, default: '' },
    totalAmount:   { type: Number, required: true },
    paymentMethod: { type: String, required: true },
    date:          { type: Date, default: Date.now },
    items: [
      {
        name:     { type: String, required: true },
        price:    { type: Number, required: true },
        quantity: { type: Number, default: 1 }
      }
    ]
  },
  { timestamps: true }
)

export default mongoose.model('Receipt', receiptSchema, 'receipts')
