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

  function play(a) {
    a.volume = VOLUME;
    if (a.currentTime === 0) a.currentTime = Number(read(window.sessionStorage, 'noorah_music_at')) || 0;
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

  function toggle() {
    // Go by what the visitor hears: silent means play, even if the browser blocked the start
    write(window.localStorage, 'noorah_music', playing ? 'off' : 'on');
    setOn(!playing);
    if (playing) audio.current.pause(); else play(audio.current);
  }

  return (
    <>
      <audio ref={audio} src={SRC} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {!inAdmin && (
        <button type="button" className={`music-btn ${playing ? 'is-playing' : ''}`} onClick={toggle}>
          <span aria-hidden="true">♪</span> {playing ? 'Music on' : 'Play music'}
        </button>
      )}
    </>
  );
}
