import mongoose from 'mongoose'

const expenseRecordSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
)

export default mongoose.model('ExpenseRecord', expenseRecordSchema, 'expense_records')
