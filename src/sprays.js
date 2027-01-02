const pool = require('./db');

const PRICE_PER_ML = 150;

const SPRAYS = [
  ['aqua-mist', 'Aqua Mist', 'Cool, clean and softly sophisticated.', 'Bergamot, Marine, Neroli, White Musk',
    'A fresh, aquatic Eau de Parfum spray for everyone. Made for summer days, the office and everyday wear.'],
  ['white-luxury', 'White Luxury', 'Soft, exclusive and luxurious, without a heavy oud smell.', 'Bergamot, Sandalwood, White Musk, Soft Amber',
    'A clean, creamy Eau de Parfum spray for everyone. Made for meetings and special occasions.'],
  ['citrus-bloom', 'Citrus Bloom', 'Refreshing citrus with a light, clean green-tea finish.', 'Lemon, Sweet Orange, Green Tea, Neroli, Soft Musk',
    'A bright, energetic Eau de Parfum spray for everyone. Made for daytime and hot weather.'],
  ['velvet-rose', 'Velvet Rose', 'A modern floral with a gentle sweetness.', 'Rose, Jasmine, Vanilla, White Musk',
    'A soft, feminine Eau de Parfum spray. Made for daily wear and romantic evenings.']
];

const spraySizes = (perMl) =>
  [15, 30, 50, 100].map((ml) => ({ ml, label: `${ml}ml · Spray`, price: Math.round(perMl * ml), is_default: ml === 15 }));

// Adds the four sprays once. The marker row keeps them from coming back if they are deleted later.
async function addFirstSprays() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [marker] = await conn.query("INSERT IGNORE INTO settings (name, value) VALUES ('first_sprays_added', '1')");
    if (marker.affectedRows === 1) {
      await conn.query(
        "INSERT IGNORE INTO categories (slug, name, description, sort_order) VALUES ('perfume-sprays', 'Perfume Sprays', 'Eau de Parfum sprays', 0)"
      );
      const [[category]] = await conn.query("SELECT id FROM categories WHERE slug = 'perfume-sprays'");
      for (const [slug, name, tagline, notes, description] of SPRAYS) {
        const [added] = await conn.query(
          `INSERT IGNORE INTO products (category_id, slug, name, tagline, description, notes, price_per_ml, is_featured, is_active, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`,
          [category.id, slug, name, tagline, description, notes, PRICE_PER_ML, `/images/new/${slug}.jpg`]
        );
        if (added.affectedRows === 0) continue;
        for (const s of spraySizes(PRICE_PER_ML)) {
          await conn.query(
            'INSERT INTO product_sizes (product_id, ml, label, price, is_default) VALUES (?, ?, ?, ?, ?)',
            [added.insertId, s.ml, s.label, s.price, s.is_default ? 1 : 0]
          );
        }
      }
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// 2 January 2027: sprays also come in 15ml, at the same price per ml. Added to the sprays already
// in the shop, once; a 15ml that is there already keeps its own price.
async function addSpray15ml() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [first] = await conn.query("INSERT IGNORE INTO settings (name, value) VALUES ('spray_15ml_added', 'yes')");
    if (first.affectedRows === 1) {
      await conn.query(
        `INSERT INTO product_sizes (product_id, ml, label, price, is_default)
         SELECT p.id, 15, '15ml · Spray', ROUND(p.price_per_ml * 15), 0
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE c.is_spray = 1 AND NOT EXISTS (SELECT 1 FROM product_sizes s WHERE s.product_id = p.id AND s.ml = 15)`
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// 2 January 2027: 15ml is the size picked first on every spray. Changes the sprays already in the
// shop, once; a spray without a 15ml keeps the size it has.
async function makeSpray15mlDefault() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [first] = await conn.query("INSERT IGNORE INTO settings (name, value) VALUES ('spray_15ml_default', 'yes')");
    if (first.affectedRows === 1) {
      await conn.query(
        `UPDATE product_sizes s
         JOIN products p ON p.id = s.product_id
         JOIN categories c ON c.id = p.category_id
         JOIN product_sizes small ON small.product_id = p.id AND small.ml = 15
         SET s.is_default = (s.ml = 15)
         WHERE c.is_spray = 1`
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// 2 January 2027: the Aqua Mist photo was removed by mistake in the admin panel.
// Puts it back and on the homepage, once; later changes in the admin panel stay as they are.
async function restoreAquaMist() {
  const [first] = await pool.query("INSERT IGNORE INTO settings (name, value) VALUES ('aqua_mist_restored', 'yes')");
  if (first.affectedRows === 0) return;
  await pool.query(
    "UPDATE products SET image_url = COALESCE(image_url, '/images/new/aqua-mist.jpg'), is_featured = 1, is_active = 1 WHERE slug = 'aqua-mist'"
  );
}

module.exports = { spraySizes, addFirstSprays, addSpray15ml, makeSpray15mlDefault, restoreAquaMist };
