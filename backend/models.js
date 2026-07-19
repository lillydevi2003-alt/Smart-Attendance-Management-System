const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  username: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  full_name: { type: String, required: true },
  role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
  created_at: { type: Date, default: Date.now }
});

const DepartmentSchema = new Schema({
  name: { type: String, unique: true, required: true },
  code: { type: String, unique: true, required: true }
});

const ClassSchema = new Schema({
  name: { type: String, required: true },
  department_id: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
  semester: { type: Number, required: true },
  section: { type: String, default: 'A' },
  incharge_id: { type: Schema.Types.ObjectId, ref: 'User' }
});

const StudentSchema = new Schema({
  reg_no: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  class_id: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  email: { type: String },
  phone: { type: String },
  is_active: { type: Number, default: 1 }, // 1 = active, 0 = inactive
  created_at: { type: Date, default: Date.now },
  created_by: { type: Schema.Types.ObjectId, ref: 'User' }
});

const SubjectSchema = new Schema({
  name: { type: String, required: true },
  code: { type: String, required: true },
  class_id: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
  staff_id: { type: Schema.Types.ObjectId, ref: 'User' },
  total_periods: { type: Number, default: 0 }
});

const AttendanceSchema = new Schema({
  student_id: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
  subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  date: { type: String, required: true }, // Format: 'YYYY-MM-DD'
  period: { type: Number, required: true, min: 1, max: 8 },
  status: { type: String, enum: ['present', 'absent', 'late', 'od'], required: true },
  marked_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  marked_at: { type: Date, default: Date.now }
});

// Compound index to guarantee uniqueness of attendance per student, subject, date, and period
AttendanceSchema.index({ student_id: 1, subject_id: 1, date: 1, period: 1 }, { unique: true });

const AuditLogSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  table_name: { type: String },
  record_id: { type: String },
  details: { type: String },
  created_at: { type: Date, default: Date.now }
});

const PeriodTimeSchema = new Schema({
  period: { type: Number, unique: true, required: true },
  time_range: { type: String, required: true }
});

module.exports = {
  User: mongoose.model('User', UserSchema),
  Department: mongoose.model('Department', DepartmentSchema),
  Class: mongoose.model('Class', ClassSchema),
  Student: mongoose.model('Student', StudentSchema),
  Subject: mongoose.model('Subject', SubjectSchema),
  Attendance: mongoose.model('Attendance', AttendanceSchema),
  AuditLog: mongoose.model('AuditLog', AuditLogSchema),
  PeriodTime: mongoose.model('PeriodTime', PeriodTimeSchema)
};
