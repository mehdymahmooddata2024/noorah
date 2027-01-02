require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./db');

const categories = [
  {
    slug: 'signature-ouds',
    name: 'Signature Ouds',
    description: "Deep, resinous oud blends for those who wear incense like a second skin.",
    sort_order: 1
  },
  {
    slug: 'arabian-classics',
    name: 'Arabian Classics',
    description: 'Timeless musk, rose and bakhur blends rooted in Arabian perfumery tradition.',
    sort_order: 2
  },
  {
    slug: 'bold-modern',
    name: 'Bold & Modern',
    description: 'Louder, longer-lasting blends for a contemporary edge.',
    sort_order: 3
  }
];

const products = [
  // Signature Ouds
  { category: 'signature-ouds', name: 'Shahi Oud', tagline: 'Royal, smoky oud wrapped in warm amber.', notes: 'Agarwood, Amber, Smoky Woods', price_per_ml: 220, featured: true },
  { category: 'signature-ouds', name: 'Royal Oudh', tagline: 'A regal, aged oud reserved for grand occasions.', notes: 'Aged Oud, Saffron, Sandalwood', price_per_ml: 240, featured: true },
  { category: 'signature-ouds', name: 'Kashmiri Oudh', tagline: "Cool mountain oud softened with a whisper of musk.", notes: 'Oud, White Musk, Cedar', price_per_ml: 200 },
  { category: 'signature-ouds', name: 'Oudh Al Madinah', tagline: "A devotional oud inspired by the quiet warmth of Madinah's evenings.", notes: 'Oud, Rose, Frankincense', price_per_ml: 210 },
  { category: 'signature-ouds', name: 'Amir Al Oudh', tagline: 'The prince of ouds — rich, dark and commanding.', notes: 'Dark Oud, Leather, Spice', price_per_ml: 230 },
  { category: 'signature-ouds', name: 'Jadral Oudh', tagline: 'An easy-to-wear oud, smooth from morning to night.', notes: 'Oud, Vanilla, Soft Musk', price_per_ml: 190 },
  { category: 'signature-ouds', name: 'Oudh Al Jilani', tagline: 'A spiritual, earthy oud with a calm, meditative trail.', notes: 'Earthy Oud, Patchouli, Amber', price_per_ml: 200 },
  { category: 'signature-ouds', name: 'White Oudh', tagline: 'A lighter, creamier take on oud with floral warmth.', notes: 'White Oud, Milk Musk, Jasmine', price_per_ml: 180 },

  // Arabian Classics
  { category: 'arabian-classics', name: 'Musk Al Kaaba', tagline: 'A sacred white musk, soft as prayer and just as lasting.', notes: 'White Musk, Powder, Light Amber', price_per_ml: 120, featured: true },
  { category: 'arabian-classics', name: 'Ehsas Al Arab', tagline: 'The feeling of Arabia — warm spice over golden amber.', notes: 'Amber, Spice, Oud Accord', price_per_ml: 100 },
  { category: 'arabian-classics', name: 'Sultan', tagline: 'A commanding blend fit for the one who leads the room.', notes: 'Amber, Oud, Leather', price_per_ml: 110 },
  { category: 'arabian-classics', name: 'Maryam', tagline: 'A graceful rose-musk blend, elegant and deeply feminine.', notes: 'Rose, Jasmine, White Musk', price_per_ml: 130, featured: true },
  { category: 'arabian-classics', name: 'Eternal Love', tagline: 'A romantic floral-oud duet that lingers long after goodbye.', notes: 'Rose, Oud, Vanilla', price_per_ml: 140 },
  { category: 'arabian-classics', name: 'Green Bakhur', tagline: 'Fresh bakhur smoke lifted with green, herbal top notes.', notes: 'Bakhur, Green Herbs, Musk', price_per_ml: 90 },
  { category: 'arabian-classics', name: 'Swiss Bakhur', tagline: 'A refined, clean bakhur with a cool, crisp finish.', notes: 'Bakhur, Amber, Clean Musk', price_per_ml: 95 },

  // Bold & Modern
  { category: 'bold-modern', name: 'Infinity', tagline: 'An endless, modern trail built for long days and longer nights.', notes: 'Ambroxan, Musk, Citrus', price_per_ml: 100, featured: true },
  { category: 'bold-modern', name: 'Havok', tagline: 'Sharp, energetic and a little reckless — an everyday signature.', notes: 'Fresh Spice, Woods, Musk', price_per_ml: 50 },
  { category: 'bold-modern', name: 'Azarian', tagline: 'A bold, smoky-sweet blend with real staying power.', notes: 'Smoky Wood, Tobacco, Amber', price_per_ml: 90 }
];

const SIZES = [
  { ml: 3, label: '3ml · Traveler', multiplier: 1 },
  { ml: 6, label: '6ml · Signature', multiplier: 1, isDefault: true },
  { ml: 12, label: '12ml · Collector', multiplier: 0.92 }
];

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function seed() {
  const conn = await pool.getConnection();
  try {
    console.log('Seeding categories...');
    const categoryIds = {};
    for (const cat of categories) {
      await conn.query(
        `INSERT INTO categories (slug, name, description, sort_order) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), sort_order = VALUES(sort_order)`,
        [cat.slug, cat.name, cat.description, cat.sort_order]
      );
      const [[row]] = await conn.query('SELECT id FROM categories WHERE slug = ?', [cat.slug]);
      categoryIds[cat.slug] = row.id;
    }

    console.log('Seeding products...');
    for (const p of products) {
      const slug = slugify(p.name);
      await conn.query(
        `INSERT INTO products (category_id, slug, name, tagline, description, notes, price_per_ml, is_featured, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           category_id = VALUES(category_id), tagline = VALUES(tagline), description = VALUES(description),
           notes = VALUES(notes), price_per_ml = VALUES(price_per_ml), is_featured = VALUES(is_featured)`,
        [
          categoryIds[p.category],
          slug,
          p.name,
          p.tagline,
          p.description || `${p.name} is part of the Noorah collection, hand-selected and bottled in small batches.`,
          p.notes,
          p.price_per_ml,
          p.featured ? 1 : 0
        ]
      );
      const [[prod]] = await conn.query('SELECT id FROM products WHERE slug = ?', [slug]);

      await conn.query('DELETE FROM product_sizes WHERE product_id = ?', [prod.id]);
      for (const size of SIZES) {
        const price = Math.round(p.price_per_ml * size.ml * size.multiplier);
        await conn.query(
          `INSERT INTO product_sizes (product_id, ml, label, price, is_default) VALUES (?, ?, ?, ?, ?)`,
          [prod.id, size.ml, size.label, price, size.isDefault ? 1 : 0]
        );
      }
    }

    console.log('Seeding admin user...');
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD || 'noorah123';
    const hash = await bcrypt.hash(password, 10);
    await conn.query(
      `INSERT INTO admin_users (username, password_hash) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
      [username, hash]
    );

    console.log('Seed complete.');
    console.log(`Admin login -> username: "${username}", password: (from ADMIN_PASSWORD in .env)`);
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
