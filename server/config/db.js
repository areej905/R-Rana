import mongoose from 'mongoose'
import dns from 'dns'
import { cleanupCollections } from '../utils/cleanupCollections.js'

// Force Node.js to use Google DNS for SRV lookup (fixes ECONNREFUSED on some networks)
dns.setServers(['8.8.8.8', '8.8.4.4'])

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    })
    console.log(`✅ MongoDB Connected: ${conn.connection.host} — salon_management`)
    await cleanupCollections()
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`)
    process.exit(1)
  }
}
