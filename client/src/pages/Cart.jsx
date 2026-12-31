import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { deliveryFee as feeFor } from '../format';

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal } = useCart();
  const { settings } = useSettings();
  const deliveryFee = items.length === 0 ? 0 : feeFor(subtotal, settings);
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <div className="page container empty-state">
        <h2>Your cart is empty</h2>
        <p>Add a few blends from the collection to get started.</p>
        <Link to="/shop" className="btn btn-solid" style={{ marginTop: 16 }}>Shop the Collection</Link>
      </div>
    );
  }

  return (
    <div className="page container">
      <div className="section-head" style={{ marginBottom: 32 }}>
        <span className="eyebrow">Cart</span>
        <h2>Your Selection</h2>
      </div>

      <table className="cart-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Size</th>
            <th>Unit Price</th>
            <th>Qty</th>
            <th>Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.size_id}>
              <td>{item.product_name}</td>
              <td>{item.ml}ml</td>
              <td>৳{item.unit_price}</td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="qty-btn" onClick={() => updateQuantity(item.size_id, item.quantity - 1)}>−</button>
                  <span>{item.quantity}</span>
                  <button className="qty-btn" onClick={() => updateQuantity(item.size_id, item.quantity + 1)}>+</button>
                </div>
              </td>
              <td>৳{item.unit_price * item.quantity}</td>
              <td>
                <button className="btn btn-ghost btn-small" onClick={() => removeItem(item.size_id)}>Remove</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ maxWidth: 360, marginLeft: 'auto', marginTop: 32 }}>
        <div className="summary-row"><span>Subtotal</span><span>৳{subtotal}</span></div>
        <div className="summary-row">
          <span>Delivery</span>
          <span>{deliveryFee === 0 ? 'Free' : `৳${deliveryFee}`}</span>
        </div>
        <div className="summary-row total"><span>Total</span><span>৳{total}</span></div>
        <Link to="/checkout" className="btn btn-solid" style={{ width: '100%', marginTop: 18 }}>
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
