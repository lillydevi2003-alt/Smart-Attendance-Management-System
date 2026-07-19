const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Department, Class, Student, Subject, PeriodTime } = require('./models');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/attendance';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    seedData();
  })
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

async function seedData() {
  try {
    // 1. Seed periods
    const periodCount = await PeriodTime.countDocuments();
    if (periodCount === 0) {
      const defaults = [
        { period: 1, time_range: '8:00–8:50' },
        { period: 2, time_range: '8:50–9:40' },
        { period: 3, time_range: '9:50–10:40' },
        { period: 4, time_range: '10:40–11:30' },
        { period: 5, time_range: '11:30–12:20' },
        { period: 6, time_range: '1:10–2:00' },
        { period: 7, time_range: '2:00–2:50' },
        { period: 8, time_range: '2:50–3:40' }
      ];
      await PeriodTime.insertMany(defaults);
      console.log('✅ Period times seeded');
    }

    // 2. Seed Admin & Staff Users
    const adminUser = await User.findOne({ username: 'admin' });
    if (!adminUser) {
      const adminHash = bcrypt.hashSync('admin123', 10);
      const admin = await User.create({
        username: 'admin',
        password: adminHash,
        full_name: 'Administrator',
        role: 'admin'
      });

      // Seed departments
      const cseDept = await Department.create({ name: 'Computer Science Engineering', code: 'CSE' });
      const eceDept = await Department.create({ name: 'Electronics & Communication', code: 'ECE' });
      const mechDept = await Department.create({ name: 'Mechanical Engineering', code: 'MECH' });
      console.log('✅ Departments seeded');

      // Seed staff
      const staffHash = bcrypt.hashSync('staff123', 10);
      const drKumar = await User.create({ username: 'dr.kumar', password: staffHash, full_name: 'Dr. Ramesh Kumar', role: 'staff' });
      const profPriya = await User.create({ username: 'prof.priya', password: staffHash, full_name: 'Prof. Priya Devi', role: 'staff' });
      const mrRajan = await User.create({ username: 'mr.rajan', password: staffHash, full_name: 'Mr. Arjun Rajan', role: 'staff' });
      console.log('✅ Staff seeded');

      // Seed class
      const cseClass = await Class.create({
        name: 'III Year CSE',
        department_id: cseDept._id,
        semester: 5,
        section: 'A',
        incharge_id: drKumar._id
      });
      console.log('✅ Class seeded');

      // Seed subjects
      const subjects = [
        { name: 'Data Structures & Algorithms', code: 'CS301', class_id: cseClass._id, staff_id: drKumar._id },
        { name: 'Database Management Systems', code: 'CS302', class_id: cseClass._id, staff_id: drKumar._id },
        { name: 'Operating Systems', code: 'CS303', class_id: cseClass._id, staff_id: profPriya._id },
        { name: 'Computer Networks', code: 'CS304', class_id: cseClass._id, staff_id: mrRajan._id }
      ];
      await Subject.insertMany(subjects);
      console.log('✅ Subjects seeded');

      // Seed students
      const studentList = [
        { reg_no: '21CS001', name: 'Aisha Fatima', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS002', name: 'Ravi Shankar', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS003', name: 'Priya Lakshmi', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS004', name: 'Mohammed Zubair', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS005', name: 'Sneha Reddy', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS006', name: 'Karthik Raja', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS007', name: 'Divya Menon', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS008', name: 'Arjun Nair', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS009', name: 'Kavya Sharma', class_id: cseClass._id, created_by: drKumar._id },
        { reg_no: '21CS010', name: 'Bharath Kumar', class_id: cseClass._id, created_by: drKumar._id }
      ];
      await Student.insertMany(studentList);
      console.log('✅ Students seeded');
      console.log('✅ Database seeded with demo data');
    }
  } catch (err) {
    console.error('❌ Seeding Database Error:', err);
  }
}

module.exports = mongoose;
