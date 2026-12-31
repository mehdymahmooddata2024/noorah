import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout({ children }) {
  const { logout, username } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand" style={{ fontSize: '1.2rem' }}>
          <img src="/images/logo.png" alt="Noorah" style={{ height: 32, width: 32 }} />
          Noorah
        </div>
        <nav>
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? 'active' : '')}>Dashboard</NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'active' : '')}>Orders</NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'active' : '')}>Products</NavLink>
        </nav>
        <div style={{ marginTop: 40, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Signed in as {username}
          <button className="btn btn-ghost btn-small" style={{ width: '100%', marginTop: 10 }} onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
