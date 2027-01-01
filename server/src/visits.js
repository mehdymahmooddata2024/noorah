const pool = require('./db');

// Counts visits without knowing who someone is: no name, no IP address, only a random number
// that the visitor's browser made up. A visit gets an order number when it ends in an order.
const KEEP_DAYS = 180;
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|facebot|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;

const now = () => Math.floor(Date.now() / 1000);
const goodKey = (key) => /^[a-f0-9]{24}$/.test(String(key || ''));

// Page addresses only, never what comes after "?". An order's own number is left out too.
function cleanPath(path) {
  const p = String(path || '').split(/[?#]/)[0];
  if (!/^\/[\w\-./%]{0,119}$/.test(p) || p.startsWith('/admin') || p.startsWith('/api')) return null;
  if (p.startsWith('/order/')) return '/order';
  return p.length > 1 ? p.replace(/\/+$/, '') || '/' : p;
}

const SITES = [
  [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(facebook|fb)\.com$/, 'Facebook'], [/(^|\.)messenger\.com$/, 'Messenger'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'X']
];

function sourceOf({ referrer, campaign, fb }, agent, ownHost) {
  if (/Instagram/i.test(agent)) return 'Instagram';
  if (/FBAN|FBAV|FB_IAB/.test(agent)) return 'Facebook';
  const host = String(referrer || '').toLowerCase().replace(/^www\./, '').slice(0, 100);
  const own = host === String(ownHost || '').replace(/^www\./, '').replace(/:\d+$/, '');
  if (host && !own) {
    const site = SITES.find(([test]) => test.test(host));
    if (site) return site[1];
    if (/^[a-z0-9.-]+$/.test(host)) return host.slice(0, 40);
  }
  if (fb) return 'Facebook';
  const tag = String(campaign || '').toLowerCase().replace(/[^a-z0-9 _-]/g, '').slice(0, 30);
  return tag || 'Direct or unknown';
}

function deviceOf(agent) {
  const kind = /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) ? 'iPad'
    : /Android/.test(agent) ? (/Mobile/.test(agent) ? 'Android phone' : 'Android tablet')
      : /Windows/.test(agent) ? 'Windows computer' : /Macintosh/.test(agent) ? 'Mac' : /Linux|CrOS/.test(agent) ? 'Computer' : 'Other';
  const app = /Instagram/.test(agent) ? 'Instagram app' : /FBAN|FBAV|FB_IAB/.test(agent) ? 'Facebook app'
    : /SamsungBrowser/.test(agent) ? 'Samsung browser' : /EdgA?\//.test(agent) ? 'Edge' : /OPR\/|Opera/.test(agent) ? 'Opera'
      : /Firefox|FxiOS/.test(agent) ? 'Firefox' : /Chrome|CriOS/.test(agent) ? 'Chrome' : /Safari/.test(agent) ? 'Safari' : '';
  return { device: kind, browser: app };
}

async function addView({ visitor, visit, path, ...from }, agent, ownHost) {
  const page = cleanPath(path);
  if (!goodKey(visitor) || !goodKey(visit) || !page || !agent || BOTS.test(agent)) return null;
  const at = now();
  const { device, browser } = deviceOf(agent);
  await pool.query(
    `INSERT INTO visits (visit_key, visitor_key, started_at, last_at, source, device, browser) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE last_at = VALUES(last_at)`,
    [visit, visitor, at, at, sourceOf(from, agent, ownHost), device, browser]
  );
  const [view] = await pool.query(
    'INSERT INTO page_views (visit_id, path, viewed_at) SELECT id, ?, ? FROM visits WHERE visit_key = ?',
    [page, at, visit]
  );
  if (Math.random() < 0.01) clearOld().catch(() => {});
  return view.insertId;
}

// Time a page was really on screen. Only the visit that opened the page can add to it.
async function addTime({ visit, view, seconds }) {
  const s = Math.min(1800, Math.max(0, Math.round(Number(seconds) || 0)));
  if (!goodKey(visit) || !Number.isInteger(Number(view)) || s === 0) return;
  await pool.query(
    `UPDATE page_views p JOIN visits v ON v.id = p.visit_id
     SET p.seconds = LEAST(3600, p.seconds + ?), v.last_at = ? WHERE p.id = ? AND v.visit_key = ?`,
    [s, now(), Number(view), visit]
  );
}

async function markOrder(visit, orderNumber) {
  if (goodKey(visit)) await pool.query('UPDATE visits SET order_number = ? WHERE visit_key = ?', [orderNumber, visit]);
}

async function clearOld() {
  const before = now() - KEEP_DAYS * 86400;
  await pool.query('DELETE p FROM page_views p JOIN visits v ON v.id = p.visit_id WHERE v.started_at < ?', [before]);
  await pool.query('DELETE FROM visits WHERE started_at < ?', [before]);
}

async function createTables() {
  await pool.query(`CREATE TABLE IF NOT EXISTS visits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_key CHAR(24) NOT NULL UNIQUE,
    visitor_key CHAR(24) NOT NULL,
    started_at INT UNSIGNED NOT NULL,
    last_at INT UNSIGNED NOT NULL,
    source VARCHAR(40) NOT NULL,
    device VARCHAR(20) NOT NULL,
    browser VARCHAR(20) NOT NULL,
    order_number VARCHAR(40) NULL,
    INDEX idx_visit_start (started_at),
    INDEX idx_visit_visitor (visitor_key)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS page_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_id INT NOT NULL,
    path VARCHAR(120) NOT NULL,
    viewed_at INT UNSIGNED NOT NULL,
    seconds INT UNSIGNED NOT NULL DEFAULT 0,
    INDEX idx_view_visit (visit_id),
    INDEX idx_view_time (viewed_at)
  )`);
}

module.exports = { addView, addTime, markOrder, createTables, now };
