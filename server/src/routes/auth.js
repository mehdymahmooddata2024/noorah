const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const [rows] = await pool.query('SELECT * FROM admin_users WHERE username = ?', [username]);
  const admin = rows[0];
  if (!admin) return res.status(401).json({ error: 'Invalid credentials.' });

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });

  const token = jwt.sign({ id: admin.id, username: admin.username }, process.env.JWT_SECRET, {
    expiresIn: '12h'
  });

  res.json({ token, username: admin.username });
}));

router.post('/password', requireAdmin, asyncHandler(async (req, res) => {
  const current = String(req.body.current || '');
  const next = String(req.body.next || '');
  if (next.length < 10) return res.status(400).json({ error: 'The new password needs at least 10 characters.' });

  const [rows] = await pool.query('SELECT * FROM admin_users WHERE id = ?', [req.admin.id]);
  if (!rows[0] || !(await bcrypt.compare(current, rows[0].password_hash))) {
    return res.status(400).json({ error: 'Your current password is wrong.' });
  }
  await pool.query('UPDATE admin_users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(next, 10), req.admin.id]);
  res.json({ ok: true });
}));

module.exports = router;
