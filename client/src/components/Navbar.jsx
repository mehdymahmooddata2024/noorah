import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { totalCount } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className={`navbar ${open ? 'open' : ''}`}>
      <div className="navbar-inner">
        <NavLink to="/" className="brand" onClick={() => setOpen(false)}>
          <img src="/images/logo.png" alt="Noorah logo" />
          Noorah
        </NavLink>

        <ul className="nav-links">
          <li><NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink></li>
          <li><NavLink to="/shop" onClick={() => setOpen(false)}>Shop</NavLink></li>
          <li><NavLink to="/reels" onClick={() => setOpen(false)}>Reels</NavLink></li>
          <li><NavLink to="/articles" onClick={() => setOpen(false)}>Articles</NavLink></li>
          <li><NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink></li>
          <li><NavLink to="/faq" onClick={() => setOpen(false)}>FAQ</NavLink></li>
          <li><NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink></li>
        </ul>

        <div className="nav-right">
          <span id="music-slot" />
          <NavLink to="/cart" className="cart-pill">
            Cart{totalCount > 0 && <span className="count" key={totalCount}>{totalCount}</span>}
          </NavLink>
          <button className="nav-toggle" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open}>
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}
