import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';

export default function OrderConfirmation() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.get(`/orders/${orderNumber}`).then((res) => setOrder(res.data)).catch(() => setNotFound(true));
  }, [orderNumber]);

  if (notFound) {
    return (
      <div className="page container empty-state">
        <h2>Order not found</h2>
        <Link to="/shop" className="btn btn-ghost">Back to Shop</Link>
      </div>
    );
  }

  if (!order) return <div className="page container">Loading…</div>;

  return (
    <div className="page container" style={{ maxWidth: 680 }}>
      <div className="card" style={{ padding: 40 }}>
        <span className="eyebrow">Thank you, {order.customer_name.split(' ')[0]}</span>
        <h1>Order Confirmed</h1>
        <p>
          Your order <strong style={{ color: 'var(--gold)' }}>{order.order_number}</strong> has been received.
          {order.payment_method === 'cod'
            ? ' Please keep cash ready for delivery.'
            : ' We will verify your payment and confirm shortly.'}
        </p>

        <table className="cart-table" style={{ marginTop: 24 }}>
          <thead><tr><th>Item</th><th>Size</th><th>Qty</th><th>Total</th></tr></thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.product_name}</td>
                <td>{item.size_ml}ml</td>
                <td>{item.quantity}</td>
                <td>৳{item.line_total}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ maxWidth: 280, marginLeft: 'auto', marginTop: 20 }}>
          <div className="summary-row"><span>Subtotal</span><span>৳{order.subtotal}</span></div>
          <div className="summary-row"><span>Delivery</span><span>৳{order.delivery_fee}</span></div>
          <div className="summary-row total"><span>Total</span><span>৳{order.total}</span></div>
        </div>

        <div style={{ marginTop: 28, display: 'flex', gap: 14 }}>
          <Link to="/shop" className="btn btn-ghost">Continue Shopping</Link>
          <Link to="/" className="btn btn-solid">Back Home</Link>
        </div>
      </div>
    </div>
  );
}
