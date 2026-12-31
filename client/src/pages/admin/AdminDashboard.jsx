import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import SalesChart from '../../components/SalesChart';
import { useSettings } from '../../context/SettingsContext';
import { dateTime, money } from '../../format';
import api from '../../api';

function Stat({ to, label, value, note }) {
  return (
    <Link to={to} className="card stat">
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      <span className="stat-note">{note}</span>
    </Link>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  const { settings } = useSettings();

  useEffect(() => {
    api.get('/admin/stats').then((res) => setStats(res.data)).catch(() => setError(true));
  }, []);

  if (!stats) {
    return <AdminLayout title="Dashboard"><p>{error ? 'Could not load the numbers. Please refresh the page.' : 'Loading…'}</p></AdminLayout>;
  }

  const missing = [['bkash', 'bKash'], ['nagad', 'Nagad'], ['whatsapp', 'WhatsApp']].filter(([k]) => !settings[k]).map(([, n]) => n);
  const sales14 = stats.days.reduce((sum, d) => sum + d.sales, 0);

  return (
    <AdminLayout title="Dashboard">
      {missing.length > 0 && (
        <div className="alert alert-info">
          Customers can't see your {missing.join(', ')} number yet. <Link to="/admin/settings">Add it in Settings</Link>
        </div>
      )}

      {stats.stock.low + stats.stock.sold_out > 0 && (
        <div className="alert alert-info">
          Stock: {stats.stock.sold_out} sold out, {stats.stock.low} running low. <Link to="/admin/inventory?show=refill">See what to refill</Link>
        </div>
      )}

      <div className="stat-grid">
        <Stat to="/admin/orders" label="Today" value={money(stats.today.sales)} note={`${stats.today.orders} order${stats.today.orders === 1 ? '' : 's'}`} />
        <Stat to="/admin/orders" label="This month" value={money(stats.month_sales)} note="All orders except cancelled" />
        <Stat to="/admin/orders?status=delivered" label="Delivered sales" value={money(stats.received)} note={`${stats.counts.delivered} delivered in total`} />
        <Stat to="/admin/orders?status=pending" label="Waiting for you" value={stats.counts.pending} note="Pending orders" />
        <Stat to="/admin/messages" label="New messages" value={stats.unread_messages} note="Not read yet" />
        <Stat to="/admin/products" label="Products on sale" value={stats.products.active} note={`of ${stats.products.total} products`} />
      </div>

      <section className="card admin-card">
        <div className="card-head"><h3>Sales, last 14 days</h3><span>{money(sales14)} in total</span></div>
        <SalesChart days={stats.days} />
      </section>

      <div className="admin-two">
        <section className="card admin-card">
          <div className="card-head"><h3>Latest orders</h3><Link to="/admin/orders">See all</Link></div>
          {stats.recent.length === 0 && <p>No orders yet.</p>}
          {stats.recent.map((o) => (
            <Link key={o.id} to={`/admin/orders?open=${o.id}`} className="list-row">
              <span><strong>{o.customer_name}</strong><small>{dateTime(o.created_at)}</small></span>
              <span className="list-end">{money(o.total)}<span className={`status-badge status-${o.status}`}>{o.status}</span></span>
            </Link>
          ))}
        </section>

        <section className="card admin-card">
          <div className="card-head"><h3>Best sellers</h3></div>
          {stats.top.length === 0 && <p>Your best sellers will show here after the first orders.</p>}
          {stats.top.map((t) => (
            <div key={t.name} className="list-row">
              <span><strong>{t.name}</strong><small>{t.sold} sold</small></span>
              <span className="list-end">{money(t.sales)}</span>
            </div>
          ))}
        </section>
      </div>
    </AdminLayout>
  );
}
