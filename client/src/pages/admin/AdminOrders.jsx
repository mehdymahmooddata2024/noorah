import { Fragment, useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import api from '../../api';

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState(null);

  function load() {
    api.get('/orders', { params: filter ? { status: filter } : {} }).then((res) => setOrders(res.data));
  }

  useEffect(load, [filter]);

  async function toggleExpand(order) {
    if (expanded === order.id) {
      setExpanded(null);
      return;
    }
    setExpanded(order.id);
    const { data } = await api.get(`/orders/admin/${order.id}`);
    setDetail(data);
  }

  async function updateStatus(orderId, status) {
    await api.put(`/orders/admin/${orderId}/status`, { status });
    load();
  }

  return (
    <AdminLayout>
      <h2>Orders</h2>
      <div className="category-tabs" style={{ justifyContent: 'flex-start', marginBottom: 20 }}>
        <button className={filter === '' ? 'active' : ''} onClick={() => setFilter('')}>All</button>
        {STATUSES.map((s) => (
          <button key={s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Order #</th><th>Customer</th><th>Phone</th><th>Total</th><th>Payment</th><th>Status</th><th></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <Fragment key={o.id}>
              <tr>
                <td>{o.order_number}</td>
                <td>{o.customer_name}</td>
                <td>{o.phone}</td>
                <td>৳{o.total}</td>
                <td>{o.payment_method}</td>
                <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                <td>
                  <button className="btn btn-ghost btn-small" onClick={() => toggleExpand(o)}>
                    {expanded === o.id ? 'Hide' : 'View'}
                  </button>
                </td>
              </tr>
              {expanded === o.id && detail && (
                <tr>
                  <td colSpan={7} style={{ background: 'var(--black-soft)' }}>
                    <div style={{ padding: 16 }}>
                      <p><strong>Address:</strong> {detail.address}, {detail.city}</p>
                      {detail.payment_reference && <p><strong>Payment ref:</strong> {detail.payment_reference}</p>}
                      {detail.customer_notes && <p><strong>Notes:</strong> {detail.customer_notes}</p>}
                      <ul>
                        {detail.items.map((item) => (
                          <li key={item.id}>{item.product_name} — {item.size_ml}ml × {item.quantity} = ৳{item.line_total}</li>
                        ))}
                      </ul>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            className={`btn btn-small ${s === o.status ? 'btn-solid' : 'btn-ghost'}`}
                            onClick={() => updateStatus(o.id, s)}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && <p style={{ marginTop: 20 }}>No orders yet.</p>}
    </AdminLayout>
  );
}
