// The visit counter's side in the browser: random numbers only, nothing about the person.
const HALF_HOUR = 30 * 60 * 1000;
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

// The owner's own visits are not counted: any browser that opened the admin panel is left out.
export function isOwner() {
  try { return Boolean(localStorage.getItem('noorah_owner') || localStorage.getItem('noorah_admin_token')); } catch { return false; }
}
export function markOwner() {
  try { localStorage.setItem('noorah_owner', 'yes'); } catch { /* private mode */ }
}
const off = () => isOwner() || navigator.globalPrivacyControl === true || navigator.webdriver === true;

// A visit ends after half an hour without opening a page
export function visitKeys() {
  if (off()) return null;
  try {
    const visitor = localStorage.getItem('noorah_visitor') || random();
    localStorage.setItem('noorah_visitor', visitor);
    const [key, at] = (localStorage.getItem('noorah_visit') || '').split(' ');
    const visit = key && Date.now() - Number(at) < HALF_HOUR ? key : random();
    localStorage.setItem('noorah_visit', `${visit} ${Date.now()}`);
    return { visitor, visit };
  } catch {
    return null; // no storage, so nothing is counted
  }
}
