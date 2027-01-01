const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { isCounted, lockSize, writeLog } = require('../stock');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(requireAdmin);

const MAX = 100000;
const REASONS = { add: ['restock', 'return'], remove: ['damaged', 'gift', 'sold outside', 'sent to shop', 'own use'], set: ['count'] };

router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ps.id, ps.ml, ps.price, ps.stock, p.id AS product_id, p.name, p.is_active, p.image_url, c.name AS category_name, c.is_spray,
       (SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i JOIN orders o ON o.id = i.order_id
        WHERE i.product_id = p.id AND i.size_ml = ps.ml AND o.status <> 'cancelled' AND o.created_at >= NOW() - INTERVAL 30 DAY)
       + (SELECT COALESCE(SUM(-l.change_by), 0) FROM stock_log l
        WHERE l.size_id = ps.id AND l.reason = 'sold outside' AND l.created_at >= NOW() - INTERVAL 30 DAY) AS sold_30
     FROM product_sizes ps JOIN products p ON p.id = ps.product_id JOIN categories c ON c.id = p.category_id
     ORDER BY c.is_spray DESC, c.sort_order, p.name, ps.ml`
  );
  res.json(rows.map((r) => ({ ...r, sold_30: Number(r.sold_30) })));
}));

router.get('/log', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM stock_log ORDER BY id DESC LIMIT 200');
  res.json(rows);
}));

// Every change is in stock_log, so the stock on any day is the sum of the changes up to then.
// Which column of the report each reason belongs to; anything else is a correction.
const COLUMNS = {
  restock: 'stock_in', return: 'came_back', cancelled: 'came_back', order: 'sold',
  ...Object.fromEntries(REASONS.remove.map((r) => [r, 'issued']))
};
const MOVES_SHOWN = 2000;

// Days are Bangladesh days. Returns seconds since 1970, or NaN for a date that doesn't exist.
const dayStart = (day) => (/^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00+06:00`) / 1000 : NaN);

router.get('/report', asyncHandler(async (req, res) => {
  const start = dayStart(req.query.from);
  const end = dayStart(req.query.to) + 86400;
  if (!(start < end)) return res.status(400).json({ error: 'Please choose a start date that is not after the end date.' });

  const [sums] = await pool.query(
    `SELECT l.size_id, l.reason, MAX(l.product_name) AS log_name, MAX(l.size_ml) AS log_ml,
       MAX(p.name) AS name, MAX(c.name) AS category_name, MAX(c.is_spray) AS is_spray, MAX(ps.price) AS price,
       SUM(IF(UNIX_TIMESTAMP(l.created_at) < ?, l.change_by, 0)) AS before_by,
       SUM(IF(UNIX_TIMESTAMP(l.created_at) >= ?, l.change_by, 0)) AS during_by,
       SUM(UNIX_TIMESTAMP(l.created_at) >= ?) AS moves
     FROM stock_log l LEFT JOIN product_sizes ps ON ps.id = l.size_id
       LEFT JOIN products p ON p.id = ps.product_id LEFT JOIN categories c ON c.id = p.category_id
     WHERE UNIX_TIMESTAMP(l.created_at) < ?
     GROUP BY l.size_id, l.reason`,
    [start, start, start, end]
  );
  const rows = new Map();
  const reasons = {};
  for (const s of sums) {
    if (!rows.has(s.size_id)) {
      rows.set(s.size_id, {
        size_id: s.size_id, name: s.name || s.log_name, ml: s.log_ml, category_name: s.category_name || 'Deleted product', is_spray: s.is_spray ?? (s.log_ml >= 30 ? 1 : 0), price: Number(s.price || 0),
        opening: 0, stock_in: 0, came_back: 0, sold: 0, issued: 0, corrected: 0, closing: 0, moves: 0
      });
    }
    const row = rows.get(s.size_id);
    const during = Number(s.during_by);
    const column = COLUMNS[s.reason] || 'corrected';
    row.opening += Number(s.before_by);
    row[column] += ['sold', 'issued'].includes(column) ? -during : during;
    row.closing += Number(s.before_by) + during;
    row.moves += Number(s.moves);
    if (Number(s.moves) > 0) reasons[s.reason] = (reasons[s.reason] || 0) + during;
  }

  const [moves] = await pool.query(
    `SELECT * FROM stock_log WHERE UNIX_TIMESTAMP(created_at) >= ? AND UNIX_TIMESTAMP(created_at) < ? ORDER BY id DESC LIMIT ${MOVES_SHOWN + 1}`,
    [start, end]
  );
  const [[uncounted]] = await pool.query(
    'SELECT COUNT(*) AS n FROM product_sizes ps JOIN products p ON p.id = ps.product_id WHERE p.is_active = 1 AND ps.stock IS NULL'
  );
  res.json({
    rows: [...rows.values()]
      .filter((r) => r.opening || r.closing || r.moves)
      .sort((a, b) => b.is_spray - a.is_spray || a.category_name.localeCompare(b.category_name) || a.name.localeCompare(b.name) || a.ml - b.ml),
    reasons, moves: moves.slice(0, MOVES_SHOWN), more_moves: moves.length > MOVES_SHOWN, uncounted: uncounted.n
  });
}));

// changes: [{ size_id, action: 'add' | 'remove' | 'set' | 'stop', amount, was, reason, note }]
router.post('/', asyncHandler(async (req, res) => {
  const { changes } = req.body;
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > 1000) {
    return res.status(400).json({ error: 'Nothing to save.' });
  }
  for (const c of changes) {
    const amount = Number(c.amount);
    const least = c.action === 'set' ? 0 : 1;
    const valid = c.action === 'stop' || (REASONS[c.action] && Number.isInteger(amount) && amount >= least && amount <= MAX);
    if (!valid) return res.status(400).json({ error: 'Please enter a whole number of bottles.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const c of [...changes].sort((a, b) => a.size_id - b.size_id)) {
      const size = await lockSize(conn, c.size_id);
      if (!size) throw Object.assign(new Error('That product size no longer exists.'), { status: 404 });
      const label = `${size.product_name} ${size.ml}ml`;
      const before = isCounted(size) ? size.stock : null;
      const amount = Number(c.amount);
      const note = String(c.note || '').trim().slice(0, 200) || null;

      // An order may have come in while the page was open, so a count is only saved over the number the admin saw.
      if (c.action === 'set' && c.was !== undefined && c.was !== before) {
        throw Object.assign(new Error(`The stock of ${label} changed while you were counting. Please check it again.`), { status: 409 });
      }
      let after;
      if (c.action === 'stop') after = null;
      else if (c.action === 'set') after = amount;
      else if (c.action === 'add') after = (before || 0) + amount;
      else {
        if (before === null || before < amount) {
          throw Object.assign(new Error(`You can't remove ${amount} from ${label}: ${before === null ? 'it is not counted yet' : `only ${before} in stock`}.`), { status: 400 });
        }
        after = before - amount;
      }
      if (after === before) continue;

      await conn.query('UPDATE product_sizes SET stock = ? WHERE id = ?', [after, size.id]);
      const reason = c.action === 'stop' ? 'stopped' : REASONS[c.action].includes(c.reason) ? c.reason : REASONS[c.action][0];
      await writeLog(conn, size, (after || 0) - (before || 0), after, reason, note);
    }
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    if (!err.status) throw err;
    res.status(err.status).json({ error: err.message });
  } finally {
    conn.release();
  }
}));

module.exports = router;
