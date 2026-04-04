import mongoose from 'mongoose'

const inventoryLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory', required: true },
    changeType: { type: String, enum: ['add', 'remove', 'adjust'], required: true },
    quantityChanged: { type: Number, required: true },
    note: { type: String, trim: true },
    changedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export default mongoose.model('InventoryLog', inventoryLogSchema, 'inventory_logs')
