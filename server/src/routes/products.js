const express = require('express');
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Public: list active products, optional ?category=slug
router.get('/', asyncHandler(async (req, res) => {
  const { category } = req.query;
  const params = [];
  let sql = `
    SELECT p.*, c.slug AS category_slug, c.name AS category_name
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

  const withSizes = products.map((p) => ({
    ...p,
    sizes: sizes.filter((s) => s.product_id === p.id)
  }));

  res.json(withSizes);
}));

// Admin: list all products including inactive ones
router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const [products] = await pool.query(
    `SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id DESC`
  );
  res.json(products);
}));

// Public: single product by slug, with sizes
router.get('/:slug', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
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

  res.json({ ...product, sizes });
}));

// Admin: create product
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const { category_id, name, tagline, description, notes, price_per_ml, is_featured, sizes } = req.body;

  if (!category_id || !name || !price_per_ml) {
    return res.status(400).json({ error: 'category_id, name and price_per_ml are required.' });
  }

  const slug = slugify(name);
  const [result] = await pool.query(
    `INSERT INTO products (category_id, slug, name, tagline, description, notes, price_per_ml, is_featured, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [category_id, slug, name, tagline || null, description || null, notes || null, price_per_ml, is_featured ? 1 : 0]
  );

  const productId = result.insertId;
  const sizeList = Array.isArray(sizes) && sizes.length > 0
    ? sizes
    : [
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
  const { name, tagline, description, notes, price_per_ml, category_id, is_featured, is_active } = req.body;

  const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (existingRows.length === 0) return res.status(404).json({ error: 'Product not found.' });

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

  res.json({ ok: true });
}));

// Admin: delete product
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
