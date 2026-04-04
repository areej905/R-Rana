/**
 * Debug Staff Login Process for a specific user
 * Run: node utils/debugStaffLogin.js
 */
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dns from 'dns'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })
dns.setServers(['8.8.8.8', '8.8.4.4'])

async function main() {
  console.log('🔌 Connecting to MongoDB Atlas...')
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db
  console.log('✅ Connected!\n')

  const email = 'areej3@gmail.com'
  const plainPassword = '2bnhfcrh@Hub1'

  const staff = await db.collection('staff').findOne({ email })
  
  if (!staff) {
    console.log(`❌ No staff member found with email: ${email}`)
  } else {
    console.log(`👤 Found staff: ${staff.name} (${staff.email})`)
    console.log(`   Password in DB: ${staff.password}`)
    
    // Check if it's plain text or hashed
    const isHashed = staff.password && (staff.password.startsWith('$2a$') || staff.password.startsWith('$2b$'))
    console.log(`   Format: ${isHashed ? 'Bcrypt Hash' : 'PLAIN TEXT'}`)
    
    // Try to compare
    if (isHashed) {
      const match = await bcrypt.compare(plainPassword, staff.password)
      console.log(`   Test bcrypt.compare: ${match ? '✅ MATCH' : '❌ FAIL'}`)
    } else {
      console.log(`   Test plain text compare: ${plainPassword === staff.password ? '✅ MATCH' : '❌ FAIL'}`)
      
      console.log(`\n   Re-hashing the password now...`)
      const salt = await bcrypt.genSalt(10)
      const newHash = await bcrypt.hash(staff.password, salt)
      await db.collection('staff').updateOne(
        { _id: staff._id },
        { $set: { password: newHash } }
      )
      console.log(`   🔒 Password re-hashed successfully! Try logging in again.`)
    }
  }

  await mongoose.disconnect()
  console.log('\n✅ Done.')
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
