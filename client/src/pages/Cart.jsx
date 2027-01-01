import { Link } from 'react-router-dom';
import FreeDelivery from '../components/FreeDelivery';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { deliveryFee as feeFor, money } from '../format';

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

      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((item) => (
            <li key={item.size_id} className="card cart-item">
              <img src={item.image || '/images/oils/bottle.jpg'} alt="" />
              <div className="cart-name">
                <strong>{item.slug ? <Link to={`/shop/${item.slug}`}>{item.product_name}</Link> : item.product_name}</strong>
                <span>{item.ml}ml · {money(item.unit_price)}</span>
              </div>
              <strong className="cart-price">{money(item.unit_price * item.quantity)}</strong>
              <div className="cart-qty">
                <button type="button" className="qty-btn" aria-label={`One less ${item.product_name}`} disabled={item.quantity <= 1} onClick={() => updateQuantity(item.size_id, item.quantity - 1)}>−</button>
                <span>{item.quantity}</span>
                <button type="button" className="qty-btn" aria-label={`One more ${item.product_name}`} onClick={() => updateQuantity(item.size_id, item.quantity + 1)}>+</button>
              </div>
              <button type="button" className="cart-remove" aria-label={`Remove ${item.product_name}`} onClick={() => removeItem(item.size_id)}>Remove</button>
            </li>
          ))}
        </ul>

        <div className="card cart-summary">
          <FreeDelivery subtotal={subtotal} />
          <div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="summary-row"><span>Delivery</span><span>{deliveryFee === 0 ? 'Free' : money(deliveryFee)}</span></div>
          <div className="summary-row total"><span>Total</span><span>{money(total)}</span></div>
          <Link to="/checkout" className="btn btn-solid" style={{ width: '100%', marginTop: 18 }}>Proceed to Checkout</Link>
          <p className="cart-more"><Link to="/shop">Keep shopping</Link></p>
        </div>
      </div>
    </div>
  );
}
