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

// Runs once ever, so a reel deleted in the admin panel stays deleted
async function addFirstReels() {
  const [first] = await pool.query("INSERT IGNORE INTO settings (name, value) VALUES ('first_reels_added', 'yes')");
  if (first.affectedRows === 0) return;
  await pool.query(
    'INSERT INTO reels (title, video_url, cover_url, is_wide, is_ai, sort_order) VALUES ?',
    [FIRST_REELS.map(([id, title, wide], i) => [title, `/video/reels/${id}.mp4`, `/video/reels/${id}.jpg`, wide, 1, i + 1])]
  );
}

module.exports = { addFirstReels };
