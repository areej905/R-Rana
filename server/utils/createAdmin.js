import dns from 'dns'
dns.setDefaultResultOrder('ipv4first')
dns.setServers(['8.8.8.8', '8.8.4.4'])

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
dotenv.config()

const createAdmin = async () => {
  console.log('Connecting to MongoDB...')
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4
  })
  console.log('Connected!')

  const db = mongoose.connection.db
  const collection = db.collection('admins')

  const exists = await collection.findOne({ email: 'araheem2701@gmail.com' })
  if (exists) {
    console.log('Admin already exists!')
    process.exit()
  }

  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash('rana.,01rahee2005.,,m', salt)

  await collection.insertOne(
    {
      name: 'Abdur Raheem',
      email: 'araheem2701@gmail.com',
      password: hashedPassword,
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date()
    },
    { bypassDocumentValidation: true }
  )

  console.log('✅ Admin created successfully!')
  process.exit()
}

createAdmin().catch((err) => {
  console.error('❌ Error:', err.message)
  process.exit(1)
})
