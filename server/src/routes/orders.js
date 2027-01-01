const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { generateOrderNumber } = require('../utils/orderNumber');
const asyncHandler = require('../utils/asyncHandler');
const { getSettings } = require('../settings');
const { markOrder } = require('../visits');
const { lockSize, takeStock, moveOrderStock } = require('../stock');

const router = express.Router();

// Public: place an order
router.post('/', asyncHandler(async (req, res) => {
  const { customer_name, phone, email, address, city, payment_method, payment_reference, customer_notes, items } = req.body;

  if (!customer_name || !phone || !address || !city) {
    return res.status(400).json({ error: 'Name, phone, address and city are required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const settings = await getSettings();
  const method = payment_method || 'cod';
  if (method !== 'cod' && !(['bkash', 'nagad'].includes(method) && settings[method])) {
    return res.status(400).json({ error: 'That payment method is not available right now.' });
  }
  if (method !== 'cod' && !String(payment_reference || '').trim()) {
    return res.status(400).json({ error: 'Please add the transaction ID of your payment.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let subtotal = 0;
    const resolvedItems = [];

    const orderNumber = generateOrderNumber();

    // Same order every time, so two orders at once can't block each other
    for (const item of [...items].sort((a, b) => a.size_id - b.size_id)) {
      const size = await lockSize(conn, item.size_id);
      if (!size || !size.is_active || size.product_id !== Number(item.product_id)) {
        throw new Error(`One of the items in your cart is no longer available.`);
      }
      const quantity = Math.max(1, Math.min(50, Number(item.quantity) || 1));
      const stockTaken = await takeStock(conn, size, quantity, orderNumber);
      const lineTotal = Number(size.price) * quantity;
      subtotal += lineTotal;
      resolvedItems.push({
        product_id: size.product_id,
        product_name: size.product_name,
        size_ml: size.ml,
        unit_price: size.price,
        quantity,
        line_total: lineTotal,
        size_id: size.id,
        stock_taken: stockTaken
      });
    }

    const deliveryFee = subtotal >= settings.free_delivery_over ? 0 : settings.delivery_fee;
    const total = subtotal + deliveryFee;

    const [orderResult] = await conn.query(
      `INSERT INTO orders
        (order_number, customer_name, phone, email, address, city, payment_method, payment_reference, subtotal, delivery_fee, total, customer_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderNumber, customer_name, phone, email || null, address, city, method, payment_reference || null, subtotal, deliveryFee, total, customer_notes || null]
    );

    const orderId = orderResult.insertId;
    for (const item of resolvedItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, size_ml, unit_price, quantity, line_total, size_id, stock_taken)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.product_name, item.size_ml, item.unit_price, item.quantity, item.line_total, item.size_id, item.stock_taken]
      );
    }

    await conn.commit();
    markOrder(req.headers['x-visit'], orderNumber).catch(() => {}); // only for the visitor page, never stops an order
    res.status(201).json({ order_number: orderNumber, subtotal, delivery_fee: deliveryFee, total });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message || 'Could not place order.' });
  } finally {
    conn.release();
  }
}));

// Public: look up an order by order number (for confirmation page)
router.get('/:orderNumber', asyncHandler(async (req, res) => {
  const [orders] = await pool.query('SELECT * FROM orders WHERE order_number = ?', [req.params.orderNumber]);
  const order = orders[0];
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
  delete order.admin_note; // private to the admin panel
  res.json({ ...order, items });
}));

// Admin: list orders
router.get('/', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.query;
  const params = [];
  let sql = 'SELECT * FROM orders';
  if (status) {
    sql += ' WHERE status = ?';
    params.push(status);
  }
  sql += ' ORDER BY created_at DESC';
  const [orders] = await pool.query(sql, params);
  res.json(orders);
}));

// Admin: order detail
router.get('/admin/:id', requireAdmin, asyncHandler(async (req, res) => {
  const [orders] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  const order = orders[0];
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
  res.json({ ...order, items });
}));

// Admin: update order status
router.put('/admin/:id/status', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.query('SELECT id, order_number, status FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!order) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found.' });
    }
    const cancelled = status === 'cancelled';
    if (cancelled !== (order.status === 'cancelled')) await moveOrderStock(conn, order, cancelled);
    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, order.id]);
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

// Admin: private note on an order
router.put('/admin/:id/note', requireAdmin, asyncHandler(async (req, res) => {
  await pool.query('UPDATE orders SET admin_note = ? WHERE id = ?', [String(req.body.note || '').slice(0, 2000) || null, req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
