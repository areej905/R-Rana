/**
 * Test: Try inserting a service into MongoDB Atlas directly.
 * This will reveal the exact schema validation error from Atlas.
 * Run: node utils/testServiceInsert.js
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
  console.log('🔌 Connecting to MongoDB Atlas...')
  const conn = await mongoose.connect(process.env.MONGO_URI)
  const db = conn.connection.db
  console.log('✅ Connected!\n')

  // ── Step 1: Show ALL collections ──────────────────────────────────────────
  const cols = (await db.listCollections().toArray()).map(c => c.name).sort()
  console.log('📋 Collections in DB:')
  cols.forEach(n => console.log(`   • ${n}`))

  // ── Step 2: Show Atlas JSON Schema validator on 'services' collection ─────
  console.log('\n🔍 Checking Atlas schema validator on "services" collection...')
  const servicesMeta = await db.listCollections({ name: 'services' }).toArray()
  if (servicesMeta.length > 0) {
    const opts = servicesMeta[0].options || {}
    if (opts.validator) {
      console.log('⚠️  Atlas validator found:')
      console.log(JSON.stringify(opts.validator, null, 2))
    } else {
      console.log('✅ No Atlas validator set on "services" collection.')
    }
  } else {
    console.log('❌ "services" collection does not exist yet.')
  }

  // ── Step 3: Check 'deals' collection validator ──────────────────────────
  console.log('\n🔍 Checking Atlas schema validator on "deals" collection...')
  const dealsMeta = await db.listCollections({ name: 'deals' }).toArray()
  if (dealsMeta.length > 0) {
    const opts = dealsMeta[0].options || {}
    if (opts.validator) {
      console.log('⚠️  Atlas validator found:')
      console.log(JSON.stringify(opts.validator, null, 2))
    } else {
      console.log('✅ No Atlas validator set on "deals" collection.')
    }
  } else {
    console.log('❌ "deals" collection does not exist yet.')
  }

  // ── Step 4: Check 'service_categories' validator ─────────────────────────
  console.log('\n🔍 Checking Atlas schema validator on "service_categories" collection...')
  const catMeta = await db.listCollections({ name: 'service_categories' }).toArray()
  if (catMeta.length > 0) {
    const opts = catMeta[0].options || {}
    if (opts.validator) {
      console.log('⚠️  Atlas validator found:')
      console.log(JSON.stringify(opts.validator, null, 2))
    } else {
      console.log('✅ No Atlas validator set on "service_categories" collection.')
    }
  }

  // ── Step 5: Try raw insert into 'services' ────────────────────────────────
  console.log('\n📝 Trying raw insert into "services" collection...')
  try {
    // Get a valid category ID
    const cats = await db.collection('service_categories').find({}).limit(1).toArray()
    let catId = new mongoose.Types.ObjectId()
    if (cats.length > 0) {
      catId = cats[0]._id
      console.log(`   Using existing category: ${cats[0].name} (${catId})`)
    } else {
      console.log('   No categories found — creating a test one...')
      const catResult = await db.collection('service_categories').insertOne({
        name: 'Test Category',
        description: 'Test',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      })
      catId = catResult.insertedId
      console.log(`   ✅ Test category created: ${catId}`)
    }

    const testService = {
      name: 'Test Service Debug',
      category: catId,
      description: 'Debug test',
      duration: 30,
      price: 500,
      discount: 0,
      status: 'active',
      imageUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400',
      createdAt: new Date(),
      updatedAt: new Date()
    }
    const result = await db.collection('services').insertOne(testService)
    console.log(`✅ Service inserted successfully! ID: ${result.insertedId}`)
    console.log('   DELETING test document now...')
    await db.collection('services').deleteOne({ _id: result.insertedId })
    console.log('   ✅ Test doc removed.')
  } catch (err) {
    console.log('\n❌ INSERT FAILED! This is the Atlas validation error:')
    console.log(`   Code: ${err.code}`)
    console.log(`   Message: ${err.message}`)
    if (err.errInfo) {
      console.log('   Error Info:')
      console.log(JSON.stringify(err.errInfo, null, 2))
    }
  }

  await mongoose.disconnect()
  console.log('\n✅ Done.')
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
