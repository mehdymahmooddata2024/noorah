import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { dateTime, money } from '../../format';
import { downloadCsv } from '../../csv';
import { REASONS, signed } from '../../stock';
import api from '../../api';

const COLUMNS = [
  ['opening', 'Opening'], ['stock_in', 'Stock in'], ['came_back', 'Came back'], ['sold', 'Sold on site'],
  ['issued', 'Issued'], ['corrected', 'Corrected'], ['closing', 'Closing']
];
const dhakaDay = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const nice = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

// Ready-made periods, in Bangladesh days
function periods() {
  const today = dhakaDay(Date.now());
  const [year, month] = today.split('-').map(Number);
  const utcDay = (...args) => new Date(Date.UTC(...args)).toISOString().slice(0, 10);
  return [
    ['Today', today, today],
    ['Last 7 days', dhakaDay(Date.now() - 6 * 86400000), today],
    ['This month', `${today.slice(0, 7)}-01`, today],
    ['Last month', utcDay(year, month - 2, 1), utcDay(year, month - 1, 0)],
    ['This year', `${year}-01-01`, today]
  ];
}

export default function AdminStockReport() {
  const ready = periods();
  const [range, setRange] = useState({ label: 'This month', from: ready[2][1], to: ready[2][2] });
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true; // ignore a slow answer for an older period
    setReport(null);
    setError('');
    api.get('/admin/inventory/report', { params: { from: range.from, to: range.to } })
      .then((res) => { if (current) setReport(res.data); })
      .catch((err) => { if (current) setError(err.response?.data?.error || 'Could not load the report. Please try again.'); });
    return () => { current = false; };
  }, [range]);

  const sum = (key) => report.rows.reduce((n, r) => n + r[key], 0);
  const value = report ? report.rows.reduce((n, r) => n + r.closing * r.price, 0) : 0;
  const title = range.from === range.to ? nice(range.from) : `${nice(range.from)} to ${nice(range.to)}`;
  const file = `${range.from}-to-${range.to}`;

  function exportReport() {
    downloadCsv(`noorah-stock-report-${file}.csv`, ['Type', 'Perfume', 'Category', 'Size (ml)', ...COLUMNS.map(([, l]) => l), 'Price (BDT)', 'Closing value (BDT)'],
      report.rows.map((r) => [r.is_spray ? 'Spray' : 'Attar', r.name, r.category_name, r.ml, ...COLUMNS.map(([k]) => r[k]), r.price, r.closing * r.price]));
  }
  function exportMoves() {
    downloadCsv(`noorah-stock-changes-${file}.csv`, ['Date', 'Perfume', 'Size (ml)', 'What happened', 'Note', 'In', 'Out', 'Left'],
      report.moves.map((m) => [dateTime(m.created_at), m.product_name, m.size_ml, REASONS[m.reason] || m.reason, m.note, m.change_by > 0 ? m.change_by : '', m.change_by < 0 ? -m.change_by : '', m.stock_after ?? 'not counted']));
  }

  return (
    <AdminLayout
      title="Stock report"
      actions={(
        <>
          <Link className="btn btn-small btn-ghost" to="/admin/inventory">Back to inventory</Link>
          <button className="btn btn-small btn-ghost" disabled={!report} onClick={exportReport}>Export CSV</button>
          <button className="btn btn-small btn-solid" disabled={!report} onClick={() => window.print()}>Print or save PDF</button>
        </>
      )}
    >
      <div className="category-tabs admin-tabs report-tabs">
        {ready.map(([label, from, to]) => (
          <button key={label} className={range.label === label ? 'active' : ''} onClick={() => setRange({ label, from, to })}>{label}</button>
        ))}
      </div>
      <div className="admin-tools report-dates">
        <label>From <input type="date" value={range.from} max={range.to} onChange={(e) => e.target.value && setRange({ from: e.target.value, to: range.to })} /></label>
        <label>To <input type="date" value={range.to} min={range.from} onChange={(e) => e.target.value && setRange({ from: range.from, to: e.target.value })} /></label>
      </div>
      <p className="report-period"><strong>Noorah stock, {title}</strong></p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!report && !error && <p>Loading…</p>}
      {report && (
        <>
          {report.uncounted > 0 && (
            <div className="alert alert-info">
              {report.uncounted} sizes on sale are not counted, so their sales are not in this report. <Link to="/admin/inventory?show=none">Count them</Link>
            </div>
          )}
          <div className="stat-grid stat-grid-4">
            <div className="card stat"><span className="stat-label">Stock in</span><strong>{sum('stock_in')}</strong><span className="stat-note">New bottles received</span></div>
            <div className="card stat"><span className="stat-label">Sold on site</span><strong>{sum('sold')}</strong><span className="stat-note">{sum('came_back')} came back</span></div>
            <div className="card stat"><span className="stat-label">Issued</span><strong>{sum('issued')}</strong><span className="stat-note">Outside sales, gifts, damage</span></div>
            <div className="card stat"><span className="stat-label">Closing stock</span><strong>{sum('closing')}</strong><span className="stat-note">{money(value)} at today's prices</span></div>
          </div>

          {report.rows.length === 0 ? <p>No stock in this period yet.</p> : (
            <div className="table-wrap card">
              <table className="admin-table report-table">
                <thead><tr><th>Perfume</th>{COLUMNS.map(([k, l]) => <th key={k}>{l}</th>)}<th>Value</th></tr></thead>
                <tbody>
                  {report.rows.map((r, i) => (
                    <Fragment key={r.size_id}>
                    {(i === 0 || Boolean(report.rows[i - 1].is_spray) !== Boolean(r.is_spray)) && <tr className="segment-row"><th colSpan={COLUMNS.length + 2} scope="rowgroup">{r.is_spray ? 'Perfume Sprays' : 'Attar'}</th></tr>}
                    <tr>
                      <td><strong>{r.name} {r.ml}ml</strong><small>{r.category_name}</small></td>
                      {COLUMNS.map(([k]) => <td key={k}>{k === 'corrected' ? signed(r[k]) : r[k]}</td>)}
                      <td>{money(r.closing * r.price)}</td>
                    </tr>
                    </Fragment>
                  ))}
                </tbody>
                <tfoot><tr><td>Total</td>{COLUMNS.map(([k]) => <td key={k}>{k === 'corrected' ? signed(sum(k)) : sum(k)}</td>)}<td>{money(value)}</td></tr></tfoot>
              </table>
            </div>
          )}

          <div className="report-lower">
            <section className="card admin-card">
              <div className="card-head"><h3>By reason</h3></div>
              {Object.keys(report.reasons).length === 0 && <p>No changes in this period.</p>}
              {Object.entries(report.reasons).map(([reason, n]) => (
                <div key={reason} className="list-row"><span>{REASONS[reason] || reason}</span><strong>{signed(n)}</strong></div>
              ))}
            </section>
            <section className="card admin-card">
              <div className="card-head"><h3>Every change</h3><button className="btn btn-small btn-ghost" disabled={report.moves.length === 0} onClick={exportMoves}>Export CSV</button></div>
              {report.more_moves && <p>Showing the latest {report.moves.length}. Choose a shorter period to see the rest.</p>}
              <div className="stock-log">
                {report.moves.map((m) => (
                  <div key={m.id} className="list-row">
                    <span><strong>{m.product_name} {m.size_ml}ml</strong><small>{REASONS[m.reason] || m.reason}{m.note ? `: ${m.note}` : ''} · {dateTime(m.created_at)}</small></span>
                    <span className="list-end"><strong>{signed(m.change_by)}</strong><small>{m.stock_after === null ? 'not counted' : `${m.stock_after} left`}</small></span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
