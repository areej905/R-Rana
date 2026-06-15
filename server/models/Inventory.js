import mongoose from 'mongoose'

const inventorySchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryCategory', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, default: 0 },
    unit: { type: String, required: true },
    lowStockThreshold: { type: Number, default: 5 },
    price:       { type: Number, default: 0 },       // selling price for shop
    showInShop:  { type: Boolean, default: true },   // admin toggle — default ON, admin can hide
    imageUrl: { type: String, default: '' },
    lastUpdated: { type: Date, default: Date.now },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date }
  },
  { timestamps: true, collection: 'inventory_products' }
)

export default mongoose.model('Inventory', inventorySchema, 'inventory_products')
