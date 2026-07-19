const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, AuditLog } = require('../models');
const { authenticate, adminOnly, staffOrAdmin } = require('../middleware/auth');
const JWT_SECRET = process.env.JWT_SECRET || 'attendance_secret_2024';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id, username: user.username, role: user.role, name: user.full_name }, JWT_SECRET, { expiresIn: '10h' });
    res.json({ token, user: { id: user._id, username: user.username, role: user.role, name: user.full_name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('username full_name role');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user._id, username: user.username, full_name: user.full_name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/staff  (admin only)
router.post('/staff', authenticate, adminOnly, async (req, res) => {
  const { username, password, full_name } = req.body;
  if (!username || !password || !full_name) return res.status(400).json({ error: 'All fields required' });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const user = await User.create({ username, password: hash, full_name, role: 'staff' });
    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE',
      table_name: 'users',
      record_id: user._id.toString(),
      details: `Added staff: ${full_name}`
    });
    res.status(201).json({ id: user._id, username, full_name, role: 'staff' });
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate')) {
      return res.status(409).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/staff  (admin or staff)
router.get('/staff', authenticate, staffOrAdmin, async (req, res) => {
  try {
    const staff = await User.find({}).sort({ full_name: 1 });
    res.json(staff.map(u => ({
      id: u._id,
      username: u.username,
      full_name: u.full_name,
      role: u.role,
      created_at: u.created_at
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/staff/:id  (admin only)
router.put('/staff/:id', authenticate, adminOnly, async (req, res) => {
  const { username, password, full_name } = req.body;
  if (!username || !full_name) return res.status(400).json({ error: 'Username and Full Name are required' });
  try {
    const updateData = { username, full_name };
    if (password) {
      updateData.password = bcrypt.hashSync(password, 10);
    }
    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!user) return res.status(404).json({ error: 'Staff not found' });
    
    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE',
      table_name: 'users',
      record_id: req.params.id,
      details: `Updated staff: ${full_name}`
    });
    res.json({ message: 'Staff updated successfully' });
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate') || err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/auth/staff/:id  (admin only)
router.delete('/staff/:id', authenticate, adminOnly, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'Staff not found' });
    
    await User.findByIdAndDelete(req.params.id);
    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE',
      table_name: 'users',
      record_id: req.params.id,
      details: `Removed staff: ${user.full_name}`
    });
    res.json({ message: 'Staff removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
