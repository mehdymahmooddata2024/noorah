const crypto = require('crypto');

// Order pages are public, so the number must not be guessable.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateOrderNumber() {
  const ymd = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).replace(/-/g, '');
  const rand = Array.from(crypto.randomBytes(7), (b) => ALPHABET[b % 32]).join('');
  return `NRH-${ymd}-${rand}`;
}

module.exports = { generateOrderNumber };
