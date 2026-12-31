import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import api from '../../api';

export default function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get('/orders').then((res) => setOrders(res.data));
    api.get('/products/admin/all').then((res) => setProducts(res.data));
  }, []);

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const revenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <AdminLayout>
      <h2>Dashboard</h2>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginTop: 24 }}>
        <div className="card" style={{ padding: 24 }}>
          <span className="eyebrow">Total Orders</span>
          <h2>{orders.length}</h2>
        </div>
        <div className="card" style={{ padding: 24 }}>
          <span className="eyebrow">Pending</span>
          <h2>{pendingCount}</h2>
        </div>
        <div className="card" style={{ padding: 24 }}>
          <span className="eyebrow">Revenue (non-cancelled)</span>
          <h2>৳{revenue}</h2>
        </div>
        <div className="card" style={{ padding: 24 }}>
          <span className="eyebrow">Active Products</span>
          <h2>{products.filter((p) => p.is_active).length} / {products.length}</h2>
        </div>
      </div>
    </AdminLayout>
  );
}
