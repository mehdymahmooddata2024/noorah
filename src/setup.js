// First-time setup only: creates the tables, then loads products and the admin user.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const fs = require('fs');
const pool = require('./db');

async function setup() {
  if (!process.env.DB_PASSWORD || !process.env.ADMIN_PASSWORD) {
    throw new Error('Fill in DB_PASSWORD and ADMIN_PASSWORD in .env first.');
  }
  const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8');
  // Hosting creates the database itself, so start at the first table.
  const tables = sql.slice(sql.indexOf('CREATE TABLE'));
  for (const stmt of tables.split(';').map((s) => s.trim()).filter(Boolean)) {
    await pool.query(stmt);
  }
  const [[row]] = await pool.query('SELECT COUNT(*) AS n FROM products');
  if (row.n > 0) {
    console.log('Products already exist, nothing changed.');
    return pool.end();
  }
  require('./seed');
}

setup().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
