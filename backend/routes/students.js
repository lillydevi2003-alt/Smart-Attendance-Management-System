const router = require('express').Router();
const { Student, Class, AuditLog } = require('../models');
const { authenticate, adminOnly, staffOrAdmin } = require('../middleware/auth');

// GET all students
router.get('/', authenticate, async (req, res) => {
  const { class_id } = req.query;
  try {
    let filter = { is_active: 1 };
    
    if (req.user.role === 'staff') {
      const cls = await Class.findOne({ incharge_id: req.user.id });
      if (cls) {
        filter.class_id = cls._id;
      } else {
        return res.json([]);
      }
    } else if (class_id) {
      filter.class_id = class_id;
    }

    const students = await Student.find(filter)
      .populate({
        path: 'class_id',
        populate: { path: 'department_id' }
      })
      .populate('created_by')
      .sort({ reg_no: 1 });

    const result = students.map(s => ({
      id: s._id,
      reg_no: s.reg_no,
      name: s.name,
      class_id: s.class_id?._id,
      class_name: s.class_id?.name || '',
      dept_name: s.class_id?.department_id?.name || '',
      email: s.email,
      phone: s.phone,
      is_active: s.is_active,
      added_by: s.created_by?.full_name || '',
      created_at: s.created_at
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add student (staff = their class, admin = any class)
router.post('/', authenticate, staffOrAdmin, async (req, res) => {
  const { reg_no, name, class_id, email, phone } = req.body;
  if (!reg_no || !name || !class_id) return res.status(400).json({ error: 'reg_no, name, class_id required' });
  try {
    const student = await Student.create({
      reg_no: reg_no.toUpperCase(),
      name,
      class_id,
      email: email || null,
      phone: phone || null,
      created_by: req.user.id
    });
    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE',
      table_name: 'students',
      record_id: student._id.toString(),
      details: `Added: ${name} (${reg_no})`
    });
    res.status(201).json({ id: student._id, reg_no, name, class_id });
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate')) {
      return res.status(409).json({ error: 'Registration number already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT update student (admin only)
router.put('/:id', authenticate, adminOnly, async (req, res) => {
  const { reg_no, name, class_id, email, phone } = req.body;
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, {
      reg_no, name, class_id, email, phone
    }, { new: true });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    
    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE',
      table_name: 'students',
      record_id: req.params.id,
      details: `Updated: ${name}`
    });
    res.json({ message: 'Student updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE student (admin only)
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    
    student.is_active = 0;
    await student.save();
    
    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE',
      table_name: 'students',
      record_id: req.params.id,
      details: `Removed: ${student.name} (${student.reg_no})`
    });
    res.json({ message: 'Student removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
