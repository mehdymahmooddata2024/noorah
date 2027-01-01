import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const ON_HOME = 8;

function Reel({ reel, showAi, playing, onPlay, onStop }) {
  const video = useRef(null);

  useEffect(() => {
    if (playing) video.current?.play().catch(() => {});
  }, [playing]);

  return (
    <figure className={`reel ${reel.is_wide ? 'reel-wide' : ''}`}>
      <div className="reel-frame">
        {playing ? (
          <video ref={video} src={reel.video_url} poster={reel.cover_url} controls playsInline onEnded={onStop} aria-label={reel.title} />
        ) : (
          <button type="button" onClick={onPlay} aria-label={`Play the reel: ${reel.title}`}>
            <img src={reel.cover_url} alt="" loading="lazy" />
            <span className="reel-play" aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <figcaption>{reel.title}{showAi && !!reel.is_ai && <small>Made with AI</small>}</figcaption>
    </figure>
  );
}

// The reels come from the admin panel.
// strip: one row to swipe through (home page). Otherwise every reel is shown in rows.
export default function Reels({ strip = false }) {
  const [playing, setPlaying] = useState(null);
  const [reels, setReels] = useState([]);

  useEffect(() => {
    api.get('/reels').then((res) => setReels(res.data)).catch(() => {});
  }, []);

  if (strip && reels.length === 0) return null;
  const allAi = reels.length > 0 && reels.every((r) => r.is_ai);

  return (
    <section className="reels">
      <div className="section-head">
        <span className="eyebrow">Watch</span>
        <h2>Noorah Reels</h2>
        <p>Tap a reel to play it with sound.</p>
      </div>
      <div className={strip ? 'reel-strip' : 'reel-rows'} {...(strip ? { tabIndex: 0, role: 'group', 'aria-label': 'Reels, scroll sideways for more' } : {})}>
        {(strip ? reels.slice(0, ON_HOME) : reels).map((r) => (
          <Reel key={r.id} reel={r} showAi={!allAi} playing={playing === r.id} onPlay={() => setPlaying(r.id)} onStop={() => setPlaying(null)} />
        ))}
      </div>
      <p className="reels-more">
        {strip ? <Link to="/reels">See all reels</Link> : <Link to="/shop" className="btn btn-solid">Shop the Collection</Link>}
      </p>
      {allAi && <p className="reels-note">These reels are made with AI and animation.</p>}
    </section>
  );
}
