import mongoose from 'mongoose'

const ORIGINAL_COLLECTIONS = [
  'admin_logs', 'admin_permissions', 'admins',
  'booking_status_logs', 'bookings',
  'customers', 'deals', 'expense_records',
  'inventory_categories', 'inventory_logs', 'inventory_products',
  'notifications', 'payments', 'payment_settings',
  'product_orders', 'receipts', 'reviews',
  'revenue_summary', 'salary_cycles',
  'service_assignments', 'service_categories', 'services',
  'staff', 'staff_attendance', 'staff_leaves',
  'staff_schedules', 'staff_skills',
  'Payment',
]

export const cleanupCollections = async () => {
  try {
    const db = mongoose.connection.db
    const existing = await db.listCollections().toArray()
    const existingNames = existing.map(c => c.name)

    // ✅ SAFE MODE: Only log unknown collections, never auto-drop
    // Dropping on startup was causing data loss when collection names drifted
    let unknown = 0
    for (const name of existingNames) {
      if (!ORIGINAL_COLLECTIONS.includes(name)) {
        console.log(`⚠️  Unknown collection found (not dropped): ${name}`)
        unknown++
      }
    }

    if (unknown === 0) {
      console.log('✅ Collection check: All collections are recognized.')
    } else {
      console.log(`ℹ️  Collection check: ${unknown} unrecognized collection(s) found (skipped — manual review required).`)
    }
  } catch (error) {
    console.error('❌ Collection check error:', error.message)
  }
}
