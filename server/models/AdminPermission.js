import mongoose from 'mongoose'

const adminPermissionSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, unique: true },
    adminName: { type: String, default: '' },   // readable name in DB

    // Module-level access flags
    canManageBookings:   { type: Boolean, default: true },
    canManageStaff:      { type: Boolean, default: true },
    canManageServices:   { type: Boolean, default: true },
    canManageInventory:  { type: Boolean, default: true },
    canManagePayments:   { type: Boolean, default: true },
    canManageSalary:     { type: Boolean, default: true },
    canManageDeals:      { type: Boolean, default: true },
    canViewReports:      { type: Boolean, default: true },
    canManageSettings:   { type: Boolean, default: true },
    canManageCustomers:  { type: Boolean, default: true },
    canManageOrders:     { type: Boolean, default: true },
  },
  { timestamps: true }
)

export default mongoose.model('AdminPermission', adminPermissionSchema, 'admin_permissions')
