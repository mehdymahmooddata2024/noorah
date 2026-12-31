const pool = require('./db');
const { addFirstSprays } = require('./sprays');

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
  await addColumn('products', 'image_url', 'VARCHAR(200) NULL');
  await addColumn('orders', 'admin_note', 'TEXT NULL');
  await addFirstSprays();
}

module.exports = migrate;
