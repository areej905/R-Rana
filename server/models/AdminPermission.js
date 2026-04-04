import mongoose from 'mongoose'

const adminPermissionSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, unique: true },
    permissions: [{ type: String }],
  },
  { timestamps: true }
)

export default mongoose.model('AdminPermission', adminPermissionSchema, 'admin_permissions')
