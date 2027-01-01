const express = require('express');
const { spraySizes } = require('../sprays');
const { publicSizes, writeLog } = require('../stock');
const fs = require('fs/promises');
const path = require('path');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

const UPLOADS = path.join(__dirname, '..', '..', 'uploads');

const defaultPrice = (perMl, ml) => Math.round(perMl * ml * (ml === 12 ? 0.92 : 1));

// Checks sizes sent by the admin form: [{ id, price }]
function badSizes(sizes) {
  return !Array.isArray(sizes) || sizes.some((s) => !(Number(s.price) > 0) || Number(s.price) > 1000000);
}

// The file's own first bytes decide its type, not what the browser claims.
function imageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function removeImage(url) {
  if (url) await fs.unlink(path.join(UPLOADS, path.basename(url))).catch(() => {});
}

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Public: list active products, optional ?category=slug
router.get('/', asyncHandler(async (req, res) => {
  const { category } = req.query;
  const params = [];
  let sql = `
    SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.is_spray
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = 1
  `;
  if (category) {
    sql += ' AND c.slug = ?';
    params.push(category);
  }
  sql += ' ORDER BY c.sort_order ASC, p.name ASC';

  const [products] = await pool.query(sql, params);
  if (products.length === 0) return res.json([]);

  const ids = products.map((p) => p.id);
  const [sizes] = await pool.query(
    `SELECT * FROM product_sizes WHERE product_id IN (?) ORDER BY ml ASC`,
    [ids]
  );

  const shown = await publicSizes(sizes);
  const withSizes = products.map((p) => ({
    ...p,
    sizes: shown.filter((s) => s.product_id === p.id)
  }));

  res.json(withSizes);
}));

// Admin: list all products including inactive ones
router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const [products] = await pool.query(
    `SELECT p.*, c.name AS category_name, c.is_spray FROM products p JOIN categories c ON c.id = p.category_id ORDER BY c.sort_order ASC, p.name ASC`
  );
  const [sizes] = await pool.query('SELECT * FROM product_sizes ORDER BY ml ASC');
  res.json(products.map((p) => ({ ...p, sizes: sizes.filter((s) => s.product_id === p.id) })));
}));

// Public: single product by slug, with sizes
router.get('/:slug', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.is_spray
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.is_active = 1`,
    [req.params.slug]
  );
  const product = rows[0];

  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const [sizes] = await pool.query(
    'SELECT * FROM product_sizes WHERE product_id = ? ORDER BY ml ASC',
    [product.id]
  );

  res.json({ ...product, sizes: await publicSizes(sizes) });
}));

// Admin: create product
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const { category_id, name, tagline, description, notes, price_per_ml, is_featured, sizes } = req.body;

  if (!category_id || !name || !price_per_ml) {
    return res.status(400).json({ error: 'category_id, name and price_per_ml are required.' });
  }

  const slug = slugify(name);
  if (!slug) return res.status(400).json({ error: 'Please write the name in English letters.' });
  const [same] = await pool.query('SELECT id FROM products WHERE slug = ?', [slug]);
  if (same.length > 0) return res.status(400).json({ error: 'A product with this name already exists.' });
  const [result] = await pool.query(
    `INSERT INTO products (category_id, slug, name, tagline, description, notes, price_per_ml, is_featured, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [category_id, slug, name, tagline || null, description || null, notes || null, price_per_ml, is_featured ? 1 : 0]
  );

  const productId = result.insertId;
  const [[category]] = await pool.query('SELECT is_spray FROM categories WHERE id = ?', [category_id]);
  const sizeList = Array.isArray(sizes) && sizes.length > 0
    ? sizes
    : category.is_spray ? spraySizes(price_per_ml) : [
        { ml: 3, label: '3ml · Traveler', price: Math.round(price_per_ml * 3) },
        { ml: 6, label: '6ml · Signature', price: Math.round(price_per_ml * 6), is_default: true },
        { ml: 12, label: '12ml · Collector', price: Math.round(price_per_ml * 12 * 0.92) }
      ];

  for (const s of sizeList) {
    await pool.query(
      'INSERT INTO product_sizes (product_id, ml, label, price, is_default) VALUES (?, ?, ?, ?, ?)',
      [productId, s.ml, s.label, s.price, s.is_default ? 1 : 0]
    );
  }

  res.status(201).json({ id: productId, slug });
}));

// Admin: update product
router.put('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const { name, tagline, description, notes, price_per_ml, category_id, is_featured, is_active, sizes } = req.body;
  if (sizes !== undefined && badSizes(sizes)) return res.status(400).json({ error: 'Every size needs a price above 0.' });

  const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (existingRows.length === 0) return res.status(404).json({ error: 'Product not found.' });

  // Attar and sprays come in different sizes, so one can't be turned into the other
  if (category_id && Number(category_id) !== existingRows[0].category_id) {
    const [types] = await pool.query('SELECT DISTINCT is_spray FROM categories WHERE id IN (?, ?)', [category_id, existingRows[0].category_id]);
    if (types.length > 1) return res.status(400).json({ error: 'Attar and sprays are kept apart. To sell this as the other kind, add it as a new product.' });
  }

  await pool.query(
    `UPDATE products SET
       name = COALESCE(?, name),
       tagline = COALESCE(?, tagline),
       description = COALESCE(?, description),
       notes = COALESCE(?, notes),
       price_per_ml = COALESCE(?, price_per_ml),
       category_id = COALESCE(?, category_id),
       is_featured = COALESCE(?, is_featured),
       is_active = COALESCE(?, is_active)
     WHERE id = ?`,
    [
      name ?? null,
      tagline ?? null,
      description ?? null,
      notes ?? null,
      price_per_ml ?? null,
      category_id ?? null,
      is_featured ?? null,
      is_active ?? null,
      req.params.id
    ]
  );

  // Customers pay the size prices, so they must follow a price change.
  if (sizes) {
    for (const s of sizes) {
      await pool.query('UPDATE product_sizes SET price = ? WHERE id = ? AND product_id = ?', [Number(s.price), s.id, req.params.id]);
    }
  } else if (price_per_ml && Number(price_per_ml) !== Number(existingRows[0].price_per_ml)) {
    const [current] = await pool.query('SELECT id, ml FROM product_sizes WHERE product_id = ?', [req.params.id]);
    for (const s of current) {
      await pool.query('UPDATE product_sizes SET price = ? WHERE id = ?', [defaultPrice(Number(price_per_ml), s.ml), s.id]);
    }
  }

  res.json({ ok: true });
}));

// Admin: upload a product photo (the request body is the image itself)
router.post('/:id/image', requireAdmin, express.raw({ type: 'image/*', limit: '4mb' }), asyncHandler(async (req, res) => {
  const type = Buffer.isBuffer(req.body) ? imageType(req.body) : null;
  if (!type) return res.status(400).json({ error: 'Please choose a JPG, PNG or WebP photo.' });
  const [rows] = await pool.query('SELECT id, image_url FROM products WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Product not found.' });

  const file = `product-${rows[0].id}-${Date.now()}.${type}`;
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.writeFile(path.join(UPLOADS, file), req.body);
  await pool.query('UPDATE products SET image_url = ? WHERE id = ?', [`/uploads/${file}`, rows[0].id]);
  await removeImage(rows[0].image_url);
  res.json({ image_url: `/uploads/${file}` });
}));

router.delete('/:id/image', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT image_url FROM products WHERE id = ?', [req.params.id]);
  await pool.query('UPDATE products SET image_url = NULL WHERE id = ?', [req.params.id]);
  await removeImage(rows[0]?.image_url);
  res.json({ ok: true });
}));

// Admin: delete product
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT image_url FROM products WHERE id = ?', [req.params.id]);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Its bottles leave the stock too, so the stock report still adds up
    const [sizes] = await conn.query(
      `SELECT ps.*, p.name AS product_name FROM product_sizes ps JOIN products p ON p.id = ps.product_id
       WHERE p.id = ? AND ps.stock > 0 ORDER BY ps.id FOR UPDATE`,
      [req.params.id]
    );
    for (const size of sizes) await writeLog(conn, size, -size.stock, null, 'deleted');
    await conn.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  await removeImage(rows[0]?.image_url);
  res.json({ ok: true });
}));

module.exports = router;
