import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';

const SRC = '/audio/noorah-theme.mp3';
const VOLUME = 0.25; // the file itself is quiet too, because iPhones ignore this number
const OFF = 'noorah_music_off';
const AT = 'noorah_music_at';
// Kept for this visit only, so the music plays again the next time someone opens the site
const read = (key) => { try { return window.sessionStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { window.sessionStorage.setItem(key, value); } catch { /* private mode */ } };

// The moments a browser may accept as the visitor using the page. Scrolling and moving the mouse don't count.
const TAPS = ['pointerdown', 'mousedown', 'pointerup', 'touchend', 'click', 'keydown'];

// Soft music on every shop page. It starts as the page opens if the browser allows that,
// otherwise at the visitor's first tap, click or key press anywhere.
export default function Music() {
  const audio = useRef(null);
  const [on, setOn] = useState(() => read(OFF) !== 'yes');
  const [playing, setPlaying] = useState(false);
  const [slot, setSlot] = useState(null);
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith('/admin');

  // The button lives in the page header, where it never covers the shop
  useLayoutEffect(() => setSlot(document.getElementById('music-slot')), [pathname]);

  const want = on && !inAdmin;

  function play(a) {
    a.volume = VOLUME;
    if (a.currentTime === 0) a.currentTime = Number(read(AT)) || 0;
    a.play().catch(() => {}); // not allowed yet: the next tap tries again
  }

  useEffect(() => {
    const a = audio.current;
    const otherSound = () => [...document.querySelectorAll('video')].some((v) => !v.muted && !v.paused && !v.ended);
    const start = () => {
      if (want && !document.hidden && !otherSound() && a.paused) play(a);
    };
    // The music button decides for itself, so a tap on it must not count here
    const tap = (e) => { if (!e.target.closest?.('.music-btn')) start(); };
    // A reel with sound takes over, and the music comes back after it
    const videoPlays = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) a.pause(); };
    const videoStops = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) setTimeout(start, 400); };
    const visible = () => (document.hidden ? a.pause() : start());
    const leave = () => write(AT, String(a.currentTime));

    if (want) start(); else a.pause();
    TAPS.forEach((t) => document.addEventListener(t, tap, true));
    document.addEventListener('play', videoPlays, true);
    document.addEventListener('pause', videoStops, true);
    document.addEventListener('ended', videoStops, true);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', leave);
    return () => {
      TAPS.forEach((t) => document.removeEventListener(t, tap, true));
      document.removeEventListener('play', videoPlays, true);
      document.removeEventListener('pause', videoStops, true);
      document.removeEventListener('ended', videoStops, true);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('pagehide', leave);
    };
  }, [want]);

  function toggle() {
    // Go by what the visitor hears: silent means play, even if the browser blocked the start
    write(OFF, playing ? 'yes' : 'no');
    setOn(!playing);
    if (playing) audio.current.pause(); else play(audio.current);
  }

  return (
    <>
      <audio ref={audio} src={SRC} loop preload="auto" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {!inAdmin && slot && createPortal(
        <button type="button" className={`music-btn ${playing ? 'is-playing' : ''}`} onClick={toggle} title={playing ? 'Music on' : 'Play music'} aria-label={playing ? 'Turn music off' : 'Play music'}>
          <span aria-hidden="true">♪</span>
        </button>,
        slot
      )}
    </>
  );
}
