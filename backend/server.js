require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '2mb' }));

// Initialize DB
require('./db');

// Routes
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/students',   require('./routes/students'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/classes',    require('./routes/classes'));
app.use('/api/reports',    require('./routes/reports'));

// Health
app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// 404
app.use((req, res) => res.status(404).json({ error: `Route ${req.path} not found` }));

app.listen(PORT, () => {
  console.log(`\n✅  Attendance API running → http://localhost:${PORT}`);
  console.log('   Login: admin / admin123   |   staff: dr.kumar / staff123\n');
});
