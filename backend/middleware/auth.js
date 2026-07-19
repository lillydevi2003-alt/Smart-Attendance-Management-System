const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'attendance_secret_2024';

exports.authenticate = (req, res, next) => {
  let token = req.headers.authorization?.split(' ')[1];
  if (!token && req.query.token) {
    token = req.query.token;
  }
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
};

exports.staffOrAdmin = (req, res, next) => {
  if (!['admin','staff'].includes(req.user?.role)) return res.status(403).json({ error: 'Unauthorized' });
  next();
};
