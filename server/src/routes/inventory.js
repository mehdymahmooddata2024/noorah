const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { isCounted, lockSize, writeLog } = require('../stock');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(requireAdmin);

const MAX = 100000;
const REASONS = { add: ['restock', 'return'], remove: ['damaged', 'gift', 'sold outside'], set: ['count'] };

router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT ps.id, ps.ml, ps.price, ps.stock, p.id AS product_id, p.name, p.is_active, p.image_url, c.name AS category_name,
       (SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i JOIN orders o ON o.id = i.order_id
        WHERE i.product_id = p.id AND i.size_ml = ps.ml AND o.status <> 'cancelled' AND o.created_at >= NOW() - INTERVAL 30 DAY) AS sold_30
     FROM product_sizes ps JOIN products p ON p.id = ps.product_id JOIN categories c ON c.id = p.category_id
     ORDER BY c.sort_order, p.name, ps.ml`
  );
  res.json(rows.map((r) => ({ ...r, sold_30: Number(r.sold_30) })));
}));

router.get('/log', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM stock_log ORDER BY id DESC LIMIT 200');
  res.json(rows);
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
