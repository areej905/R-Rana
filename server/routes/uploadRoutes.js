import express from 'express'
import upload from '../middleware/upload.js'
import cloudinary from '../utils/cloudinary.js'
import asyncHandler from 'express-async-handler'

const router = express.Router()

// POST /api/upload/payment-proof
// Public — customer uploads payment screenshot, returns Cloudinary URL
router.post(
  '/payment-proof',
  upload.single('screenshot'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400)
      throw new Error('No image file provided')
    }

    // Upload buffer directly to Cloudinary
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'beautifyhub/payment_proofs',
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        }
      )
      stream.end(req.file.buffer)
    })

    res.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    })
  })
)

// POST /api/upload/image
// Admin — uploads service / deal / product images to Cloudinary
router.post(
  '/image',
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400)
      throw new Error('No image file provided')
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'beautifyhub/images',
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto', width: 1200, crop: 'limit' }],
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        }
      )
      stream.end(req.file.buffer)
    })

    res.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    })
  })
)

export default router

