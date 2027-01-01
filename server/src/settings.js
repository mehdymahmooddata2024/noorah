const pool = require('./db');

const DEFAULTS = {
  whatsapp: '01531247293', phone: '', bkash: '', nagad: '', facebook: '',
  delivery_fee: 70, free_delivery_over: 2000, low_stock_at: 5, notice: ''
};
const NUMBERS = ['delivery_fee', 'free_delivery_over', 'low_stock_at'];
const PHONES = ['whatsapp', 'phone', 'bkash', 'nagad'];

async function getSettings() {
  const out = { ...DEFAULTS };
  const [rows] = await pool.query('SELECT name, value FROM settings');
  for (const { name, value } of rows) {
    if (name in out) out[name] = NUMBERS.includes(name) ? Number(value) : value;
  }
  return out;
}

// Returns { values } or { error } for the fields that were sent.
function checkSettings(input) {
  const values = {};
  for (const name of Object.keys(DEFAULTS)) {
    if (input[name] === undefined) continue;
    let v = String(input[name]).trim();
    if (NUMBERS.includes(name)) {
      if (!/^\d{1,6}$/.test(v)) return { error: 'Delivery and stock numbers must be whole numbers, 0 or more.' };
    } else if (PHONES.includes(name) && v) {
      v = v.replace(/[\s-]/g, '').replace(/^(\+?88)(?=01)/, '');
      if (!/^01[3-9]\d{8}$/.test(v)) return { error: `The ${name} number must look like 01XXXXXXXXX.` };
    } else if (name === 'facebook' && v && !/^https:\/\/[^\s"'<>]+$/.test(v)) {
      return { error: 'The Facebook link must start with https://' };
    }
    values[name] = v.slice(0, 300);
  }
  return { values };
}

async function saveSettings(values) {
  for (const [name, value] of Object.entries(values)) {
    await pool.query(
      'INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
      [name, value]
    );
  }
}

module.exports = { DEFAULTS, getSettings, checkSettings, saveSettings };
