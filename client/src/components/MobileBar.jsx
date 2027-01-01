import { NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { waLink } from '../format';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

// Phone menu at the bottom of the screen, in reach of the thumb. The product page shows its
// own buy bar there instead, and the checkout shows nothing so the form has the whole screen.
export default function MobileBar() {
  const { totalCount } = useCart();
  const { settings } = useSettings();
  const { pathname } = useLocation();
  if (pathname.startsWith('/shop/') || pathname === '/checkout') return null;

  return (
    <nav className="mobile-bar" aria-label="Quick menu">
      <NavLink to="/" end><Icon d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />Home</NavLink>
      <NavLink to="/shop"><Icon d="M10 3h4v4h-4zM8 7h8l2 4v10H6V11zM6 14h12" />Shop</NavLink>
      <NavLink to="/reels"><Icon d="M4 5h16v14H4zM10 9l5 3-5 3z" />Reels</NavLink>
      {settings.whatsapp && (
        <a href={waLink(settings.whatsapp, 'Hello Noorah, I want to order a perfume.')} target="_blank" rel="noreferrer"><Icon d="M4 20l1.3-4A8 8 0 1 1 8 18.800zM9 10h6M9 13h4" />WhatsApp</a>
      )}
      <NavLink to="/cart"><Icon d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0" />Cart{totalCount > 0 && <span className="bar-count" key={totalCount}>{totalCount}</span>}</NavLink>
    </nav>
  );
}
