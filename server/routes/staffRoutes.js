import express from 'express'
import {
  getAllStaff, getStaffById, createStaff, updateStaff, deleteStaff, resetStaffPassword,
  getLeaves, getMyLeaves, applyLeave, updateLeaveStatus,
  requestLeaveCancel, confirmLeaveCancel,
  getAttendance, markAttendance, markCheckOut,
  getSchedule, setSchedule,
  getSkills, addSkill, deleteSkillsByStaff,
  getAssignments, assignService,
  getAvailableStaff, getStaffSlots,
} from '../controllers/staffController.js'
import { protect, adminOnly, staffOnly, adminOrFinance } from '../middleware/authMiddleware.js'

const router = express.Router()

// ── Public (no auth) ──────────────────────────────────────────────────────────
router.get('/available', getAvailableStaff)
router.get('/slots', getStaffSlots)   // GET /api/staff/slots?staffId=xxx&date=2026-04-05

// ── Leave (MUST be before /:id) ───────────────────────────────────────────────
router.get('/leaves/all',                 protect, adminOnly, getLeaves)          // admin: all
router.get('/leaves/mine',                protect, getMyLeaves)                    // staff: own
router.post('/leaves/apply',              protect, applyLeave)                     // staff: apply
router.put('/leaves/:id/status',          protect, adminOnly, updateLeaveStatus)   // admin: approve/reject
router.put('/leaves/:id/cancel-request',  protect, requestLeaveCancel)            // staff: request early end
router.put('/leaves/:id/cancel-confirm',  protect, adminOnly, confirmLeaveCancel) // admin: confirm early end

// ── Attendance (MUST be before /:id) ──────────────────────────────────────────
router.get('/attendance/all', protect, adminOnly, getAttendance)
router.post('/attendance/mark', protect, adminOnly, markAttendance)
router.post('/attendance/checkout', protect, adminOnly, markCheckOut)

// ── Schedule (MUST be before /:id) ────────────────────────────────────────────
router.get('/schedule/all', protect, adminOnly, getSchedule)
router.post('/schedule/set', protect, adminOnly, setSchedule)

// ── Skills (MUST be before /:id) ──────────────────────────────────────────────
router.get('/skills/all',        protect, getSkills)
router.post('/skills/add',        protect, adminOnly, addSkill)
router.delete('/skills/:staffId', protect, adminOnly, deleteSkillsByStaff)

// ── Service Assignments (MUST be before /:id) ─────────────────────────────────
router.get('/assignments/all', protect, adminOnly, getAssignments)
router.post('/assignments/assign', protect, adminOnly, assignService)

// ── Staff CRUD (/:id must come LAST) ─────────────────────────────────────────
router.get('/', protect, adminOrFinance, getAllStaff)    // Finance can VIEW staff for salary management
router.post('/', protect, adminOnly, createStaff)         // Only Admin can CREATE
router.get('/me', protect, getStaffById)            // staff: own profile (uses req.user._id)
router.get('/:id', protect, getStaffById)
router.put('/:id', protect, adminOnly, updateStaff)
router.put('/:id/reset-password', protect, adminOnly, resetStaffPassword)  // admin: reset password
router.delete('/:id', protect, adminOnly, deleteStaff)

export default router
