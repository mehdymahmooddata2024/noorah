import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { visitKeys } from '../visit';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { deliveryFee as feeFor, money } from '../format';

const PAYMENT_METHODS = [
  { id: 'cod', title: 'Cash on Delivery', desc: 'Pay when your order arrives.' },
  { id: 'bkash', title: 'bKash', desc: 'Send payment, add the transaction ID below.' },
  { id: 'nagad', title: 'Nagad', desc: 'Send payment, add the transaction ID below.' }
];

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    customer_name: '', phone: '', email: '', address: '', city: '',
    payment_method: 'cod', payment_reference: '', customer_notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { settings } = useSettings();
  const deliveryFee = feeFor(subtotal, settings);
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <div className="page container empty-state">
        <h2>Your cart is empty</h2>
        <Link to="/shop" className="btn btn-solid" style={{ marginTop: 16 }}>Shop the Collection</Link>
      </div>
    );
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        items: items.map((i) => ({ product_id: i.product_id, size_id: i.size_id, quantity: i.quantity }))
      };
      const { data } = await api.post('/orders', payload, { headers: { 'X-Visit': visitKeys()?.visit || '' } });
      clearCart();
      navigate(`/order/${data.order_number}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page container">
      <div className="section-head" style={{ marginBottom: 32 }}>
        <span className="eyebrow">Checkout</span>
        <h2>Delivery Details</h2>
      </div>

      <div className="checkout-layout">
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="customer_name">Full Name</label>
              <input id="customer_name" autoComplete="name" required value={form.customer_name} onChange={(e) => update('customer_name', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="phone">Phone Number</label>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" required value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="01XXXXXXXXX" />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="email">Email (optional)</label>
              <input id="email" autoComplete="email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <input id="city" autoComplete="address-level2" required value={form.city} onChange={(e) => update('city', e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="address">Full Address</label>
            <textarea id="address" autoComplete="street-address" required rows={3} value={form.address} onChange={(e) => update('address', e.target.value)} />
          </div>

          <h3 style={{ marginTop: 10 }}>Payment Method</h3>
          <div className="payment-options">
            {PAYMENT_METHODS.filter((pm) => pm.id === 'cod' || settings[pm.id]).map((pm) => (
              <button
                type="button"
                aria-pressed={form.payment_method === pm.id}
                key={pm.id}
                className={`payment-option ${form.payment_method === pm.id ? 'selected' : ''}`}
                onClick={() => update('payment_method', pm.id)}
              >
                <strong>{pm.title}</strong>
                <span>{pm.desc}</span>
              </button>
            ))}
          </div>

          {form.payment_method !== 'cod' && (
            <div className="field">
              <p className="pay-to">
                Send <strong>{money(total)}</strong> to our {form.payment_method === 'bkash' ? 'bKash' : 'Nagad'} number <strong>{settings[form.payment_method]}</strong>, then enter the transaction ID.
              </p>
              <label htmlFor="payment_reference">Transaction ID</label>
              <input id="payment_reference" autoCapitalize="characters"
                required
                value={form.payment_reference}
                onChange={(e) => update('payment_reference', e.target.value)}
                placeholder="e.g. 8N7X2K1Q"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="customer_notes">Order Notes (optional)</label>
            <textarea id="customer_notes" rows={2} value={form.customer_notes} onChange={(e) => update('customer_notes', e.target.value)} />
          </div>

          <button className="btn btn-solid" type="submit" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Placing order…' : `Place Order — ${money(total)}`}
          </button>
        </form>

        <div className="card order-summary">
          <h3>Order Summary</h3>
          {items.map((item) => (
            <div key={item.size_id} className="summary-row">
              <span>{item.product_name} ({item.ml}ml) × {item.quantity}</span>
              <span>{money(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          <div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="summary-row"><span>Delivery</span><span>{deliveryFee === 0 ? 'Free' : money(deliveryFee)}</span></div>
          <div className="summary-row total"><span>Total</span><span>{money(total)}</span></div>
        </div>
      </div>
    </div>
  );
}
