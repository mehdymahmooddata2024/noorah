const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'noorah',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  // MySQL 8's default caching_sha2_password plugin needs this for plaintext
  // (non-TLS) connections. Safe here since DB_HOST is localhost-only in dev.
  allowPublicKeyRetrieval: true
});

module.exports = pool;
