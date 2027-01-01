import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';
import { markOwner, visitKeys } from '../visit';

const post = (url, data) => navigator.sendBeacon?.(url, new Blob([JSON.stringify(data)], { type: 'application/json' }));

// Tells the admin panel which pages are opened and for how long. Shows nothing.
export default function VisitCounter() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith('/admin')) { markOwner(); return undefined; }
    const keys = visitKeys();
    if (!keys) return undefined;
    let view = null;
    let shown = 0;
    let since = document.hidden ? 0 : Date.now();
    let left = false;

    function save() {
      if (since) shown += Date.now() - since;
      since = 0;
      if (view && shown >= 1000) { post('/api/visits/time', { visit: keys.visit, view, seconds: Math.round(shown / 1000) }); shown = 0; }
    }
    const change = () => { if (document.hidden) save(); else since = Date.now(); };

    // A moment's wait, so a page that only flashes by (or React's test run) isn't counted
    const timer = setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      let referrer = '';
      try { referrer = document.referrer ? new URL(document.referrer).hostname : ''; } catch { /* odd address */ }
      api.post('/visits/view', { ...keys, path: pathname, referrer, campaign: query.get('utm_source') || '', fb: query.has('fbclid') })
        .then((res) => { view = res.data.view; if (left) save(); })
        .catch(() => {});
    }, 400);
    document.addEventListener('visibilitychange', change);
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      left = true;
      save();
      document.removeEventListener('visibilitychange', change);
      window.removeEventListener('pagehide', save);
    };
  }, [pathname]);

  return null;
}
