import mongoose from 'mongoose'
import dns from 'dns'
import { cleanupCollections } from '../utils/cleanupCollections.js'

// Windows DNS often fails to resolve Atlas SRV records — use Google DNS instead
dns.setDefaultResultOrder('ipv4first')
dns.setServers(['8.8.8.8', '8.8.4.4'])

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

export const connectDB = async (retries = 5) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 30000,
        maxPoolSize: 10,
        minPoolSize: 2,
        connectTimeoutMS: 10000,
      })
      console.log(` MongoDB Connected: ${conn.connection.host} — salon_management`)
      // Run collection check in background — don't block the server
      setImmediate(() => cleanupCollections())
      return
    } catch (error) {
      console.error(`MongoDB attempt ${attempt}/${retries} failed: ${error.message}`)
      if (attempt < retries) {
        console.log(`⏳ Retrying in 5s...`)
        await sleep(5000)
      } else {
        console.error('💀 All MongoDB connection attempts failed. Exiting.')
        process.exit(1)
      }
    }
  }
}
