import mongoose from 'mongoose'

const serviceAssignmentSchema = new mongoose.Schema(
  {
    staff:       { type: mongoose.Schema.Types.ObjectId, ref: 'Staff',   required: true },
    staffName:   { type: String, default: '' },    // readable staff name in DB
    service:     { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, default: '' },    // readable service name in DB
    assignedAt:  { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export default mongoose.model('ServiceAssignment', serviceAssignmentSchema, 'service_assignments')
