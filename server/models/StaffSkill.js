import mongoose from 'mongoose'

const skillItemSchema = new mongoose.Schema({
  skillName: { type: String, required: true, trim: true },
  level:     { type: String, enum: ['beginner', 'intermediate', 'expert'], default: 'beginner' }
}, { _id: false })

const staffSkillSchema = new mongoose.Schema(
  {
    staff:      { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true, unique: true },
    staffName:  { type: String, default: '' },         // readable staff name
    skillNames: [{ type: String }],                    // readable skill names (easy to view in Atlas)
    skills:     [skillItemSchema],                     // full detail: name + level
  },
  { timestamps: true }
)

export default mongoose.model('StaffSkill', staffSkillSchema, 'staff_skills')

