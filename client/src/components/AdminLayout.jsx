import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/visitors', label: 'Visitors' },
  { to: '/admin/orders', label: 'Orders', badge: 'pending' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/inventory', label: 'Inventory', badge: 'stock' },
  { to: '/admin/reels', label: 'Reels' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/messages', label: 'Messages', badge: 'messages' },
  { to: '/admin/settings', label: 'Settings' }
];

export default function AdminLayout({ title, actions, children }) {
  const { logout, username } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [badges, setBadges] = useState({});

  useEffect(() => {
    function load() {
      api.get('/admin/stats')
        .then((res) => setBadges({ pending: res.data.counts.pending, messages: res.data.unread_messages, stock: res.data.stock.low + res.data.stock.sold_out }))
        .catch(() => {});
    }
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener('admin-changed', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('admin-changed', load);
    };
  }, [pathname]);

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand">
          <img src="/images/logo.png" alt="" />
          Noorah
        </div>
        <nav>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.label}
              {badges[l.badge] > 0 && <span className="nav-badge">{badges[l.badge]}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="admin-user">
          <a href="/" target="_blank" rel="noreferrer">View shop ↗</a>
          <span>Signed in as {username}</span>
          <button className="btn btn-ghost btn-small" onClick={handleLogout}>Log Out</button>
        </div>
      </aside>
      <main className="admin-main">
        <div className="admin-head">
          <h2>{title}</h2>
          {actions && <div className="admin-actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
