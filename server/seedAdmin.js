import mongoose from 'mongoose'
import dotenv from 'dotenv'
import Admin from './models/Admin.js'

dotenv.config()

const ADMIN = {
  name:     process.env.ADMIN_NAME     || 'BeautifyHub Admin',
  email:    process.env.ADMIN_EMAIL    || 'admin@beautifyhub.com',
  password: process.env.ADMIN_PASSWORD || 'Admin@123',
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI)
  console.log('✅ DB connected')

  const existing = await Admin.findOne({ email: ADMIN.email })
  if (existing) {
    console.log('⚠️  Admin already exists:', ADMIN.email)
  } else {
    await Admin.create(ADMIN)
    console.log('🎉 Admin created!')
    console.log('   Email   :', ADMIN.email)
    console.log('   Password:', ADMIN.password)
  }

  await mongoose.disconnect()
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
