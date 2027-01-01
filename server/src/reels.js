const pool = require('./db');

// The reels that came with the site. Their files are part of the site (client/public/video/reels);
// reels added in the admin panel are kept in uploads/.
const FIRST_REELS = [
  ['floral-evening', 'A soft evening', 1],
  ['meet-noorah', 'Meet Noorah', 0],
  ['marble-bottle', 'Gold on marble', 0],
  ['morning-walk', 'Morning walk', 1],
  ['first-impression', 'First impression', 0],
  ['black-dress', 'Evening elegance', 1],
  ['one-touch', 'One touch', 0],
  ['signature-cartoon', 'Wear your signature', 0]
];

// Added on 1 January 2027, shown before the first ones
const NEW_REELS = [
  ['four-sprays', 'Four new scents', 1],
  ['golden-hour', 'Golden hour', 0],
  ['mythical-elixir', 'The mythical elixir', 1]
];

// Each set is added once ever, so a reel deleted in the admin panel stays deleted
async function addOnce(name, reels, firstPlace) {
  const [added] = await pool.query("INSERT IGNORE INTO settings (name, value) VALUES (?, 'yes')", [name]);
  if (added.affectedRows === 0) return;
  await pool.query(
    'INSERT INTO reels (title, video_url, cover_url, is_wide, is_ai, sort_order) VALUES ?',
    [reels.map(([id, title, wide], i) => [title, `/video/reels/${id}.mp4`, `/video/reels/${id}.jpg`, wide, 1, firstPlace + i])]
  );
}

async function addSiteReels() {
  await addOnce('first_reels_added', FIRST_REELS, 1);
  const [[{ first }]] = await pool.query('SELECT COALESCE(MIN(sort_order), 1) AS first FROM reels');
  await addOnce('reels_2027_01_added', NEW_REELS, first - NEW_REELS.length);
}

module.exports = { addSiteReels };
