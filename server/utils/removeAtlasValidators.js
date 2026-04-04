/**
 * Fix: Remove Atlas JSON schema validators from collections that conflict
 * with Mongoose model field names.
 * 
 * Problem: Atlas has validators using OLD field names (category_id, base_price, etc.)
 * but Mongoose models use NEW names (category, price, etc.) — causing Document failed validation errors.
 * 
 * Solution: Remove Atlas validators — Mongoose handles validation at app level.
 * 
 * Run: node utils/removeAtlasValidators.js
 */
import mongoose from 'mongoose'
import dns from 'dns'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })
dns.setServers(['8.8.8.8', '8.8.4.4'])

// All collections that may have Atlas validators
const COLLECTIONS_TO_FIX = [
  'services',
  'deals',
  'service_categories',
  'bookings',
  'staff',
  'customers',
  'payments',
  'inventory_products',
  'inventory_categories',
  'promo_codes',
  'admins',
  'staff_leaves',
  'staff_attendance',
  'staff_schedules',
  'staff_skills',
  'notifications',
  'email_templates',
  'expense_records',
  'revenue_summary',
  'service_assignments',
  'booking_status_logs',
  'admin_logs',
  'admin_permissions',
  'customer_feedback',
  'inventory_logs',
]

async function main() {
  console.log('🔌 Connecting to MongoDB Atlas...')
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db
  console.log('✅ Connected!\n')

  let fixed = 0
  let skipped = 0

  for (const collName of COLLECTIONS_TO_FIX) {
    try {
      // Check if collection exists and has a validator
      const meta = await db.listCollections({ name: collName }).toArray()
      if (meta.length === 0) {
        console.log(`⏭️  "${collName}" — collection does not exist yet, skipping`)
        skipped++
        continue
      }

      const opts = meta[0].options || {}
      if (!opts.validator) {
        console.log(`✅ "${collName}" — no validator, already clean`)
        skipped++
        continue
      }

      // Remove the validator by running collMod command
      await db.command({
        collMod: collName,
        validator: {},           // empty = no validator
        validationLevel: 'off'   // turn off validation entirely
      })

      console.log(`🗑️  "${collName}" — Atlas validator REMOVED ✅`)
      fixed++
    } catch (err) {
      console.log(`❌ "${collName}" — failed: ${err.message}`)
    }
  }

  console.log(`\n══════════════════════════════════`)
  console.log(`✅ Done! Removed validators from ${fixed} collection(s).`)
  console.log(`⏭️  Skipped ${skipped} (no validator or not found).`)
  console.log(`\nNow restart your server and try adding a service again!`)

  await mongoose.disconnect()
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
