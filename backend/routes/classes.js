const router = require('express').Router();
const { Class, Subject, Department, Student, PeriodTime, Attendance } = require('../models');
const { authenticate, adminOnly, staffOrAdmin } = require('../middleware/auth');

// GET all classes
router.get('/', authenticate, async (req, res) => {
  try {
    const classes = await Class.find()
      .populate('department_id')
      .populate('incharge_id');

    const result = [];
    for (const c of classes) {
      const student_count = await Student.countDocuments({ class_id: c._id, is_active: 1 });
      result.push({
        id: c._id,
        name: c.name,
        department_id: c.department_id?._id,
        dept_name: c.department_id?.name || '',
        dept_code: c.department_id?.code || '',
        semester: c.semester,
        section: c.section,
        incharge_id: c.incharge_id?._id,
        incharge_name: c.incharge_id?.full_name || '',
        student_count
      });
    }

    // Sort by department name, then semester
    result.sort((x, y) => {
      const deptCompare = x.dept_name.localeCompare(y.dept_name);
      if (deptCompare !== 0) return deptCompare;
      return x.semester - y.semester;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all subjects (meta)
router.get('/meta/subjects', authenticate, async (req, res) => {
  try {
    const subjects = await Subject.find()
      .populate({
        path: 'class_id',
        populate: { path: 'department_id' }
      })
      .populate('staff_id');

    const result = subjects.map(sub => ({
      id: sub._id,
      name: sub.name,
      code: sub.code,
      class_id: sub.class_id?._id,
      class_name: sub.class_id?.name || '',
      department_id: sub.class_id?.department_id?._id,
      semester: sub.class_id?.semester,
      staff_id: sub.staff_id?._id,
      staff_name: sub.staff_id?.full_name || '',
      total_periods: sub.total_periods || 0
    }));

    // Sort by class name, then subject name
    result.sort((x, y) => {
      const classCompare = x.class_name.localeCompare(y.class_name);
      if (classCompare !== 0) return classCompare;
      return x.name.localeCompare(y.name);
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET subjects for a class
router.get('/:class_id/subjects', authenticate, async (req, res) => {
  try {
    const subjects = await Subject.find({ class_id: req.params.class_id })
      .populate('staff_id')
      .sort({ name: 1 });

    const result = subjects.map(sub => ({
      id: sub._id,
      name: sub.name,
      code: sub.code,
      class_id: sub.class_id,
      staff_id: sub.staff_id?._id,
      staff_name: sub.staff_id?.full_name || '',
      total_periods: sub.total_periods || 0
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create class (admin or staff)
router.post('/', authenticate, staffOrAdmin, async (req, res) => {
  const { name, department_id, semester, section, incharge_id } = req.body;
  if (!name || !department_id || !semester || !section || !incharge_id) {
    return res.status(400).json({ error: 'All fields required' });
  }
  try {
    const newClass = await Class.create({
      name, department_id, semester, section, incharge_id
    });
    res.status(201).json({ id: newClass._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create subject (admin or staff)
router.post('/subjects', authenticate, staffOrAdmin, async (req, res) => {
  const { name, code, class_id, staff_id, sections } = req.body;
  if (!name || !code) {
    return res.status(400).json({ error: 'Name and Code are required' });
  }
  try {
    if (sections && Array.isArray(sections)) {
      const docs = sections.map(s => ({
        name,
        code: code.toUpperCase(),
        class_id: s.class_id,
        staff_id: s.staff_id
      }));
      await Subject.insertMany(docs);
      return res.status(201).json({ message: 'Subjects created for all sections' });
    } else {
      if (!class_id || !staff_id) return res.status(400).json({ error: 'Class and Teacher are required' });
      const newSub = await Subject.create({
        name,
        code: code.toUpperCase(),
        class_id,
        staff_id
      });
      return res.status(201).json({ id: newSub._id });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update subject (admin or staff)
router.put('/subjects/:id', authenticate, staffOrAdmin, async (req, res) => {
  const { name, code, class_id, staff_id } = req.body;
  if (!name || !code || !class_id || !staff_id) {
    return res.status(400).json({ error: 'All fields required' });
  }
  try {
    const sub = await Subject.findByIdAndUpdate(req.params.id, {
      name,
      code: code.toUpperCase(),
      class_id,
      staff_id
    });
    if (!sub) return res.status(404).json({ error: 'Subject not found' });
    res.json({ message: 'Subject updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET period times
router.get('/meta/periods', authenticate, async (req, res) => {
  try {
    const periods = await PeriodTime.find().sort({ period: 1 });
    const result = periods.map(p => ({
      id: p._id,
      period: p.period,
      time_range: p.time_range
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update period time (admin only)
router.put('/meta/periods/:period', authenticate, adminOnly, async (req, res) => {
  const { time_range } = req.body;
  if (!time_range) return res.status(400).json({ error: 'time_range required' });
  try {
    const p = await PeriodTime.findOneAndUpdate(
      { period: parseInt(req.params.period) },
      { time_range },
      { new: true }
    );
    if (!p) return res.status(404).json({ error: 'Period not found' });
    res.json({ message: 'Period time updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET departments
router.get('/meta/departments', authenticate, async (req, res) => {
  try {
    const depts = await Department.find().sort({ name: 1 });
    const result = depts.map(d => ({
      id: d._id,
      name: d.name,
      code: d.code
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update department (admin only)
router.put('/meta/departments/:id', authenticate, adminOnly, async (req, res) => {
  const { name, code } = req.body;
  if (!name || !code) return res.status(400).json({ error: 'Name and Code are required' });
  try {
    const d = await Department.findByIdAndUpdate(req.params.id, { name, code });
    if (!d) return res.status(404).json({ error: 'Department not found' });
    res.json({ message: 'Department updated' });
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate') || err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Department name or code already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST create department (admin only)
router.post('/meta/departments', authenticate, adminOnly, async (req, res) => {
  const { name, code } = req.body;
  if (!name || !code) return res.status(400).json({ error: 'Name and Code are required' });
  try {
    const newDept = await Department.create({ name, code: code.toUpperCase() });
    res.status(201).json({ id: newDept._id, name, code: code.toUpperCase() });
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate') || err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Department name or code already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE department (admin only)
router.delete('/meta/departments/:id', authenticate, adminOnly, async (req, res) => {
  const deptId = req.params.id;
  try {
    // Find all classes in this department
    const classes = await Class.find({ department_id: deptId });
    const classIds = classes.map(c => c._id);

    if (classIds.length > 0) {
      // Find subjects in these classes
      const subjects = await Subject.find({ class_id: { $in: classIds } });
      const subjectIds = subjects.map(s => s._id);

      // Find students in these classes
      const students = await Student.find({ class_id: { $in: classIds } });
      const studentIds = students.map(s => s._id);

      // 1. Delete attendance for subjects in this department's classes
      if (subjectIds.length > 0) {
        await Attendance.deleteMany({ subject_id: { $in: subjectIds } });
      }

      // 2. Delete attendance for students in this department's classes
      if (studentIds.length > 0) {
        await Attendance.deleteMany({ student_id: { $in: studentIds } });
      }

      // 3. Delete subjects
      await Subject.deleteMany({ class_id: { $in: classIds } });

      // 4. Delete students
      await Student.deleteMany({ class_id: { $in: classIds } });

      // 5. Delete classes
      await Class.deleteMany({ department_id: deptId });
    }

    // 6. Delete department itself
    await Department.findByIdAndDelete(deptId);
    res.json({ message: 'Department and all associated data deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update class (admin only)
router.put('/:id', authenticate, adminOnly, async (req, res) => {
  const { name, department_id, semester, section, incharge_id } = req.body;
  if (!name || !department_id || !semester || !section || !incharge_id) {
    return res.status(400).json({ error: 'All fields required' });
  }
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, {
      name,
      department_id,
      semester: parseInt(semester),
      section,
      incharge_id
    });
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    res.json({ message: 'Class updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE class (admin only)
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  const classId = req.params.id;
  try {
    // Find subjects in this class
    const subjects = await Subject.find({ class_id: classId });
    const subjectIds = subjects.map(s => s._id);

    // Find students in this class
    const students = await Student.find({ class_id: classId });
    const studentIds = students.map(s => s._id);

    // 1. Delete attendance records for subjects belonging to this class
    if (subjectIds.length > 0) {
      await Attendance.deleteMany({ subject_id: { $in: subjectIds } });
    }

    // 2. Delete attendance records for students belonging to this class
    if (studentIds.length > 0) {
      await Attendance.deleteMany({ student_id: { $in: studentIds } });
    }

    // 3. Delete subjects in this class
    await Subject.deleteMany({ class_id: classId });

    // 4. Delete students in this class
    await Student.deleteMany({ class_id: classId });

    // 5. Delete the class itself
    await Class.findByIdAndDelete(classId);
    res.json({ message: 'Class and all associated data deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE subject (admin only)
router.delete('/subjects/:id', authenticate, adminOnly, async (req, res) => {
  const subjId = req.params.id;
  try {
    // Delete attendance records for this subject
    await Attendance.deleteMany({ subject_id: subjId });
    // Delete subject
    await Subject.findByIdAndDelete(subjId);
    res.json({ message: 'Subject deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


