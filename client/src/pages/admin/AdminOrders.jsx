import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { dateTime, money, waLink } from '../../format';
import { downloadCsv } from '../../csv';
import { printInvoice } from '../../invoice';
import api from '../../api';

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const PAYMENT = { cod: 'Cash on delivery', bkash: 'bKash', nagad: 'Nagad' };

function statusText(o) {
  const lines = {
    pending: 'we have received your order.',
    confirmed: 'your order is confirmed.',
    shipped: 'your order is on the way.',
    delivered: 'your order has been delivered. Thank you!',
    cancelled: 'your order has been cancelled.'
  };
  return `Hello ${o.customer_name}, this is Noorah. ${o.order_number}: ${lines[o.status]} Total: ${money(o.total)}`;
}

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const filter = params.get('status') || '';
  const [orders, setOrders] = useState(null);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState(null);

  function load() {
    return api.get('/orders').then((res) => setOrders(res.data)).catch(() => setMessage({ bad: true, text: 'Could not load the orders. Please refresh the page.' }));
  }

  async function open(id) {
    try {
      const { data } = await api.get(`/orders/admin/${id}`);
      setDetail(data);
      setNote(data.admin_note || '');
      setMessage(null);
    } catch {
      setMessage({ bad: true, text: 'Could not open that order.' });
    }
  }

  useEffect(() => {
    load();
    if (params.get('open')) open(params.get('open'));
  }, []);

  async function updateStatus(status) {
    if (status === 'cancelled' && !window.confirm(`Cancel order ${detail.order_number}?`)) return;
    try {
      await api.put(`/orders/admin/${detail.id}/status`, { status });
      setDetail({ ...detail, status });
      setMessage(null);
      load();
      window.dispatchEvent(new Event('admin-changed'));
    } catch (err) {
      setMessage({ bad: true, text: err.response?.data?.error || 'Could not change the status. Please try again.' });
    }
  }

  async function saveNote() {
    try {
      await api.put(`/orders/admin/${detail.id}/note`, { note });
      setMessage({ text: 'Note saved.' });
    } catch {
      setMessage({ bad: true, text: 'Could not save the note. Please try again.' });
    }
  }

  const words = search.trim().toLowerCase();
  const matching = (orders || []).filter((o) => `${o.order_number} ${o.customer_name} ${o.phone} ${o.city}`.toLowerCase().includes(words));
  const shown = matching.filter((o) => !filter || o.status === filter);

  function exportCsv() {
    downloadCsv('noorah-orders.csv',
      ['Order', 'Date', 'Status', 'Customer', 'Phone', 'Email', 'Address', 'City', 'Payment', 'Transaction ID', 'Subtotal', 'Delivery', 'Total', 'Customer note'],
      shown.map((o) => [o.order_number, dateTime(o.created_at), o.status, o.customer_name, o.phone, o.email, o.address, o.city,
        PAYMENT[o.payment_method], o.payment_reference, o.subtotal, o.delivery_fee, o.total, o.customer_notes]));
  }

  return (
    <AdminLayout title="Orders" actions={<button className="btn btn-small btn-ghost" disabled={shown.length === 0} onClick={exportCsv}>Export CSV</button>}>
      {message && <div className={`alert ${message.bad ? 'alert-error' : 'alert-success'}`} role="status">{message.text}</div>}
      <div className="admin-tools">
        <input type="search" placeholder="Search order, name, phone or city" aria-label="Search orders" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="category-tabs admin-tabs">
        <button className={filter === '' ? 'active' : ''} onClick={() => setParams({})}>All ({matching.length})</button>
        {STATUSES.map((s) => (
          <button key={s} className={filter === s ? 'active' : ''} onClick={() => setParams({ status: s })}>
            {s} ({matching.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>

      {orders && shown.length === 0 && <p>{orders.length === 0 ? 'No orders yet.' : 'No order matches.'}</p>}
      {shown.length > 0 && (
        <div className="table-wrap card">
          <table className="admin-table orders-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((o) => {
                const isOpen = detail?.id === o.id;
                return (
                  <Fragment key={o.id}>
                    <tr>
                      <td><strong>{o.order_number}</strong><small>{dateTime(o.created_at)}</small></td>
                      <td>{o.customer_name}<small>{o.phone} · {o.city}</small></td>
                      <td>{money(o.total)}</td>
                      <td>{PAYMENT[o.payment_method]}</td>
                      <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                      <td>
                        <button className="btn btn-ghost btn-small" aria-expanded={isOpen} onClick={() => (isOpen ? setDetail(null) : open(o.id))}>
                          {isOpen ? 'Close' : 'Open'}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={6} className="order-detail">
                          <div className="admin-two">
                            <div>
                              <h4>Items</h4>
                              {detail.items.map((i) => (
                                <div key={i.id} className="summary-row"><span>{i.product_name} ({i.size_ml}ml) × {i.quantity}</span><span>{money(i.line_total)}</span></div>
                              ))}
                              <div className="summary-row"><span>Delivery</span><span>{detail.delivery_fee > 0 ? money(detail.delivery_fee) : 'Free'}</span></div>
                              <div className="summary-row total"><span>Total</span><span>{money(detail.total)}</span></div>
                            </div>
                            <div>
                              <h4>Deliver to</h4>
                              <p>{detail.customer_name}<br />{detail.address}, {detail.city}<br />{detail.phone}{detail.email && <><br />{detail.email}</>}</p>
                              {detail.payment_method !== 'cod' && <p><strong>{PAYMENT[detail.payment_method]} transaction ID:</strong> {detail.payment_reference || 'not given'}. Check it in your account before you confirm.</p>}
                              {detail.customer_notes && <p><strong>Customer's note:</strong> {detail.customer_notes}</p>}
                            </div>
                          </div>
                          <h4>Change status</h4>
                          <div className="admin-actions">
                            {STATUSES.map((s) => (
                              <button key={s} className={`btn btn-small ${s === detail.status ? 'btn-solid' : 'btn-ghost'}`} onClick={() => updateStatus(s)}>{s}</button>
                            ))}
                          </div>
                          <div className="field" style={{ marginTop: 18 }}>
                            <label htmlFor="note">Your private note (customers never see it)</label>
                            <textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                          </div>
                          <div className="admin-actions">
                            <button className="btn btn-small btn-ghost" onClick={saveNote}>Save note</button>
                            <a className="btn btn-small btn-ghost" href={waLink(detail.phone, statusText(detail))} target="_blank" rel="noreferrer">WhatsApp update</a>
                            <a className="btn btn-small btn-ghost" href={`tel:${detail.phone}`}>Call</a>
                            <button className="btn btn-small btn-ghost" onClick={() => printInvoice(detail)}>Print invoice</button>
                          </div>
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
    </AdminLayout>
  );
}
