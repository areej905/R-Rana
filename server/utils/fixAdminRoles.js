/**
 * One-time fix: Set role='admin' on all Admin documents that are missing the field.
 * Run: node utils/fixAdminRoles.js
 */
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import dns from 'dns'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })
dns.setServers(['8.8.8.8', '8.8.4.4'])

async function main() {
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db

  const result = await db.collection('admins').updateMany(
    { role: { $exists: false } },
    { $set: { role: 'admin' } }
  )
  console.log(`✅ Fixed ${result.modifiedCount} admin document(s) — role set to 'admin'`)

  // Verify which collections exist in DB
  const collections = await db.listCollections().toArray()
  const names = collections.map(c => c.name).sort()
  console.log('\n📋 Current collections in DB:')
  names.forEach(name => console.log(`   • ${name}`))

  await mongoose.disconnect()
  console.log('\n✅ Done.')
}

main().catch(err => { console.error('❌ Error:', err.message); process.exit(1) })
