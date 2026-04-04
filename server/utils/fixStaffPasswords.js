/**
 * Fix: Re-hash plain text passwords for existing staff members in DB.
 * 
 * Problem: Staff was created without bcrypt hashing, so passwords in DB
 * are plain text. Login fails because bcrypt.compare() always returns false
 * when comparing against a non-hashed string.
 * 
 * This script:
 * 1. Shows all staff with their current password state
 * 2. Re-hashes any plain text passwords using bcrypt
 * 
 * Run: node utils/fixStaffPasswords.js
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

function isHashed(password) {
  // bcrypt hashes start with $2a$ or $2b$ and are 60 chars
  return password && (password.startsWith('$2a$') || password.startsWith('$2b$')) && password.length === 60
}

async function main() {
  console.log('🔌 Connecting to MongoDB Atlas...')
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db
  console.log('✅ Connected!\n')

  const staffList = await db.collection('staff').find({}).toArray()
  console.log(`👥 Found ${staffList.length} staff member(s) in DB:\n`)

  let fixed = 0
  let alreadyHashed = 0

  for (const member of staffList) {
    const hashed = isHashed(member.password)
    console.log(`👤 ${member.name} (${member.email})`)
    console.log(`   Password in DB: ${hashed ? '✅ Already bcrypt hashed' : `❌ PLAIN TEXT: "${member.password}"`}`)

    if (!hashed) {
      // Re-hash the plain text password
      const salt = await bcrypt.genSalt(10)
      const newHash = await bcrypt.hash(member.password, salt)
      await db.collection('staff').updateOne(
        { _id: member._id },
        { $set: { password: newHash } }
      )
      console.log(`   🔒 Password re-hashed successfully!`)
      console.log(`   💡 Staff can now login with password: "${member.password}"`)
      fixed++
    } else {
      alreadyHashed++
    }
    console.log()
  }

  console.log('══════════════════════════════════')
  console.log(`✅ Fixed: ${fixed} staff password(s) re-hashed`)
  console.log(`✅ Already OK: ${alreadyHashed} already had bcrypt hash`)

  if (staffList.length === 0) {
    console.log('⚠️  No staff found in DB! Create staff from admin panel first.')
  }

  await mongoose.disconnect()
  console.log('\n✅ Done! Restart your server and try staff login again.')
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
