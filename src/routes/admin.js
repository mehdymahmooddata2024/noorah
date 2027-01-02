const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { getSettings } = require('../settings');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(requireAdmin);

const dayKey = (date) => new Date(date).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

router.get('/stats', asyncHandler(async (req, res) => {
  const [orders] = await pool.query('SELECT total, status, created_at FROM orders');
  const [[messages]] = await pool.query('SELECT COUNT(*) AS n FROM contact_messages WHERE is_read = 0');
  const [[products]] = await pool.query('SELECT COUNT(*) AS total, COALESCE(SUM(is_active), 0) AS active FROM products');
  const [top] = await pool.query(
    `SELECT i.product_name AS name, SUM(i.quantity) AS sold, SUM(i.line_total) AS sales
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status <> 'cancelled'
     GROUP BY i.product_name ORDER BY sales DESC LIMIT 5`
  );
  const [recent] = await pool.query(
    'SELECT id, order_number, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC, id DESC LIMIT 6'
  );

  const { low_stock_at: low } = await getSettings();
  const [[stock]] = await pool.query(
    `SELECT COALESCE(SUM(ps.stock <= 0), 0) AS sold_out, COALESCE(SUM(ps.stock > 0 AND ps.stock <= ?), 0) AS low
     FROM product_sizes ps JOIN products p ON p.id = ps.product_id WHERE p.is_active = 1 AND ps.stock IS NOT NULL`,
    [low]
  );

  const days = [];
  for (let i = 13; i >= 0; i -= 1) days.push({ day: dayKey(Date.now() - i * 86400000), sales: 0, orders: 0 });
  const byDay = Object.fromEntries(days.map((d) => [d.day, d]));
  const month = dayKey(Date.now()).slice(0, 7);
  const counts = { pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
  let monthSales = 0;
  let received = 0;

  for (const o of orders) {
    counts[o.status] += 1;
    if (o.status === 'cancelled') continue;
    const total = Number(o.total);
    const day = dayKey(o.created_at);
    if (byDay[day]) { byDay[day].sales += total; byDay[day].orders += 1; }
    if (day.startsWith(month)) monthSales += total;
    if (o.status === 'delivered') received += total;
  }

  res.json({
    today: days[13], month_sales: monthSales, received, counts, total_orders: orders.length,
    unread_messages: messages.n, stock: { sold_out: Number(stock.sold_out), low: Number(stock.low) }, products: { total: products.total, active: Number(products.active) },
    days, top: top.map((t) => ({ ...t, sold: Number(t.sold), sales: Number(t.sales) })), recent
  });
}));

// Customers are grouped by phone number; name and city come from their latest order.
router.get('/customers', asyncHandler(async (req, res) => {
  const [orders] = await pool.query(
    'SELECT customer_name, phone, email, city, total, status, created_at FROM orders ORDER BY created_at DESC, id DESC'
  );
  const people = new Map();
  for (const o of orders) {
    const key = o.phone.replace(/\D/g, '').replace(/^88(?=01)/, '') || o.phone;
    if (!people.has(key)) {
      people.set(key, { phone: o.phone, name: o.customer_name, email: o.email, city: o.city, last_order: o.created_at, orders: 0, spent: 0 });
    }
    const p = people.get(key);
    p.orders += 1;
    if (o.status !== 'cancelled') p.spent += Number(o.total);
  }
  res.json([...people.values()]);
}));

module.exports = router;
