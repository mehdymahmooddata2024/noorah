const { getSettings } = require('./settings');

// product_sizes.stock is NULL until the owner counts that size. NULL means "not counted": it always sells.
const isCounted = (size) => size.stock !== null && size.stock !== undefined;

async function writeLog(conn, size, change, after, reason, note = null) {
  await conn.query(
    'INSERT INTO stock_log (size_id, product_name, size_ml, change_by, stock_after, reason, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [size.id, size.product_name, size.ml, change, after, reason, note]
  );
}

const SIZE_SQL = `SELECT ps.*, p.name AS product_name, p.is_active
  FROM product_sizes ps JOIN products p ON p.id = ps.product_id WHERE ps.id = ? FOR UPDATE`;

async function lockSize(conn, sizeId) {
  const [rows] = await conn.query(SIZE_SQL, [sizeId]);
  return rows[0];
}

// Takes bottles for an order. Returns how many were taken (0 if the size is not counted).
async function takeStock(conn, size, quantity, orderNumber) {
  if (!isCounted(size)) return 0;
  if (size.stock < quantity) {
    const err = new Error(size.stock > 0
      ? `Only ${size.stock} left of ${size.product_name} ${size.ml}ml. Please lower the quantity.`
      : `${size.product_name} ${size.ml}ml is sold out.`);
    err.status = 400;
    throw err;
  }
  await conn.query('UPDATE product_sizes SET stock = stock - ? WHERE id = ?', [quantity, size.id]);
  await writeLog(conn, size, -quantity, size.stock - quantity, 'order', orderNumber);
  return quantity;
}

// Cancelling an order puts its bottles back. Reopening it takes them again.
async function moveOrderStock(conn, order, cancelled) {
  const [items] = await conn.query('SELECT * FROM order_items WHERE order_id = ? AND size_id IS NOT NULL ORDER BY size_id, id', [order.id]);
  for (const item of items) {
    const size = await lockSize(conn, item.size_id);
    if (!size) continue;
    let taken = item.stock_taken;
    if (cancelled) {
      if (taken > 0 && isCounted(size)) {
        await conn.query('UPDATE product_sizes SET stock = stock + ? WHERE id = ?', [taken, size.id]);
        await writeLog(conn, size, taken, size.stock + taken, 'cancelled', order.order_number);
      }
      taken = 0;
    } else {
      taken = await takeStock(conn, size, item.quantity, order.order_number);
    }
    await conn.query('UPDATE order_items SET stock_taken = ? WHERE id = ?', [taken, item.id]);
  }
}

// What shoppers may see: sold out or not, and the number only when few are left.
async function publicSizes(sizes) {
  const { low_stock_at: low } = await getSettings();
  return sizes.map(({ stock, ...size }) => ({
    ...size,
    sold_out: isCounted({ stock }) && stock <= 0,
    left: isCounted({ stock }) && stock <= low ? stock : null
  }));
}

module.exports = { isCounted, lockSize, takeStock, moveOrderStock, publicSizes, writeLog };
