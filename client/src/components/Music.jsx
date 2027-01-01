import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const SRC = '/audio/noorah-theme.mp3';
const VOLUME = 0.3;
const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
const write = (store, key, value) => { try { store.setItem(key, value); } catch { /* private mode */ } };

// Soft music on every shop page. Browsers only allow sound after a visitor taps something,
// so it starts at the first tap. Turning it off is remembered for the next visit.
export default function Music() {
  const audio = useRef(null);
  const [on, setOn] = useState(() => read(window.localStorage, 'noorah_music') !== 'off');
  const [playing, setPlaying] = useState(false);
  const inAdmin = useLocation().pathname.startsWith('/admin');
  const want = on && !inAdmin;

  useEffect(() => {
    const a = audio.current;
    const otherSound = () => [...document.querySelectorAll('video')].some((v) => !v.muted && !v.paused && !v.ended);
    const start = () => {
      if (!want || document.hidden || otherSound() || !a.paused) return;
      a.volume = VOLUME;
      if (a.currentTime === 0) a.currentTime = Number(read(window.sessionStorage, 'noorah_music_at')) || 0;
      a.play().catch(() => {}); // not allowed yet: the next tap tries again
    };
    // A reel with sound takes over, and the music comes back after it
    const videoPlays = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) a.pause(); };
    const videoStops = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) setTimeout(start, 400); };
    const visible = () => (document.hidden ? a.pause() : start());
    const leave = () => write(window.sessionStorage, 'noorah_music_at', String(a.currentTime));

    if (want) start(); else a.pause();
    document.addEventListener('click', start);
    document.addEventListener('keydown', start);
    document.addEventListener('play', videoPlays, true);
    document.addEventListener('pause', videoStops, true);
    document.addEventListener('ended', videoStops, true);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', leave);
    return () => {
      document.removeEventListener('click', start);
      document.removeEventListener('keydown', start);
      document.removeEventListener('play', videoPlays, true);
      document.removeEventListener('pause', videoStops, true);
      document.removeEventListener('ended', videoStops, true);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('pagehide', leave);
    };
  }, [want]);

  function toggle() {
    write(window.localStorage, 'noorah_music', on ? 'off' : 'on');
    setOn(!on);
  }

  return (
    <>
      <audio ref={audio} src={SRC} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {!inAdmin && (
        <button type="button" className={`music-btn ${playing ? 'is-playing' : ''}`} onClick={toggle} aria-pressed={on} aria-label={on ? 'Turn music off' : 'Turn music on'}>
          <span aria-hidden="true">♪</span> {on ? 'Music on' : 'Music off'}
        </button>
      )}
    </>
  );
}
