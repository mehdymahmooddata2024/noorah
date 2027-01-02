const pool = require('./db');
const { addFirstSprays, addSpray15ml, makeSpray15mlDefault, restoreAquaMist } = require('./sprays');
const { addSiteReels } = require('./reels');
const { createTables: createVisitTables } = require('./visits');

// Adds what newer versions need to an existing database. Safe to run on every start.
async function addColumn(table, column, type) {
  const [rows] = await pool.query(
    'SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
    [table, column]
  );
  if (rows.length > 0) return;
  try {
    await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') throw err; // another app process added it first
  }
}

async function migrate() {
  await pool.query('CREATE TABLE IF NOT EXISTS settings (name VARCHAR(40) PRIMARY KEY, value VARCHAR(300) NOT NULL)');
  // 1 = spray, 0 = attar. On the collection, so a perfume always has the type of the collection it is in.
  await addColumn('categories', 'is_spray', 'TINYINT(1) NOT NULL DEFAULT 0');
  await addColumn('products', 'image_url', 'VARCHAR(200) NULL');
  await addColumn('orders', 'admin_note', 'TEXT NULL');
  await addColumn('product_sizes', 'stock', 'INT NULL');
  await addColumn('order_items', 'size_id', 'INT NULL');
  await addColumn('order_items', 'stock_taken', 'INT NOT NULL DEFAULT 0');
  await pool.query(`CREATE TABLE IF NOT EXISTS stock_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    size_id INT NOT NULL,
    product_name VARCHAR(120) NOT NULL,
    size_ml INT NOT NULL,
    change_by INT NOT NULL,
    stock_after INT NULL,
    reason VARCHAR(20) NOT NULL,
    note VARCHAR(200) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  const [dated] = await pool.query(
    "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'stock_log' AND index_name = 'idx_log_size'"
  );
  if (dated.length === 0) {
    await pool.query('CREATE INDEX idx_log_size ON stock_log (size_id, reason, created_at)').catch((err) => {
      if (err.code !== 'ER_DUP_KEYNAME') throw err; // another app process added it first
    });
  }
  await pool.query(`CREATE TABLE IF NOT EXISTS reels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(80) NOT NULL,
    video_url VARCHAR(200) NOT NULL,
    cover_url VARCHAR(200) NOT NULL,
    is_wide TINYINT(1) NOT NULL DEFAULT 0,
    is_ai TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  await createVisitTables();
  await addSiteReels();
  await addFirstSprays();
  await pool.query("UPDATE categories SET is_spray = 1 WHERE slug = 'perfume-sprays'");
  await addSpray15ml();
  await makeSpray15mlDefault();
  await restoreAquaMist();
}

module.exports = migrate;
