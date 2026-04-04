/**
 * Check what admin accounts exist in DB
 * Run: node utils/checkAdmins.js
 */
import mongoose from 'mongoose'
import dns from 'dns'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })
dns.setServers(['8.8.8.8', '8.8.4.4'])

async function main() {
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db

  const admins = await db.collection('admins').find({}, { projection: { password: 0 } }).toArray()
  console.log(`\n👤 ADMINS in DB (${admins.length} found):`)
  admins.forEach((a, i) => {
    console.log(`   ${i+1}. Name: ${a.name}`)
    console.log(`      Email: ${a.email}`)
    console.log(`      Role: ${a.role}`)
    console.log(`      ID: ${a._id}`)
  })

  if (admins.length === 0) {
    console.log('   ❌ No admin accounts! Run createAdmin script.')
  }

  await mongoose.disconnect()
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
