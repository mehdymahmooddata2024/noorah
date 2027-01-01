import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { dateTime } from '../../format';
import { downloadCsv } from '../../csv';
import { useArticles } from '../../articles';
import api from '../../api';

const PERIODS = [[1, 'Today'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']];
const PAGES = { '/': 'Home', '/shop': 'Shop', '/cart': 'Cart', '/checkout': 'Checkout', '/order': 'Order placed', '/reels': 'Reels', '/articles': 'Articles', '/about': 'About', '/faq': 'FAQ', '/contact': 'Contact' };

const time = (s) => (s < 60 ? `${Math.round(s)} sec` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} sec`);
const nice = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function DayChart({ days }) {
  const [active, setActive] = useState(null);
  const top = Math.max(4, ...days.map((d) => d.visitors));
  const max = Math.ceil(top / 2) * 2;
  const shown = days[active];
  const every = Math.ceil(days.length / 6);
  return (
    <div className="chart">
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        {[1, 0.5, 0].map((f) => <div key={f} className="chart-line" style={{ bottom: `${f * 100}%` }}><span>{max * f}</span></div>)}
        <div className="chart-bars">
          {days.map((d, i) => (
            <button key={d.day} type="button" className="chart-col" aria-label={`${nice(d.day)}: ${many(d.visitors, 'visitor')}, ${many(d.visits, 'visit')}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
              <span className="chart-bar" style={{ height: `${(d.visitors / max) * 100}%` }} />
            </button>
          ))}
        </div>
        {shown && (
          <div className="chart-tip" style={{ left: `${Math.min(88, Math.max(12, ((active + 0.5) / days.length) * 100))}%` }}>
            <strong>{many(shown.visitors, 'visitor')}</strong>{nice(shown.day)} · {many(shown.visits, 'visit')}
          </div>
        )}
      </div>
      <div className="chart-days">{days.map((d, i) => <span key={d.day}>{i % every === 0 ? nice(d.day) : ''}</span>)}</div>
    </div>
  );
}

function Share({ title, rows, total }) {
  return (
    <section className="card admin-card">
      <div className="card-head"><h3>{title}</h3><span>visitors</span></div>
      {rows.map((r) => (
        <div key={r.name} className="share-row">
          <span>{r.name}{r.orders > 0 && <small>{many(r.orders, 'order')}</small>}</span><strong>{r.visitors}</strong>
          <div className="free-track"><i style={{ width: `${(r.visitors / Math.max(1, total)) * 100}%` }} /></div>
        </div>
      ))}
    </section>
  );
}

export default function AdminVisitors() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const articles = useArticles();

  useEffect(() => {
    let current = true;
    const load = () => api.get('/visits/report', { params: { days } })
      .then((res) => { if (current) { setData(res.data); setError(''); } })
      .catch((err) => { if (current) setError(err.response?.data?.error || 'Could not load the visitors. Please try again.'); });
    setData(null);
    load();
    const timer = setInterval(load, 30000);
    return () => { current = false; clearInterval(timer); };
  }, [days]);

  function pageName(path) {
    if (PAGES[path]) return PAGES[path];
    const slug = path.split('/')[2];
    if (path.startsWith('/shop/')) return data.products[slug] || path;
    if (path.startsWith('/articles/')) return articles?.find((a) => a.slug === slug)?.title || path;
    return path;
  }

  const exportCsv = () => downloadCsv(`noorah-visitors-${days}-days.csv`, ['Started', 'Visitor', 'Visit number', 'Came from', 'Device', 'Browser', 'Pages', 'Time (sec)', 'Order'],
    data.visits.map((v) => [dateTime(v.started_at * 1000), v.visitor_no, v.visit_no, v.source, v.device, v.browser, v.pages.map((p) => pageName(p.path)).join(' > '), v.pages.reduce((n, p) => n + p.seconds, 0), v.order_number || '']));

  return (
    <AdminLayout title="Visitors" actions={<button type="button" className="btn btn-small btn-ghost" disabled={!data?.visits.length} onClick={exportCsv}>Export CSV</button>}>
      <div className="category-tabs admin-tabs">
        {PERIODS.map(([n, label]) => <button key={n} type="button" aria-pressed={days === n} className={days === n ? 'active' : ''} onClick={() => setDays(n)}>{label}</button>)}
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <div className="stat-grid stat-grid-4">
            <div className="card stat"><span className="stat-label">On the site now</span><strong>{data.online}</strong><span className="stat-note">In the last 5 minutes</span></div>
            <div className="card stat"><span className="stat-label">Visitors</span><strong>{data.visitors}</strong><span className="stat-note">{data.returning} came more than once</span></div>
            <div className="card stat"><span className="stat-label">Pages opened</span><strong>{data.views}</strong><span className="stat-note">{many(data.visit_count, 'visit')}, about {time(data.visit_count ? data.seconds / data.visit_count : 0)} each</span></div>
            <div className="card stat"><span className="stat-label">Visits with an order</span><strong>{data.orders}</strong><span className="stat-note">{data.visit_count ? ((data.orders / data.visit_count) * 100).toFixed(1) : 0}% of visits</span></div>
          </div>

          {data.visits.length === 0 ? <p>No visitors in this period yet. Your own visits are not counted.</p> : (
            <>
              {days > 1 && <section className="card admin-card"><div className="card-head"><h3>Visitors each day</h3></div><DayChart days={data.by_day} /></section>}

              <section className="card admin-card">
                <div className="card-head"><h3>Pages</h3><span>most opened first</span></div>
                <div className="table-wrap">
                  <table className="admin-table report-table">
                    <thead><tr><th>Page</th><th>Opened</th><th>Visitors</th><th>Average time</th></tr></thead>
                    <tbody>
                      {data.pages.map((p) => (
                        <tr key={p.path}>
                          <td><strong>{pageName(p.path)}</strong><small>{p.path}</small></td><td>{p.views}</td><td>{p.visitors}</td><td>{Number(p.timed) ? time(p.seconds / p.timed) : '–'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="admin-two">
                <Share title="Where they came from" rows={data.sources} total={data.visitors} />
                <Share title="What they used" rows={data.devices} total={data.visitors} />
              </div>

              <section className="card admin-card">
                <div className="card-head"><h3>Each visit</h3><span>{data.visits.length === 100 ? 'latest 100' : many(data.visits.length, 'visit')}</span></div>
                {data.visits.map((v) => (
                  <div key={v.id} className="visit">
                    <button type="button" className="visit-head" aria-expanded={open === v.id} onClick={() => setOpen(open === v.id ? null : v.id)}>
                      <span>
                        <strong>{v.customer_name || `Visitor ${v.visitor_no}`}</strong>
                        {data.now - v.last_at < 300 && <span className="status-badge status-confirmed">here now</span>}
                        {v.order_number && <span className="status-badge status-delivered">ordered</span>}
                        <small>{v.source} · {v.device}{v.browser ? `, ${v.browser}` : ''} · {v.visit_no > 1 ? `visit no. ${v.visit_no}` : 'first visit'}</small>
                      </span>
                      <span className="visit-end">{many(v.pages.length, 'page')} · {time(v.pages.reduce((n, p) => n + p.seconds, 0))}<small>{dateTime(v.started_at * 1000)}</small></span>
                    </button>
                    {open === v.id && (
                      <ol className="visit-pages">
                        {v.pages.map((p, i) => <li key={i}><span>{pageName(p.path)}</span><small>{p.seconds ? time(p.seconds) : 'under a second, or still open'}</small></li>)}
                        {v.order_id && <li><Link to={`/admin/orders?open=${v.order_id}`}>Open order {v.order_number}</Link></li>}
                      </ol>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}
          <p className="stat-note">Names show only for people who ordered. Everyone else is a number, because a website cannot see who they are. Your own visits, search robots and people who blocked tracking are not counted. Visits are kept for 180 days.</p>
        </>
      )}
    </AdminLayout>
  );
}
