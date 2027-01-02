const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.post('/', asyncHandler(async (req, res) => {
  const { name, email, phone, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }
  await pool.query(
    'INSERT INTO contact_messages (name, email, phone, message) VALUES (?, ?, ?, ?)',
    [name, email || null, phone || null, message]
  );
  res.status(201).json({ ok: true });
}));

router.get('/', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
  res.json(rows);
}));

router.put('/:id/read', requireAdmin, asyncHandler(async (req, res) => {
  await pool.query('UPDATE contact_messages SET is_read = ? WHERE id = ?', [req.body.is_read ? 1 : 0, req.params.id]);
  res.json({ ok: true });
}));

router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM contact_messages WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
