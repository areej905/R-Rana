/**
 * Check: Show all data in services, deals, and service_categories collections
 * Run: node utils/checkAtlasData.js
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
  console.log('🔌 Connecting...')
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db
  console.log('✅ Connected!\n')

  // ── Service Categories ────────────────────────────────────────
  const cats = await db.collection('service_categories').find({}).toArray()
  console.log(`📂 SERVICE CATEGORIES (${cats.length} found):`)
  if (cats.length === 0) {
    console.log('   ❌ No categories in DB')
  } else {
    cats.forEach((c, i) => console.log(`   ${i+1}. ${c.name} — status: ${c.status} — _id: ${c._id}`))
  }

  // ── Services ──────────────────────────────────────────────────
  const services = await db.collection('services').find({}).toArray()
  console.log(`\n💅 SERVICES (${services.length} found):`)
  if (services.length === 0) {
    console.log('   ❌ No services in DB')
  } else {
    services.forEach((s, i) => console.log(`   ${i+1}. ${s.name} — price: ${s.price} — category: ${s.category} — status: ${s.status}`))
  }

  // ── Deals ─────────────────────────────────────────────────────
  const deals = await db.collection('deals').find({}).toArray()
  console.log(`\n🏷️  DEALS (${deals.length} found):`)
  if (deals.length === 0) {
    console.log('   ❌ No deals in DB')
  } else {
    deals.forEach((d, i) => console.log(`   ${i+1}. ${d.title} — dealPrice: ${d.dealPrice} — status: ${d.status}`))
  }

  await mongoose.disconnect()
  console.log('\n✅ Done.')
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
