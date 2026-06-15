import asyncHandler from 'express-async-handler'
import SalaryCycle from '../models/SalaryCycle.js'
import Staff from '../models/Staff.js'
import StaffAttendance from '../models/StaffAttendance.js'
import Notification from '../models/Notification.js'
import Admin from '../models/Admin.js'

// ─── Admin: Get all eligible salary recipients (Staff + Finance Admins) ───
// GET /api/salary/recipients
export const getSalaryRecipients = asyncHandler(async (req, res) => {
  const staff = await Staff.find({}).select('-password').lean()
  const financeAdmins = await Admin.find({ role: 'finance' }).select('-password').lean()
  
  // Format them so the frontend treats them interchangeably
  const formattedFinance = financeAdmins.map(admin => ({
    ...admin,
    role: 'finance (admin)',
    isFinance: true
  }))

  res.json({ success: true, data: [...staff, ...formattedFinance] })
})

// ─── Helper: Calculate working days in a month (excluding weekly off day) ────────
function getWorkingDaysInMonth(year, month, weeklyOffDay) {
  const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const offDayIndex = dayNames.indexOf(weeklyOffDay)
  const daysInMonth = new Date(year, month, 0).getDate()
  let workingDays = 0
  for (let d = 1; d <= daysInMonth; d++) {
    const dayOfWeek = new Date(year, month - 1, d).getDay()
    if (dayOfWeek !== offDayIndex) workingDays++
  }
  return workingDays
}

// ─── Admin: Get all salary cycles (optionally filter by month/year) ────────────
// GET /api/salary?month=4&year=2026
export const getAllSalaryCycles = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.month) filter.month = parseInt(req.query.month)
  if (req.query.year)  filter.year  = parseInt(req.query.year)
  if (req.query.staffId) filter.staff = req.query.staffId

  const cycles = await SalaryCycle.find(filter)
    .populate('staff', 'name email salary salaryType weeklyOffDay role')
    .sort({ year: -1, month: -1, createdAt: -1 })

  res.json({ success: true, data: cycles })
})

// ─── Staff: Get my salary cycles ─────────────────────────────────────────────
// GET /api/salary/mine
export const getMySalaryCycles = asyncHandler(async (req, res) => {
  const cycles = await SalaryCycle.find({ staff: req.user._id })
    .sort({ year: -1, month: -1 })

  res.json({ success: true, data: cycles })
})

// ─── Admin: Calculate & preview salary for a staff member ────────────────────
// GET /api/salary/preview?staffId=xxx&month=4&year=2026
export const previewSalary = asyncHandler(async (req, res) => {
  const { staffId, month, year } = req.query
  if (!staffId || !month || !year) {
    res.status(400); throw new Error('staffId, month and year are required')
  }

  let staffMember = await Staff.findById(staffId).select('-password')
  let recipientModel = 'Staff'
  if (!staffMember) {
    staffMember = await Admin.findById(staffId).select('-password')
    recipientModel = 'Admin'
  }
  if (!staffMember) { res.status(404); throw new Error('Staff/Admin not found') }

  const m = parseInt(month)
  const y = parseInt(year)

  // Get attendance records for this month
  const monthStart = new Date(y, m - 1, 1)
  const monthEnd   = new Date(y, m, 0, 23, 59, 59, 999)

  const attendance = await StaffAttendance.find({
    staff: staffId,
    date:  { $gte: monthStart, $lte: monthEnd }
  })

  // Count absent days (unauthorized — not on approved leave)
  const absentDays = attendance.filter(a => a.status === 'absent').length

  // Working days in this month (excluding weekly off)
  const totalWorkingDays = getWorkingDaysInMonth(y, m, staffMember.weeklyOffDay || 'Sunday')
  const dailyRate = staffMember.salary / totalWorkingDays

  const deduction    = Math.round(dailyRate * absentDays)
  const finalAmount  = Math.max(0, staffMember.salary - deduction)

  res.json({
    success: true,
    data: {
      staffName:      staffMember.name,
      baseSalary:     staffMember.salary,
      salaryType:     staffMember.salaryType,
      weeklyOffDay:   staffMember.weeklyOffDay,
      totalWorkingDays,
      absentDays,
      dailyRate:      Math.round(dailyRate),
      deduction,
      finalAmount,
      month: m,
      year:  y,
    }
  })
})

// ─── Admin: Create/Send salary cycle ─────────────────────────────────────────
// POST /api/salary/send
export const sendSalary = asyncHandler(async (req, res) => {
  const { staffId, month, year, adminNote, overrideAmount } = req.body
  if (!staffId || !month || !year) {
    res.status(400); throw new Error('staffId, month and year are required')
  }

  let staffMember = await Staff.findById(staffId).select('-password')
  let recipientModel = 'Staff'
  if (!staffMember) {
    staffMember = await Admin.findById(staffId).select('-password')
    recipientModel = 'Admin'
  }
  if (!staffMember) { res.status(404); throw new Error('Staff/Admin not found') }

  const m = parseInt(month)
  const y = parseInt(year)

  // Check if already sent for this cycle
  const existing = await SalaryCycle.findOne({ staff: staffId, month: m, year: y })
  if (existing && existing.status !== 'pending') {
    res.status(400); throw new Error(`Salary already ${existing.status} for this period`)
  }

  // Calculate deductions
  const monthStart = new Date(y, m - 1, 1)
  const monthEnd   = new Date(y, m, 0, 23, 59, 59, 999)

  const attendance = await StaffAttendance.find({
    staff: staffId,
    date:  { $gte: monthStart, $lte: monthEnd }
  })

  const absentDays       = attendance.filter(a => a.status === 'absent').length
  const totalWorkingDays = getWorkingDaysInMonth(y, m, staffMember.weeklyOffDay || 'Sunday')
  const dailyRate        = staffMember.salary / totalWorkingDays
  const deduction        = Math.round(dailyRate * absentDays)
  const baseSalary       = typeof overrideAmount === 'number' ? overrideAmount : staffMember.salary
  const finalAmount      = Math.max(0, baseSalary - deduction)

  let deductionNote = ''
  if (absentDays > 0) {
    deductionNote = `${absentDays} absent day(s) × Rs.${Math.round(dailyRate)}/day deducted`
  }

  const cycleData = {
    recipientModel,
    staff:         staffId,
    staffName:     staffMember.name,
    amount:        baseSalary,
    finalAmount,
    deductions:    deduction,
    deductionDays: absentDays,
    deductionNote,
    salaryType:    staffMember.salaryType,
    month:         m,
    year:          y,
    status:        'sent',
    sentAt:        new Date(),
    adminNote:     adminNote || '',
  }

  let cycle
  if (existing) {
    cycle = await SalaryCycle.findByIdAndUpdate(existing._id, cycleData, { new: true })
  } else {
    cycle = await SalaryCycle.create(cycleData)
  }

  // Notify staff
  try {
    const monthName = new Date(y, m - 1).toLocaleString('en-PK', { month: 'long', year: 'numeric' })
    await Notification.create({
      recipient:      staffMember._id,
      recipientModel: recipientModel,
      message:        `💰 Your salary for ${monthName} (Rs.${finalAmount.toLocaleString()}) has been sent via ${staffMember.salaryType === 'online' ? '🏦 Online Transfer' : '💵 Cash'}. Please confirm receipt from your panel.`,
      type:           'salary',
    })
  } catch (e) { console.error('Salary notification error:', e.message) }

  res.status(201).json({ success: true, data: cycle })
})

// ─── Staff: Claim/Confirm receipt of salary ───────────────────────────────────
// PUT /api/salary/:id/claim
export const claimSalary = asyncHandler(async (req, res) => {
  const cycle = await SalaryCycle.findOne({ _id: req.params.id, staff: req.user._id })
  if (!cycle) { res.status(404); throw new Error('Salary record not found') }
  if (cycle.status !== 'sent') { res.status(400); throw new Error('Salary is not in sent state') }

  cycle.status    = 'claimed'
  cycle.claimedAt = new Date()
  await cycle.save()

  // Notify admins
  try {
    const admins = await Admin.find().select('_id')
    const monthName = new Date(cycle.year, cycle.month - 1).toLocaleString('en-PK', { month: 'long', year: 'numeric' })
    const msg = `✅ ${cycle.staffName} has confirmed receipt of salary for ${monthName} (Rs.${cycle.finalAmount.toLocaleString()})`
    await Promise.all(
      admins.map(admin =>
        Notification.create({ recipient: admin._id, recipientModel: 'Admin', message: msg, type: 'salary' })
      )
    )
  } catch (e) { console.error('Claim notification error:', e.message) }

  res.json({ success: true, data: cycle })
})

// ─── Admin: Delete a salary cycle ─────────────────────────────────────────────
// DELETE /api/salary/:id
export const deleteSalaryCycle = asyncHandler(async (req, res) => {
  const cycle = await SalaryCycle.findByIdAndDelete(req.params.id)
  if (!cycle) { res.status(404); throw new Error('Salary record not found') }
  res.json({ success: true, message: 'Salary record deleted' })
})
