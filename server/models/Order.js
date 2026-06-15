import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  product:     { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
  productName: { type: String, required: true },
  imageUrl:    { type: String, default: '' },
  quantity:    { type: Number, required: true, min: 1 },
  price:       { type: Number, required: true },
  subtotal:    { type: Number, required: true },
}, { _id: false })

const orderSchema = new mongoose.Schema(
  {
    orderId:      { type: String, unique: true, required: true }, // ORD-XXXXXXX
    customerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null }, // logged-in customer
    customerName: { type: String, required: true, trim: true },
    phone:        { type: String, required: true, trim: true },
    email:        { type: String, trim: true, lowercase: true, default: '' },

    items: [orderItemSchema],

    deliveryType: {
      type: String,
      enum: ['online_delivery', 'salon_pickup'],
      required: true,
    },
    address: { type: String, trim: true, default: '' }, // only for online_delivery

    paymentMethod: {
      type: String,
      enum: ['cod', 'jazzcash', 'easypaisa', 'card'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    screenshotUrl: { type: String, default: '' },  // online payment proof
    transactionId: { type: String, default: '' },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'ready_pickup', 'delivered', 'cancelled'],
      default: 'pending',
    },

    totalAmount: { type: Number, required: true },
    note:        { type: String, trim: true, default: '' },
    isDeleted:   { type: Boolean, default: false },
    deletedAt:   { type: Date },
    customerConfirmedReceived: { type: Boolean, default: false }, // customer clicked "I received my order"
    customerConfirmedAt:       { type: Date },

    // Status history log — each entry records who changed what & when
    statusHistory: [
      {
        status:    { type: String },
        changedBy: { type: String, default: 'admin' }, // 'admin' | 'customer'
        note:      { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
      }
    ],
  },
  { timestamps: true }
)

export default mongoose.model('Order', orderSchema, 'product_orders')
