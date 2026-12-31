import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { dateTime, money, waLink } from '../../format';
import { downloadCsv } from '../../csv';
import api from '../../api';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('last');
  const [error, setError] = useState(false);

  useEffect(() => {
    api.get('/admin/customers').then((res) => setCustomers(res.data)).catch(() => setError(true));
  }, []);

  const words = search.trim().toLowerCase();
  const shown = (customers || [])
    .filter((c) => `${c.name} ${c.phone} ${c.city} ${c.email || ''}`.toLowerCase().includes(words))
    .sort((a, b) => (sort === 'spent' ? b.spent - a.spent : sort === 'orders' ? b.orders - a.orders : new Date(b.last_order) - new Date(a.last_order)));

  function exportCsv() {
    downloadCsv('noorah-customers.csv', ['Name', 'Phone', 'Email', 'City', 'Orders', 'Spent (BDT)', 'Last order'],
      shown.map((c) => [c.name, c.phone, c.email, c.city, c.orders, c.spent, dateTime(c.last_order)]));
  }

  return (
    <AdminLayout title="Customers" actions={<button className="btn btn-small btn-ghost" disabled={shown.length === 0} onClick={exportCsv}>Export CSV</button>}>
      <div className="admin-tools">
        <input type="search" placeholder="Search name, phone or city" aria-label="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={sort} aria-label="Sort customers" onChange={(e) => setSort(e.target.value)}>
          <option value="last">Latest order first</option>
          <option value="spent">Highest spending first</option>
          <option value="orders">Most orders first</option>
        </select>
      </div>
      {error && <div className="alert alert-error">Could not load the customers. Please refresh the page.</div>}
      {customers && shown.length === 0 && <p>{words ? 'No customer matches your search.' : 'Customers will show here after the first order.'}</p>}
      {shown.length > 0 && (
        <div className="table-wrap card">
          <table className="admin-table">
            <thead><tr><th>Customer</th><th>Phone</th><th>City</th><th>Orders</th><th>Spent</th><th>Last order</th><th></th></tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.phone}>
                  <td><strong>{c.name}</strong>{c.email && <small>{c.email}</small>}</td>
                  <td>{c.phone}</td><td>{c.city}</td><td>{c.orders}</td><td>{money(c.spent)}</td><td>{dateTime(c.last_order)}</td>
                  <td><a className="btn btn-small btn-ghost" href={waLink(c.phone)} target="_blank" rel="noreferrer">WhatsApp</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
