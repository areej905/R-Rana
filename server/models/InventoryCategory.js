import mongoose from 'mongoose'

const inventoryCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
)

export default mongoose.model('InventoryCategory', inventoryCategorySchema, 'inventory_categories')
