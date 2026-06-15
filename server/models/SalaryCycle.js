import mongoose from 'mongoose'

const salaryCycleSchema = new mongoose.Schema(
  {
    recipientModel:{ type: String, required: true, enum: ['Staff', 'Admin'], default: 'Staff' },
    staff:         { type: mongoose.Schema.Types.ObjectId, refPath: 'recipientModel', required: true },
    staffName:     { type: String, default: '' },

    // Salary details
    amount:        { type: Number, required: true },         // Base salary for this cycle
    finalAmount:   { type: Number, default: 0 },            // After deductions
    deductions:    { type: Number, default: 0 },            // Total deducted amount
    deductionDays: { type: Number, default: 0 },            // How many days deducted
    deductionNote: { type: String, default: '' },           // Reason for deductions

    // Payment method
    salaryType: {
      type: String,
      enum: ['online', 'cash'],
      default: 'cash',
    },

    // Cycle period (month/year)
    month:   { type: Number, required: true },              // 1–12
    year:    { type: Number, required: true },

    // Status flow: pending → sent → claimed
    status: {
      type: String,
      enum: ['pending', 'sent', 'claimed'],
      default: 'pending',
    },

    sentAt:    { type: Date },   // When admin sent/released salary
    claimedAt: { type: Date },   // When staff confirmed receipt

    // Notes
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
)

// Unique constraint: one salary cycle per staff per month/year
salaryCycleSchema.index({ staff: 1, month: 1, year: 1 }, { unique: true })

export default mongoose.model('SalaryCycle', salaryCycleSchema, 'salary_cycles')
