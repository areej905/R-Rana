import asyncHandler from 'express-async-handler'
import Staff from '../models/Staff.js'
import StaffLeave from '../models/StaffLeave.js'
import StaffAttendance from '../models/StaffAttendance.js'
import StaffSchedule from '../models/StaffSchedule.js'
import StaffSkill from '../models/StaffSkill.js'
import ServiceAssignment from '../models/ServiceAssignment.js'
import Booking from '../models/Booking.js'
import Notification from '../models/Notification.js'
import Admin from '../models/Admin.js'
import bcrypt from 'bcryptjs'
import { sendLeaveDecisionToStaff, sendStaffLeaveAlertToCustomer } from '../utils/emailService.js'

const ALL_TIME_SLOTS = [
  '10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM',
  '1:00 PM','1:30 PM','2:00 PM','2:30 PM','3:00 PM','3:30 PM',
  '4:00 PM','4:30 PM','5:00 PM','5:30 PM','6:00 PM','6:30 PM',
  '7:00 PM','7:30 PM','8:00 PM'
]

// Helper to convert "10:00 AM" or "13:00" to minutes from midnight
function timeToMins(tStr) {
  if (!tStr) return -1;
  const match = tStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!match) return -1;
  let h = parseInt(match[1], 10);
  let m = parseInt(match[2], 10);
  let ampm = match[3];
  if (ampm) {
    if (ampm.toUpperCase() === 'PM' && h < 12) h += 12;
    if (ampm.toUpperCase() === 'AM' && h === 12) h = 0;
  }
  return h * 60 + m;
}

// GET /api/staff/slots?staffId=xxx&date=2026-04-05
export const getStaffSlots = asyncHandler(async (req, res) => {
  const { staffId, date } = req.query
  if (!staffId || !date) { res.status(400); throw new Error('staffId and date are required') }

  const bookingDate = new Date(date)
  const dayNames    = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const dayOfWeek   = dayNames[bookingDate.getDay()]

  // Check staff exists
  const staffMember = await Staff.findById(staffId).select('name weeklyOffDay breakTime workingHours')
  if (!staffMember) { res.status(404); throw new Error('Staff not found') }

  // 1. Weekly off day
  if (staffMember.weeklyOffDay === dayOfWeek) {
    return res.json({ success: true, status: 'off', reason: `${staffMember.name} is off every ${dayOfWeek}`, freeSlots: [] })
  }

  // 2. Approved leave
  const leave = await StaffLeave.findOne({
    staff:    staffId,
    status:   'approved',
    fromDate: { $lte: bookingDate },
    toDate:   { $gte: bookingDate },
  })
  if (leave) {
    return res.json({
      success: true, status: 'leave',
      reason: `${staffMember.name} is on approved leave`,
      leaveFrom: leave.fromDate, leaveTo: leave.toDate,
      freeSlots: []
    })
  }

  // 3. Schedule OFF on this day
  const scheduleOff = await StaffSchedule.findOne({ staff: staffId, dayOfWeek, isOff: true })
  if (scheduleOff) {
    return res.json({ success: true, status: 'off', reason: `${staffMember.name} is scheduled off on ${dayOfWeek}`, freeSlots: [] })
  }

  // 4. Get booked slots for this date
  const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
  const dayEnd   = new Date(date); dayEnd.setHours(23, 59, 59, 999)

  const bookedOnDate = await Booking.find({
    preferredStaffName: staffMember.name,
    bookingDate: { $gte: dayStart, $lte: dayEnd },
    status: { $nin: ['cancelled', 'no-show'] },
  }).select('timeSlot')

  // Real bookings busy set (actual customer bookings only)
  const realBusySlots = new Set(bookedOnDate.map(b => b.timeSlot))
  const breakSlotsSet = new Set();

  // 4.3 Filter by working hours (Shift)
  let allowedBaseSlots = [...ALL_TIME_SLOTS];
  if (staffMember.workingHours) {
    const parts = staffMember.workingHours.split('-');
    if (parts.length === 2) {
      const wStart = timeToMins(parts[0].trim());
      const wEnd = timeToMins(parts[1].trim());
      if (wStart >= 0 && wEnd >= 0) {
        allowedBaseSlots = allowedBaseSlots.filter(s => {
          const sm = timeToMins(s);
          return sm >= wStart && sm < wEnd;
        });
      }
    }
  }

  // 4.5 Separate break slots from working slots (break slots are NOT bookable)
  if (staffMember.breakTime) {
    const parts = staffMember.breakTime.split('-');
    if (parts.length === 2) {
      const bStart = timeToMins(parts[0].trim());
      const bEnd = timeToMins(parts[1].trim());
      if (bStart >= 0 && bEnd >= 0) {
        allowedBaseSlots = allowedBaseSlots.filter(slot => {
          const sm = timeToMins(slot);
          if (sm >= bStart && sm < bEnd) {
            breakSlotsSet.add(slot);
            return false; // remove from bookable slots
          }
          return true;
        });
      }
    }
  }

  // freeSlots = bookable slots that are NOT already booked by a customer
  const freeSlots = allowedBaseSlots.filter(s => !realBusySlots.has(s))

  res.json({
    success: true,
    status: 'available',
    staffName: staffMember.name,
    busySlots: [...realBusySlots],   // only real customer bookings
    breakSlots: [...breakSlotsSet],  // only break time slots
    workingHoursSlots: allowedBaseSlots, // bookable slots (working hours - break)
    freeSlots,
    totalSlots: allowedBaseSlots.length,
  })
})

// ─── Staff CRUD ───────────────────────────────────────────────────────────────

export const getAllStaff = asyncHandler(async (req, res) => {
  const staff = await Staff.find().select('-password').populate('assignedServices', 'name')
  res.json({ success: true, data: staff })
})

// ─── Available Staff (Public — no auth needed) ────────────────────────────────
// GET /api/staff/available?date=2026-04-10&time=10:00 AM
export const getAvailableStaff = asyncHandler(async (req, res) => {
  const { date, time } = req.query

  if (!date || !time) {
    res.status(400)
    throw new Error('date and time query params are required')
  }

  // 1. Parse date → day of week
  const bookingDate = new Date(date)
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayOfWeek = dayNames[bookingDate.getDay()]

  // 2. All staff
  const allStaff = await Staff.find().select('-password')

  // 3. Scheduled OFF on this day
  const offSchedules = await StaffSchedule.find({ dayOfWeek, isOff: true })
  const offStaffIds  = new Set(offSchedules.map(s => s.staff.toString()))

  // 4. Approved leave covering this date — keep the leave info for the response
  const onLeaveRecords = await StaffLeave.find({
    status:   'approved',
    fromDate: { $lte: bookingDate },
    toDate:   { $gte: bookingDate },
  }).populate('staff', 'name email skills')

  const onLeaveMap = {}           // staffId → leave record
  onLeaveRecords.forEach(l => {
    onLeaveMap[l.staff._id.toString()] = l
  })
  const onLeaveIds = new Set(Object.keys(onLeaveMap))

  // 5. Busy bookings (has assignedStaff)
  const busyBookings = await Booking.find({
    bookingDate: {
      $gte: new Date(new Date(date).setHours(0, 0, 0, 0)),
      $lte: new Date(new Date(date).setHours(23, 59, 59, 999)),
    },
    timeSlot:     time,
    assignedStaff: { $exists: true, $ne: null },
    status:        { $nin: ['cancelled', 'no-show'] },
  })
  const busyStaffIds = new Set(busyBookings.map(b => b.assignedStaff?.toString()).filter(Boolean))

  const unavailableIds = new Set([...offStaffIds, ...onLeaveIds, ...busyStaffIds])

  // 5.5 Check if requested time overlaps with break time
  const reqMins = timeToMins(time);
  allStaff.forEach(s => {
    if (s.breakTime && reqMins >= 0) {
      const parts = s.breakTime.split('-');
      if (parts.length === 2) {
        const bStart = timeToMins(parts[0].trim());
        const bEnd = timeToMins(parts[1].trim());
        if (reqMins >= bStart && reqMins < bEnd) {
          unavailableIds.add(s._id.toString());
        }
      }
    }
  });


  // 6. Split into available vs on-leave (customer-visible)
  const availableStaff = []
  const onLeaveStaff   = []

  allStaff.forEach(s => {
    const id = s._id.toString()
    if (onLeaveIds.has(id)) {
      const leaveRecord = onLeaveMap[id]
      onLeaveStaff.push({
        ...s.toObject(),
        leaveFrom: leaveRecord?.fromDate,
        leaveTo:   leaveRecord?.toDate,
        leaveReason: leaveRecord?.reason,
      })
    } else if (!unavailableIds.has(id)) {
      availableStaff.push(s)
    }
    // staff on schedule-off day are simply hidden (not shown to customer)
  })

  res.json({ success: true, data: availableStaff, onLeaveStaff, dayOfWeek })
})

export const getStaffById = asyncHandler(async (req, res) => {
  // /me route: use the logged-in user's own ID
  const id = req.params.id === 'me' ? req.user._id : req.params.id
  const staff = await Staff.findById(id).select('-password').populate('assignedServices', 'name price')
  if (!staff) { res.status(404); throw new Error('Staff not found') }
  res.json({ success: true, data: staff })
})

export const createStaff = asyncHandler(async (req, res) => {
  const exists = await Staff.findOne({ email: req.body.email })
  if (exists) { res.status(400); throw new Error('Staff with this email already exists') }
  const staff = await Staff.create(req.body)
  // Return without password field
  const staffObj = staff.toObject()
  delete staffObj.password
  res.status(201).json({ success: true, data: staffObj })
})

export const updateStaff = asyncHandler(async (req, res) => {
  const staff = await Staff.findById(req.params.id)
  if (!staff) { res.status(404); throw new Error('Staff not found') }

  const { name, email, phone, skills, assignedServices, workingHours,
          breakTime, commissionPercent, role, password,
          salary, salaryType, weeklyOffDay } = req.body

  if (name !== undefined) staff.name = name
  if (email !== undefined) staff.email = email
  if (phone !== undefined) staff.phone = phone
  if (skills !== undefined) staff.skills = skills
  if (assignedServices !== undefined) staff.assignedServices = assignedServices
  if (workingHours !== undefined) staff.workingHours = workingHours
  if (breakTime !== undefined) staff.breakTime = breakTime
  if (commissionPercent !== undefined) staff.commissionPercent = commissionPercent
  if (role !== undefined) staff.role = role
  if (salary !== undefined) staff.salary = salary
  if (salaryType !== undefined) staff.salaryType = salaryType
  if (weeklyOffDay !== undefined) staff.weeklyOffDay = weeklyOffDay
  // Only update password if explicitly provided (pre-save hook will hash it)
  if (password && password.trim() !== '') staff.password = password

  await staff.save()
  const staffObj = staff.toObject()
  delete staffObj.password
  res.json({ success: true, data: staffObj })
})

export const deleteStaff = asyncHandler(async (req, res) => {
  const staff = await Staff.findByIdAndDelete(req.params.id)
  if (!staff) { res.status(404); throw new Error('Staff not found') }
  res.json({ success: true, message: 'Staff deleted' })
})

// ─── Admin: Reset Staff Password ──────────────────────────────────────────────
// PUT /api/staff/:id/reset-password
export const resetStaffPassword = asyncHandler(async (req, res) => {
  const { newPassword } = req.body
  if (!newPassword || newPassword.trim().length < 6) {
    res.status(400); throw new Error('Password must be at least 6 characters')
  }
  const staff = await Staff.findById(req.params.id)
  if (!staff) { res.status(404); throw new Error('Staff not found') }

  const salt = await bcrypt.genSalt(10)
  staff.password = await bcrypt.hash(newPassword, salt)
  
  // Use updateOne to bypass full validation of other fields if old data is missing fields
  await Staff.updateOne({ _id: staff._id }, { $set: { password: staff.password } })

  // In-app notification to staff
  try {
    await Notification.create({
      recipient: staff._id,
      recipientModel: 'Staff',
      message: `🔑 Your account password has been reset by the admin. Please use your new password to login.`,
      type: 'system',
    })
  } catch (e) { console.error('Reset password notification error:', e.message) }

  res.json({ success: true, message: `Password reset successfully for ${staff.name}` })
})

// ─── Leave ────────────────────────────────────────────────────────────────────

// All leaves — admin only
export const getLeaves = asyncHandler(async (req, res) => {
  const leaves = await StaffLeave.find().populate('staff', 'name email')
  res.json({ success: true, data: leaves })
})

// My own leaves — logged-in staff only
export const getMyLeaves = asyncHandler(async (req, res) => {
  const leaves = await StaffLeave.find({ staff: req.user._id }).sort({ createdAt: -1 })
  res.json({ success: true, data: leaves })
})

export const applyLeave = asyncHandler(async (req, res) => {
  const staffId = req.user._id

  // Fetch staff name to store in document (readable in DB)
  const staffMember = await Staff.findById(staffId).select('name')

  const leave = await StaffLeave.create({
    staff:     staffId,
    staffName: staffMember?.name || '',
    fromDate:  req.body.fromDate,
    toDate:    req.body.toDate,
    reason:    req.body.reason,
  })

  // Notify all admins
  try {
    const admins = await Admin.find().select('_id')
    const msg = `📋 Leave request from ${staffMember?.name || 'A staff member'} (${new Date(req.body.fromDate).toDateString()} – ${new Date(req.body.toDate).toDateString()})`
    await Promise.all(
      admins.map(admin =>
        Notification.create({ recipient: admin._id, recipientModel: 'Admin', message: msg, type: 'leave' })
      )
    )
  } catch (notifErr) {
    console.error('Leave apply notification error:', notifErr.message)
  }

  res.status(201).json({ success: true, data: leave })
})

export const updateLeaveStatus = asyncHandler(async (req, res) => {
  const leave = await StaffLeave.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, reviewedAt: new Date() },
    { new: true }
  ).populate('staff', 'name email')

  if (!leave) { res.status(404); throw new Error('Leave record not found') }

  const staffMember = leave.staff
  const { status, fromDate, toDate, reason } = leave

  // 1. In-app notification → Staff member
  try {
    const statusLabel = status === 'approved' ? 'approved ✅' : 'rejected ❌'
    await Notification.create({
      recipient: staffMember._id,
      recipientModel: 'Staff',
      message: `Your leave request (${new Date(fromDate).toDateString()} – ${new Date(toDate).toDateString()}) has been ${statusLabel} by the admin.`,
      type: 'leave',
    })
  } catch (notifErr) {
    console.error('Staff notification error:', notifErr.message)
  }

  // 2. Email → Staff member
  try {
    if (staffMember.email) {
      await sendLeaveDecisionToStaff({
        staffEmail: staffMember.email,
        staffName: staffMember.name,
        status,
        fromDate,
        toDate,
        reason,
      })
    }
  } catch (emailErr) {
    console.error('Staff leave email error:', emailErr.message)
  }

  // 3. If APPROVED → find affected future bookings & notify customers
  if (status === 'approved') {
    try {
      const leaveFrom = new Date(fromDate)
      const leaveTo = new Date(toDate)
      leaveFrom.setHours(0, 0, 0, 0)
      leaveTo.setHours(23, 59, 59, 999)

      // Find bookings that fall within leave period & customer chose this staff
      const affectedBookings = await Booking.find({
        bookingDate: { $gte: leaveFrom, $lte: leaveTo },
        preferredStaffName: staffMember.name,
        status: { $nin: ['cancelled', 'no-show', 'completed'] },
        email: { $exists: true, $ne: '' },
      })

      await Promise.all(
        affectedBookings.map(b =>
          sendStaffLeaveAlertToCustomer({
            customerEmail: b.email,
            customerName: b.customerName,
            staffName: staffMember.name,
            bookingDate: b.bookingDate,
            timeSlot: b.timeSlot,
            bookingId: b.bookingId,
          }).catch(e => console.error('Customer leave alert error:', e.message))
        )
      )

      console.log(`Notified ${affectedBookings.length} customer(s) about ${staffMember.name}'s leave`)
    } catch (custErr) {
      console.error('Customer leave notification error:', custErr.message)
    }
  }

  res.json({ success: true, data: leave })
})

// ─── Staff: Request early leave cancellation ──────────────────────────────────
// PUT /api/staff/leaves/:id/cancel-request
export const requestLeaveCancel = asyncHandler(async (req, res) => {
  const leave = await StaffLeave.findOne({ _id: req.params.id, staff: req.user._id })
  if (!leave) { res.status(404); throw new Error('Leave record not found') }
  if (leave.status !== 'approved') { res.status(400); throw new Error('Only approved leaves can be cancelled') }

  leave.cancellationRequested = true
  leave.cancelReason = req.body.cancelReason || 'Staff returned early'
  await leave.save()

  // Notify all admins
  try {
    const staffMember = await Staff.findById(req.user._id).select('name')
    const admins = await Admin.find().select('_id')
    await Promise.all(
      admins.map(admin =>
        Notification.create({
          recipient: admin._id,
          recipientModel: 'Admin',
          message: `🔔 ${staffMember?.name || 'A staff member'} has returned to work early and requested to end their leave. Please confirm.`,
          type: 'leave',
        })
      )
    )
  } catch (e) { console.error('Cancel request notification error:', e.message) }

  res.json({ success: true, message: 'Cancellation request sent to admin', data: leave })
})

// ─── Admin: Confirm leave cancellation (staff is back) ───────────────────────
// PUT /api/staff/leaves/:id/cancel-confirm
export const confirmLeaveCancel = asyncHandler(async (req, res) => {
  const leave = await StaffLeave.findByIdAndUpdate(
    req.params.id,
    {
      status: 'cancelled',
      cancellationRequested: false,
      cancelledAt: new Date(),
    },
    { new: true }
  ).populate('staff', 'name email')

  if (!leave) { res.status(404); throw new Error('Leave record not found') }

  // Notify staff: you are back online
  try {
    await Notification.create({
      recipient: leave.staff._id,
      recipientModel: 'Staff',
      message: `✅ Your leave has been ended early by admin. You are now AVAILABLE again for bookings!`,
      type: 'leave',
    })
  } catch (e) { console.error('Confirm cancel notification error:', e.message) }

  res.json({ success: true, message: 'Leave cancelled — staff is now available', data: leave })
})

// ─── Attendance ───────────────────────────────────────────────────────────────

export const getAttendance = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.staffId) filter.staff = req.query.staffId
  if (req.query.date) {
    const d = new Date(req.query.date)
    filter.date = {
      $gte: new Date(d.setHours(0, 0, 0, 0)),
      $lte: new Date(d.setHours(23, 59, 59, 999))
    }
  }
  const records = await StaffAttendance.find(filter)
    .populate('staff', 'name')
    .sort({ date: -1 })
  res.json({ success: true, data: records })
})

export const markAttendance = asyncHandler(async (req, res) => {
  const { staff, date, status } = req.body
  if (!staff || !date || !status) {
    res.status(400); throw new Error('staff, date and status are required')
  }

  const now = new Date()
  const timeStr = now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })

  const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
  const dayEnd   = new Date(date); dayEnd.setHours(23, 59, 59, 999)

  // Check if record already exists
  const existing = await StaffAttendance.findOne({ staff, date: { $gte: dayStart, $lte: dayEnd } })

  let updateFields = { staff, date: new Date(date), status }

  if (status === 'absent') {
    // Absent — clear both times
    updateFields.checkIn  = ''
    updateFields.checkOut = ''
  } else {
    // Present or Late — set checkIn only if not already set
    if (!existing || !existing.checkIn) {
      updateFields.checkIn = timeStr
    }
    // Preserve existing checkOut if any
    if (existing?.checkOut) {
      updateFields.checkOut = existing.checkOut
    }
  }

  const record = await StaffAttendance.findOneAndUpdate(
    { staff, date: { $gte: dayStart, $lte: dayEnd } },
    updateFields,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
  res.json({ success: true, data: record })
})

// POST /api/staff/attendance/checkout — mark check-out time
export const markCheckOut = asyncHandler(async (req, res) => {
  const { staff, date } = req.body
  if (!staff || !date) { res.status(400); throw new Error('staff and date are required') }

  const now = new Date()
  const timeStr = now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })

  const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
  const dayEnd   = new Date(date); dayEnd.setHours(23, 59, 59, 999)

  const record = await StaffAttendance.findOneAndUpdate(
    { staff, date: { $gte: dayStart, $lte: dayEnd } },
    { checkOut: timeStr },
    { new: true }
  )
  if (!record) { res.status(404); throw new Error('No attendance record found for this staff today') }
  res.json({ success: true, data: record })
})

// ─── Schedule ─────────────────────────────────────────────────────────────────

export const getSchedule = asyncHandler(async (req, res) => {
  const filter = req.query.staffId ? { staff: req.query.staffId } : {}
  const schedule = await StaffSchedule.find(filter).populate('staff', 'name')
  res.json({ success: true, data: schedule })
})

export const setSchedule = asyncHandler(async (req, res) => {
  const schedule = await StaffSchedule.create(req.body)
  res.status(201).json({ success: true, data: schedule })
})

// ─── Skills ───────────────────────────────────────────────────────────────────

export const getSkills = asyncHandler(async (req, res) => {
  const filter = req.query.staffId ? { staff: req.query.staffId } : {}
  const skills = await StaffSkill.find(filter).populate('staff', 'name')
  res.json({ success: true, data: skills })
})

// Upsert all skills for a staff in ONE document
export const addSkill = asyncHandler(async (req, res) => {
  const { staff, staffName, skills } = req.body
  if (!staff || !skills) { res.status(400); throw new Error('staff and skills required') }

  const skillNames = skills.map(s => s.skillName).filter(Boolean)

  const record = await StaffSkill.findOneAndUpdate(
    { staff },
    { staff, staffName: staffName || '', skillNames, skills },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
  res.status(201).json({ success: true, data: record })
})


// DELETE skill document for a specific staff
export const deleteSkillsByStaff = asyncHandler(async (req, res) => {
  await StaffSkill.deleteOne({ staff: req.params.staffId })
  res.json({ success: true, message: 'Skills cleared' })
})

// ─── Service Assignments ──────────────────────────────────────────────────────

export const getAssignments = asyncHandler(async (req, res) => {
  const assignments = await ServiceAssignment.find()
    .populate('staff', 'name')
    .populate('service', 'name')
  res.json({ success: true, data: assignments })
})

export const assignService = asyncHandler(async (req, res) => {
  const { staff: staffId, service: serviceId } = req.body
  if (!staffId || !serviceId) {
    res.status(400); throw new Error('staff and service are required')
  }

  // Fetch names for readable storage in DB
  const [staffMember, serviceDoc] = await Promise.all([
    Staff.findById(staffId).select('name'),
    (await import('../models/Service.js')).default.findById(serviceId).select('name')
  ])

  const assignment = await ServiceAssignment.create({
    staff:       staffId,
    staffName:   staffMember?.name  || '',
    service:     serviceId,
    serviceName: serviceDoc?.name   || '',
    assignedAt:  new Date()
  })
  const populated = await assignment.populate([
    { path: 'staff',   select: 'name' },
    { path: 'service', select: 'name price' }
  ])
  res.status(201).json({ success: true, data: populated })
})
