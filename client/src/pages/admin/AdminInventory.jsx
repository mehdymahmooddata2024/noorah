import { Fragment, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import StockMove from '../../components/StockMove';
import { useSettings } from '../../context/SettingsContext';
import { dateTime, money } from '../../format';
import { downloadCsv } from '../../csv';
import api from '../../api';
import { ACTIONS, REASONS, signed } from '../../stock';

const STATES = {
  none: ['Not counted', 'status-shipped'], out: ['Sold out', 'status-cancelled'], low: ['Running low', 'status-pending'], ok: ['In stock', 'status-confirmed']
};

export default function AdminInventory() {
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const show = params.get('show') || 'all';
  const [rows, setRows] = useState(null);
  const [log, setLog] = useState(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState({ id: 'restock', amount: '', note: '' });
  const [counting, setCounting] = useState(null); // { size_id: typed number } while counting everything
  const [moving, setMoving] = useState(null); // 'add' (stock in) or 'remove' (issue)
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  function load() {
    return Promise.all([
      api.get('/admin/inventory').then((res) => setRows(res.data)),
      api.get('/admin/inventory/log').then((res) => setLog(res.data))
    ]).catch(() => setMessage({ bad: true, text: 'Could not load the stock. Please refresh the page.' }));
  }
  // New orders change the stock by themselves, so keep the numbers on screen fresh
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 60000);
    return () => clearInterval(timer);
  }, []);

  const state = (r) => (r.stock === null ? 'none' : r.stock <= 0 ? 'out' : r.stock <= settings.low_stock_at ? 'low' : 'ok');

  async function save(changes, text) {
    setSaving(true);
    setMessage(null);
    try {
      await api.post('/admin/inventory', { changes });
      setMessage({ text });
      setOpen(null);
      setCounting(null);
      setMoving(null);
      window.dispatchEvent(new Event('admin-changed'));
    } catch (err) {
      setMessage({ bad: true, text: err.response?.data?.error || 'Could not save. Please try again.' });
    }
    await load();
    setSaving(false);
  }

  function saveOne(e, r) {
    e.preventDefault();
    const { action } = ACTIONS.find((a) => a.id === form.id);
    save([{ size_id: r.id, action, reason: form.id, amount: Number(form.amount), was: r.stock, note: form.note }], `${r.name} ${r.ml}ml saved.`);
  }

  function saveCount() {
    const changes = Object.entries(counting)
      .filter(([, c]) => c.value !== '')
      .map(([id, c]) => ({ size_id: Number(id), action: 'set', reason: 'count', amount: Number(c.value), was: c.was }));
    if (changes.length === 0) {
      setCounting(null);
      return;
    }
    save(changes, `${changes.length} size${changes.length === 1 ? '' : 's'} saved.`);
  }

  if (!rows) return <AdminLayout title="Inventory"><p>{message?.text || 'Loading…'}</p></AdminLayout>;

  const words = search.trim().toLowerCase();
  const found = rows.filter((r) => `${r.name} ${r.category_name} ${r.ml}ml`.toLowerCase().includes(words));
  const FILTERS = {
    all: ['All', () => true],
    refill: ['To refill', (r) => ['low', 'out'].includes(state(r))],
    ok: ['In stock', (r) => state(r) === 'ok'],
    none: ['Not counted', (r) => state(r) === 'none']
  };
  const shown = found.filter((FILTERS[show] || FILTERS.all)[1]);
  const counted = rows.filter((r) => r.stock !== null);
  // Enough for the next 30 days at the speed of the last 30, plus the low-stock reserve
  const toBuy = (r) => (['low', 'out'].includes(state(r)) ? Math.max(1, r.sold_30 + settings.low_stock_at + 1 - r.stock) : 0);
  const total = (f) => counted.reduce((sum, r) => sum + f(r), 0);

  function startMove(kind) {
    setMoving(kind);
    setOpen(null);
    setMessage(null);
  }

  function exportCsv() {
    downloadCsv('noorah-stock.csv', ['Type', 'Product', 'Category', 'Size (ml)', 'Stock', 'Status', 'Price (BDT)', 'Value (BDT)', 'Sold in 30 days', 'Suggested refill'],
      shown.map((r) => [r.is_spray ? 'Spray' : 'Attar', r.name, r.category_name, r.ml, r.stock ?? '', STATES[state(r)][0], r.price, r.stock === null ? '' : r.stock * r.price, r.sold_30, toBuy(r) || '']));
  }

  return (
    <AdminLayout
      title="Inventory"
      actions={counting ? (
        <>
          <button className="btn btn-small btn-solid" disabled={saving} onClick={saveCount}>Save count</button>
          <button className="btn btn-small btn-ghost" onClick={() => setCounting(null)}>Cancel</button>
        </>
      ) : (
        <>
          <button className="btn btn-small btn-solid" onClick={() => startMove('add')}>+ Stock in</button>
          <button className="btn btn-small btn-solid" onClick={() => startMove('remove')}>− Issue stock</button>
          <button className="btn btn-small btn-ghost" onClick={() => { setCounting({}); setMoving(null); setOpen(null); setMessage(null); }}>Count stock</button>
          <Link className="btn btn-small btn-ghost" to="/admin/inventory/report">Report</Link>
          <button className="btn btn-small btn-ghost" onClick={exportCsv}>Export CSV</button>
        </>
      )}
    >
      {message && <div className={`alert ${message.bad ? 'alert-error' : 'alert-success'}`} role="status">{message.text}</div>}
      {counting && (
        <div className="alert alert-info">
          Type how many bottles you have, then press <strong>Save count</strong>. Leave a box empty to skip it. Don't count bottles already set aside for an open order.
        </div>
      )}
      {moving && !counting && (
        <StockMove key={moving} kind={moving} rows={rows} saving={saving} onSave={save} onClose={() => setMoving(null)} />
      )}
      {!counting && !moving && counted.length === 0 && (
        <div className="alert alert-info">
          Nothing is counted yet, so every size can be ordered without a limit. Press <strong>Count stock</strong> to enter your bottles. After that, orders and cancellations update the stock by themselves.
        </div>
      )}

      <div className="stat-grid stat-grid-4">
        <div className="card stat"><span className="stat-label">Bottles in stock</span><strong>{total((r) => r.stock).toLocaleString('en-IN')}</strong><span className="stat-note">{counted.length} of {rows.length} sizes counted</span></div>
        <div className="card stat"><span className="stat-label">Stock value</span><strong>{money(total((r) => r.stock * r.price))}</strong><span className="stat-note">At your selling prices</span></div>
        <div className="card stat"><span className="stat-label">Running low</span><strong>{rows.filter((r) => state(r) === 'low').length}</strong><span className="stat-note">{settings.low_stock_at} bottles or fewer</span></div>
        <div className="card stat"><span className="stat-label">Sold out</span><strong>{rows.filter((r) => state(r) === 'out').length}</strong><span className="stat-note">Customers can't order these</span></div>
      </div>

      <div className="admin-tools">
        <input type="search" placeholder="Search perfume or size" aria-label="Search stock" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="category-tabs admin-tabs">
        {Object.entries(FILTERS).map(([id, [label, test]]) => (
          <button key={id} className={show === id ? 'active' : ''} onClick={() => setParams(id === 'all' ? {} : { show: id })}>{label} ({found.filter(test).length})</button>
        ))}
      </div>

      {shown.length === 0 && <p>{show === 'refill' && !words ? 'Nothing to refill.' : 'Nothing matches.'}</p>}
      {shown.length > 0 && (
        <div className="table-wrap card">
          <table className="admin-table stock-table">
            <thead><tr><th>Perfume</th><th>Size</th><th>In stock</th><th>Status</th><th>Sold in 30 days</th><th></th></tr></thead>
            <tbody>
              {shown.map((r, i) => {
                const [label, look] = STATES[state(r)];
                const action = ACTIONS.find((a) => a.id === form.id).action;
                return (
                  <Fragment key={r.id}>
                    {(i === 0 || Boolean(shown[i - 1].is_spray) !== Boolean(r.is_spray)) && <tr className="segment-row"><th colSpan={6} scope="rowgroup">{r.is_spray ? 'Perfume Sprays' : 'Attar'}</th></tr>}
                    <tr>
                      <td><strong>{r.name}</strong>{!r.is_active && <small>Hidden from the shop</small>}</td>
                      <td>{r.ml}ml</td>
                      <td>
                        {counting ? (
                          <input
                            className="stock-input" type="number" min="0" step="1" inputMode="numeric"
                            aria-label={`Bottles of ${r.name} ${r.ml}ml`}
                            placeholder={r.stock ?? '–'}
                            value={counting[r.id]?.value ?? ''}
                            onChange={(e) => setCounting({ ...counting, [r.id]: { value: e.target.value, was: counting[r.id] ? counting[r.id].was : r.stock } })}
                          />
                        ) : <strong className="stock-number">{r.stock ?? '–'}</strong>}
                      </td>
                      <td><span className={`status-badge ${look}`}>{label}</span></td>
                      <td><span className="only-phone">Sold in 30 days: </span>{r.sold_30}{toBuy(r) > 0 && <small>Refill about {toBuy(r)}</small>}</td>
                      <td>
                        {!counting && (
                          <button
                            className="btn btn-small btn-ghost" aria-expanded={open === r.id}
                            onClick={() => { setMoving(null); setOpen(open === r.id ? null : r.id); setForm({ id: r.stock === null ? 'count' : 'restock', amount: '', note: '' }); setMessage(null); }}
                          >
                            {open === r.id ? 'Close' : 'Update'}
                          </button>
                        )}
                      </td>
                    </tr>
                    {open === r.id && !counting && (
                      <tr>
                        <td colSpan={6} className="order-detail">
                          <form className="stock-form" onSubmit={(e) => saveOne(e, r)}>
                            <div className="field">
                              <label htmlFor="what">What happened?</label>
                              <select id="what" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })}>
                                {ACTIONS.filter((a) => r.stock !== null || ['add', 'set'].includes(a.action)).map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                              </select>
                            </div>
                            {action !== 'stop' && (
                              <div className="field">
                                <label htmlFor="amount">{action === 'add' ? 'Bottles to add' : action === 'remove' ? 'Bottles to take out' : 'Bottles you have'}</label>
                                <input id="amount" type="number" min={action === 'set' ? 0 : 1} step="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                              </div>
                            )}
                            <div className="field">
                              <label htmlFor="why">Note (optional)</label>
                              <input id="why" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                            </div>
                            <button className="btn btn-small btn-solid" disabled={saving}>Save</button>
                          </form>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <section className="card admin-card" style={{ marginTop: 26 }}>
        <div className="card-head"><h3>Stock history</h3><span>Latest 200 changes · <Link to="/admin/inventory/report">Full report</Link></span></div>
        {log?.length === 0 && <p>Every stock change will show here.</p>}
        <div className="stock-log">
          {log?.map((l) => (
            <div key={l.id} className="list-row">
              <span><strong>{l.product_name} {l.size_ml}ml</strong><small>{REASONS[l.reason] || l.reason}{l.note ? `: ${l.note}` : ''} · {dateTime(l.created_at)}</small></span>
              <span className="list-end"><strong>{signed(l.change_by)}</strong><small>{l.stock_after === null ? 'not counted' : `${l.stock_after} left`}</small></span>
            </div>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
}
