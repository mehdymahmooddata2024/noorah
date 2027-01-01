import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// Each reel is /video/reels/<id>.mp4 with a cover picture <id>.jpg
const REELS = [
  { id: 'floral-evening', title: 'A soft evening', wide: true },
  { id: 'meet-noorah', title: 'Meet Noorah' },
  { id: 'marble-bottle', title: 'Gold on marble' },
  { id: 'morning-walk', title: 'Morning walk', wide: true },
  { id: 'first-impression', title: 'First impression' },
  { id: 'black-dress', title: 'Evening elegance', wide: true },
  { id: 'one-touch', title: 'One touch' },
  { id: 'signature-cartoon', title: 'Wear your signature' }
];

function Reel({ reel, playing, onPlay, onStop }) {
  const video = useRef(null);

  useEffect(() => {
    if (playing) video.current?.play().catch(() => {});
  }, [playing]);

  const src = `/video/reels/${reel.id}`;
  return (
    <figure className={`reel ${reel.wide ? 'reel-wide' : ''}`}>
      <div className="reel-frame">
        {playing ? (
          <video ref={video} src={`${src}.mp4`} poster={`${src}.jpg`} controls playsInline onEnded={onStop} aria-label={reel.title} />
        ) : (
          <button type="button" onClick={onPlay} aria-label={`Play the reel: ${reel.title}`}>
            <img src={`${src}.jpg`} alt="" loading="lazy" />
            <span className="reel-play" aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <figcaption>{reel.title}</figcaption>
    </figure>
  );
}

// strip: one row to swipe through (home page). Otherwise every reel is shown in rows.
export default function Reels({ strip = false }) {
  const [playing, setPlaying] = useState(null);

  return (
    <section className="reels">
      <div className="section-head">
        <span className="eyebrow">Watch</span>
        <h2>Noorah Reels</h2>
        <p>Tap a reel to play it with sound.</p>
      </div>
      <div className={strip ? 'reel-strip' : 'reel-rows'} {...(strip ? { tabIndex: 0, role: 'group', 'aria-label': 'Reels, scroll sideways for more' } : {})}>
        {REELS.map((r) => (
          <Reel key={r.id} reel={r} playing={playing === r.id} onPlay={() => setPlaying(r.id)} onStop={() => setPlaying(null)} />
        ))}
      </div>
      <p className="reels-more">
        {strip ? <Link to="/reels">See all reels</Link> : <Link to="/shop" className="btn btn-solid">Shop the Collection</Link>}
      </p>
      <p className="reels-note">These reels are made with AI and animation.</p>
    </section>
  );
}
