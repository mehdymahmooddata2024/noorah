const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { addView, addTime, now } = require('../visits');

const router = express.Router();

// At most 90 calls a minute from one address, so nobody can flood the counter.
// Addresses stay in memory for that minute only and are never saved.
let calls = new Map();
setInterval(() => { calls = new Map(); }, 60000).unref();
function notTooMany(req, res, next) {
  const from = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  const n = (calls.get(from) || 0) + 1;
  calls.set(from, n);
  if (n > 90) return res.status(429).end();
  next();
}

router.post('/view', notTooMany, asyncHandler(async (req, res) => {
  const view = await addView(req.body, req.headers['user-agent'], req.headers.host);
  res.json({ view });
}));

router.post('/time', notTooMany, asyncHandler(async (req, res) => {
  await addTime(req.body);
  res.status(204).end();
}));

// Start of the Bangladesh day, `back` days ago, in seconds
const DAY = 86400;
const DHAKA = 6 * 3600;
const dayStart = (back) => Math.floor((now() + DHAKA) / DAY) * DAY - DHAKA - back * DAY;

router.get('/report', requireAdmin, asyncHandler(async (req, res) => {
  const days = [1, 7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  const from = dayStart(days - 1);

  const [[total]] = await pool.query(
    `SELECT COUNT(*) AS visit_count, COUNT(DISTINCT visitor_key) AS visitors, COUNT(order_number) AS orders
     FROM visits WHERE started_at >= ?`, [from]
  );
  const [[views]] = await pool.query(
    `SELECT COUNT(*) AS views, COALESCE(SUM(p.seconds), 0) AS seconds
     FROM page_views p JOIN visits v ON v.id = p.visit_id WHERE v.started_at >= ?`, [from]
  );
  const [[back]] = await pool.query(
    `SELECT COUNT(*) AS n FROM (SELECT DISTINCT visitor_key FROM visits WHERE started_at >= ?) a
     WHERE (SELECT COUNT(*) FROM visits b WHERE b.visitor_key = a.visitor_key) > 1`, [from]
  );
  const [[online]] = await pool.query('SELECT COUNT(DISTINCT visitor_key) AS n FROM visits WHERE last_at >= ?', [now() - 300]);
  const [byDay] = await pool.query(
    `SELECT FLOOR((started_at - ?) / ${DAY}) AS day, COUNT(*) AS visits, COUNT(DISTINCT visitor_key) AS visitors
     FROM visits WHERE started_at >= ? GROUP BY day`, [from, from]
  );
  const [pages] = await pool.query(
    `SELECT p.path, COUNT(*) AS views, COUNT(DISTINCT v.visitor_key) AS visitors,
            COALESCE(SUM(p.seconds), 0) AS seconds, SUM(p.seconds > 0) AS timed
     FROM page_views p JOIN visits v ON v.id = p.visit_id WHERE v.started_at >= ?
     GROUP BY p.path ORDER BY views DESC, p.path LIMIT 100`, [from]
  );
  const group = async (column) => (await pool.query(
    `SELECT ${column} AS name, COUNT(DISTINCT visitor_key) AS visitors, COUNT(order_number) AS orders
     FROM visits WHERE started_at >= ? GROUP BY ${column} ORDER BY visitors DESC, name LIMIT 12`, [from]
  ))[0];
  const sources = await group('source');
  const devices = await group('device');

  const [visits] = await pool.query(
    `SELECT v.id, v.visitor_key, v.started_at, v.last_at, v.source, v.device, v.browser, v.order_number,
            o.id AS order_id, o.customer_name,
            (SELECT COUNT(*) FROM visits e WHERE e.visitor_key = v.visitor_key AND e.id <= v.id) AS visit_no,
            (SELECT MIN(f.id) FROM visits f WHERE f.visitor_key = v.visitor_key) AS visitor_no
     FROM visits v LEFT JOIN orders o ON o.order_number = v.order_number
     WHERE v.started_at >= ? ORDER BY v.last_at DESC, v.id DESC LIMIT 100`, [from]
  );
  const [seen] = visits.length === 0 ? [[]] : await pool.query(
    'SELECT visit_id, path, viewed_at, seconds FROM page_views WHERE visit_id IN (?) ORDER BY id', [visits.map((v) => v.id)]
  );
  const [products] = await pool.query('SELECT slug, name FROM products');

  res.json({
    days, from, now: now(), online: online.n, returning: back.n, ...total, ...views,
    by_day: Array.from({ length: days }, (_, i) => {
      const d = byDay.find((r) => Number(r.day) === i);
      return { day: new Date((from + i * DAY + DHAKA) * 1000).toISOString().slice(0, 10), visits: d?.visits || 0, visitors: d?.visitors || 0 };
    }),
    pages, sources, devices,
    visits: visits.map(({ visitor_key: _private, ...v }) => ({ ...v, pages: seen.filter((s) => s.visit_id === v.id).map(({ visit_id: _id, ...s }) => s) })),
    products: Object.fromEntries(products.map((p) => [p.slug, p.name]))
  });
}));

module.exports = router;
