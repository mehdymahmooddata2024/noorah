import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const SRC = '/audio/noorah-theme.mp3';
const VOLUME = 0.25; // the file itself is quiet too, because iPhones ignore this number
const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
const write = (store, key, value) => { try { store.setItem(key, value); } catch { /* private mode */ } };

// Soft music on every shop page. Browsers only allow sound after a visitor taps something,
// so it starts at the first tap. Turning it off is remembered for the next visit.
export default function Music() {
  const audio = useRef(null);
  const [on, setOn] = useState(() => read(window.localStorage, 'noorah_music') !== 'off');
  const [playing, setPlaying] = useState(false);
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith('/admin');
  // Shown once per visit on the home page, and only when the browser refused to start the music by itself
  const [blocked, setBlocked] = useState(false);
  const [entered, setEntered] = useState(() => read(window.sessionStorage, 'noorah_entered') === 'yes');
  const enterButton = useRef(null);
  const welcome = blocked && !entered && !playing && on && pathname === '/';
  const want = on && !inAdmin;

  function play(a) {
    a.volume = VOLUME;
    if (a.currentTime === 0) a.currentTime = Number(read(window.sessionStorage, 'noorah_music_at')) || 0;
    a.play().catch((err) => { if (err.name === 'NotAllowedError') setBlocked(true); }); // the next tap tries again
  }

  useEffect(() => {
    const a = audio.current;
    const otherSound = () => [...document.querySelectorAll('video')].some((v) => !v.muted && !v.paused && !v.ended);
    const start = () => {
      if (want && !document.hidden && !otherSound() && a.paused) play(a);
    };
    // The music button decides for itself, so a tap on it must not count here
    const tap = (e) => { if (!e.target.closest?.('.music-btn, .welcome')) start(); };
    // A reel with sound takes over, and the music comes back after it
    const videoPlays = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) a.pause(); };
    const videoStops = (e) => { if (e.target.tagName === 'VIDEO' && !e.target.muted) setTimeout(start, 400); };
    const visible = () => (document.hidden ? a.pause() : start());
    const leave = () => write(window.sessionStorage, 'noorah_music_at', String(a.currentTime));

    if (want) start(); else a.pause();
    // iPhones only report a click on links and buttons, so listen for the finger too
    const TAPS = ['click', 'touchend', 'pointerup', 'keydown'];
    TAPS.forEach((t) => document.addEventListener(t, tap));
    document.addEventListener('play', videoPlays, true);
    document.addEventListener('pause', videoStops, true);
    document.addEventListener('ended', videoStops, true);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', leave);
    return () => {
      TAPS.forEach((t) => document.removeEventListener(t, tap));
      document.removeEventListener('play', videoPlays, true);
      document.removeEventListener('pause', videoStops, true);
      document.removeEventListener('ended', videoStops, true);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('pagehide', leave);
    };
  }, [want]);

  useEffect(() => {
    if (!welcome) return undefined;
    enterButton.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [welcome]);

  function enter(withMusic) {
    write(window.sessionStorage, 'noorah_entered', 'yes');
    setEntered(true);
    if (withMusic) {
      play(audio.current);
    } else {
      write(window.localStorage, 'noorah_music', 'off');
      setOn(false);
    }
  }

  function toggle() {
    // Go by what the visitor hears: silent means play, even if the browser blocked the start
    write(window.localStorage, 'noorah_music', playing ? 'off' : 'on');
    setOn(!playing);
    if (playing) audio.current.pause(); else play(audio.current);
  }

  return (
    <>
      <audio ref={audio} src={SRC} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {welcome && (
        <div className="welcome" role="dialog" aria-modal="true" aria-label="Welcome to Noorah" onClick={() => enter(true)} onKeyDown={(e) => { if (e.key === 'Escape') enter(false); }}>
          <img src="/images/logo.png" alt="" width="96" height="96" />
          <p className="welcome-name">Noorah</p>
          <p className="slogan">Mystic Potion</p>
          <button ref={enterButton} type="button" className="btn welcome-enter" onClick={(e) => { e.stopPropagation(); enter(true); }}>Enter</button>
          <button type="button" className="welcome-quiet" onClick={(e) => { e.stopPropagation(); enter(false); }}>Enter without music</button>
        </div>
      )}
      {!inAdmin && !welcome && (
        <button type="button" className={`music-btn ${playing ? 'is-playing' : ''}`} onClick={toggle}>
          <span aria-hidden="true">♪</span> {playing ? 'Music on' : 'Play music'}
        </button>
      )}
    </>
  );
}
