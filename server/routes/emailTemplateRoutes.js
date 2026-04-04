import express from 'express'
import {
  getEmailTemplates,
  getEmailTemplateById,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
} from '../controllers/emailTemplateController.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, adminOnly, getEmailTemplates)
  .post(protect, adminOnly, createEmailTemplate)

router.route('/:id')
  .get(protect, adminOnly, getEmailTemplateById)
  .put(protect, adminOnly, updateEmailTemplate)
  .delete(protect, adminOnly, deleteEmailTemplate)

export default router
