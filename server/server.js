import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { connectDB } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import serviceRoutes from './routes/serviceRoutes.js'
import dealRoutes from './routes/dealRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import staffRoutes from './routes/staffRoutes.js'
import inventoryRoutes from './routes/inventoryRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import salaryRoutes from './routes/salaryRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import customerRoutes from './routes/customerRoutes.js'
import paymentSettingsRoutes from './routes/paymentSettingsRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import { notFound, errorHandler } from './middleware/errorMiddleware.js'

dotenv.config()
connectDB()

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/deals', dealRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/salary', salaryRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/customer', customerRoutes)
app.use('/api/payment-settings', paymentSettingsRoutes)
app.use('/api/upload', uploadRoutes)

app.use(notFound)
app.use(errorHandler)

if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 5000, () =>
    console.log(`Server running on port ${process.env.PORT || 5000}`)
  )
}

export default app;
