const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
const MAX_VIDEO = 60 * 1024 * 1024;
const DAY = 24 * 60 * 60 * 1000;

const goodKey = (key) => /^[a-z0-9]{16,40}$/.test(String(key || ''));
// Unfinished uploads. The name starts with a dot, so the site never serves them.
const partFile = (key, ext) => path.join(UPLOADS, `.reel-${key}.${ext}`);
const cleanTitle = (title) => String(title || '').trim().slice(0, 80);

async function removeUpload(url) {
  if (url && url.startsWith('/uploads/')) await fs.unlink(path.join(UPLOADS, path.basename(url))).catch(() => {});
}

async function clearOldParts() {
  for (const name of await fs.readdir(UPLOADS).catch(() => [])) {
    if (!name.startsWith('.reel-')) continue;
    const file = path.join(UPLOADS, name);
    const stat = await fs.stat(file).catch(() => null);
    if (stat && Date.now() - stat.mtimeMs > DAY) await fs.unlink(file).catch(() => {});
  }
}

const ORDER = 'ORDER BY sort_order ASC, id DESC';

// Public: the reels on the site, in order
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT id, title, video_url, cover_url, is_wide, is_ai FROM reels WHERE is_active = 1 ${ORDER}`);
  res.json(rows);
}));

router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT * FROM reels ${ORDER}`);
  res.json(rows);
}));

// A video comes in small pieces, one after another, so a weak phone connection can carry on
// where it stopped. Answers with how much has arrived.
router.post('/upload/:key/video', requireAdmin, express.raw({ type: 'application/octet-stream', limit: '4mb' }), asyncHandler(async (req, res) => {
  const { key } = req.params;
  const offset = Number(req.query.offset);
  if (!goodKey(key) || !Number.isInteger(offset) || offset < 0 || !Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).json({ error: 'The upload did not arrive correctly. Please try again.' });
  }
  if (offset + req.body.length > MAX_VIDEO) return res.status(400).json({ error: 'The video is too big. The limit is 60 MB.' });

  await fs.mkdir(UPLOADS, { recursive: true });
  const file = partFile(key, 'mp4');
  if (offset === 0) {
    if (req.body.toString('latin1', 4, 8) !== 'ftyp') return res.status(400).json({ error: 'Please choose an MP4 or MOV video.' });
    await clearOldParts();
    await fs.writeFile(file, req.body);
    return res.json({ received: req.body.length });
  }
  const size = (await fs.stat(file).catch(() => ({ size: 0 }))).size;
  // A piece sent twice (its answer got lost) is written over itself, never added twice
  if (size < offset) return res.status(409).json({ error: 'A piece of the video is missing. Please try again.', received: size });
  const handle = await fs.open(file, 'r+');
  try {
    await handle.write(req.body, 0, req.body.length, offset);
  } finally {
    await handle.close();
  }
  res.json({ received: offset + req.body.length });
}));

router.post('/upload/:key/cover', requireAdmin, express.raw({ type: 'image/jpeg', limit: '2mb' }), asyncHandler(async (req, res) => {
  const b = req.body;
  if (!goodKey(req.params.key) || !Buffer.isBuffer(b) || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) {
    return res.status(400).json({ error: 'The cover picture did not arrive correctly. Please try again.' });
  }
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.writeFile(partFile(req.params.key, 'jpg'), b);
  res.json({ ok: true });
}));

// Puts an uploaded video and its cover on the site, first in the row
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const { key, size, is_wide, is_ai } = req.body;
  const title = cleanTitle(req.body.title);
  if (!title) return res.status(400).json({ error: 'Please write a title.' });
  if (!goodKey(key)) return res.status(400).json({ error: 'Please choose the video again.' });
  const video = await fs.stat(partFile(key, 'mp4')).catch(() => null);
  const cover = await fs.stat(partFile(key, 'jpg')).catch(() => null);
  if (!video || !cover || video.size !== Number(size)) return res.status(400).json({ error: 'The video did not arrive completely. Please try again.' });

  const name = `reel-${Date.now()}-${key.slice(0, 8)}`;
  await fs.rename(partFile(key, 'mp4'), path.join(UPLOADS, `${name}.mp4`));
  await fs.rename(partFile(key, 'jpg'), path.join(UPLOADS, `${name}.jpg`));
  const [[{ first }]] = await pool.query('SELECT COALESCE(MIN(sort_order), 1) AS first FROM reels');
  const [result] = await pool.query(
    'INSERT INTO reels (title, video_url, cover_url, is_wide, is_ai, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [title, `/uploads/${name}.mp4`, `/uploads/${name}.jpg`, is_wide ? 1 : 0, is_ai ? 1 : 0, first - 1]
  );
  res.status(201).json({ id: result.insertId });
}));

router.put('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const { is_ai, is_active } = req.body;
  const title = req.body.title === undefined ? null : cleanTitle(req.body.title);
  if (title === '') return res.status(400).json({ error: 'Please write a title.' });
  const flag = (v) => (v === undefined ? null : v ? 1 : 0);
  const [result] = await pool.query(
    'UPDATE reels SET title = COALESCE(?, title), is_ai = COALESCE(?, is_ai), is_active = COALESCE(?, is_active) WHERE id = ?',
    [title, flag(is_ai), flag(is_active), req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'This reel is no longer there.' });
  res.json({ ok: true });
}));

// One place earlier or later
router.post('/:id/move', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`SELECT id FROM reels ${ORDER}`);
  const ids = rows.map((r) => r.id);
  const from = ids.indexOf(Number(req.params.id));
  const to = from + (req.body.up ? -1 : 1);
  if (from < 0) return res.status(404).json({ error: 'This reel is no longer there.' });
  if (to >= 0 && to < ids.length) {
    [ids[from], ids[to]] = [ids[to], ids[from]];
    for (let i = 0; i < ids.length; i += 1) await pool.query('UPDATE reels SET sort_order = ? WHERE id = ?', [i + 1, ids[i]]);
  }
  res.json({ ok: true });
}));

router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT video_url, cover_url FROM reels WHERE id = ?', [req.params.id]);
  await pool.query('DELETE FROM reels WHERE id = ?', [req.params.id]);
  await removeUpload(rows[0]?.video_url);
  await removeUpload(rows[0]?.cover_url);
  res.json({ ok: true });
}));

module.exports = router;
