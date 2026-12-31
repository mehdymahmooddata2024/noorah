const express = require('express');
const { requireAdmin } = require('../middleware/auth');
const { getSettings, checkSettings, saveSettings } = require('../settings');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Public: numbers and fees the storefront shows
router.get('/', asyncHandler(async (req, res) => res.json(await getSettings())));

router.put('/', requireAdmin, asyncHandler(async (req, res) => {
  const { values, error } = checkSettings(req.body);
  if (error) return res.status(400).json({ error });
  await saveSettings(values);
  res.json(await getSettings());
}));

module.exports = router;
