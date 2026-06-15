/**
 * fixCollectionTypo.js
 * ─────────────────────────────────────────────────────────────────────
 * One-time script: renames MongoDB collection "service_assignements"
 * (typo) → "service_assignments" (correct spelling)
 *
 * Run once:  node server/utils/fixCollectionTypo.js
 * ─────────────────────────────────────────────────────────────────────
 */
import dotenv from 'dotenv'
import mongoose from 'mongoose'

dotenv.config({ path: new URL('../../.env', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1') })

const MONGO_URI = process.env.MONGO_URI
if (!MONGO_URI) { console.error('❌  MONGO_URI not found in .env'); process.exit(1) }

await mongoose.connect(MONGO_URI)
const db = mongoose.connection.db

const OLD = 'service_assignements'   // typo — exists in MongoDB
const NEW = 'service_assignments'    // correct — matches model schema

const collections = (await db.listCollections().toArray()).map(c => c.name)

if (!collections.includes(OLD)) {
  if (collections.includes(NEW)) {
    console.log(`✅  "${NEW}" already exists — nothing to rename.`)
  } else {
    console.log(`⚠️   "${OLD}" not found — no action taken.`)
  }
  await mongoose.disconnect()
  process.exit(0)
}

if (collections.includes(NEW)) {
  console.log(`⚠️   Both "${OLD}" and "${NEW}" exist.`)
  console.log('    Manually merge them in MongoDB Atlas before running this script.')
  await mongoose.disconnect()
  process.exit(1)
}

await db.collection(OLD).rename(NEW)
console.log(`✅  Renamed: "${OLD}" → "${NEW}"`)
console.log('    All documents are preserved. Run this script only once.')

await mongoose.disconnect()
process.exit(0)
