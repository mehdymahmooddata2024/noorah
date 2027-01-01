import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import ProductCard from '../components/ProductCard';
import { bestSize, cartItem, money, photoOf, waLink } from '../format';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { items, addItem, updateQuantity } = useCart();
  const { settings } = useSettings();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [others, setOthers] = useState([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setNotFound(false);
    setQuantity(1);
    api
      .get(`/products/${slug}`)
      .then((res) => {
        setProduct(res.data);
        setSelectedSize(bestSize(res.data.sizes));
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  useEffect(() => {
    api.get('/products').then((res) => setOthers(res.data)).catch(() => {});
  }, []);

  if (notFound) {
    return (
      <div className="page container empty-state">
        <h2>Product not found</h2>
        <Link to="/shop" className="btn btn-ghost">Back to Shop</Link>
      </div>
    );
  }

  if (!product) return <div className="page container">Loading…</div>;

  const notes = product.notes ? product.notes.split(',').map((n) => n.trim()) : [];

  const most = Math.min(20, selectedSize?.left ?? 20);
  const soldOut = !selectedSize || selectedSize.sold_out;

  function chooseSize(s) {
    setSelectedSize(s);
    setQuantity((q) => Math.max(1, Math.min(q, s.left ?? 20)));
  }

  // Straight to the checkout. Something already in the cart isn't added a second time.
  function buyNow() {
    const inCart = items.find((i) => i.size_id === selectedSize.id);
    if (inCart) updateQuantity(selectedSize.id, Math.max(inCart.quantity, quantity));
    else addItem(cartItem(product, selectedSize, quantity));
    navigate('/checkout');
  }

  // Attar with attar, sprays with sprays. Same collection first; only what can be bought
  const more = others
    .filter((p) => p.slug !== product.slug && Boolean(p.is_spray) === Boolean(product.is_spray) && !(p.sizes?.length > 0 && p.sizes.every((s) => s.sold_out)))
    .sort((a, b) => (b.category_name === product.category_name) - (a.category_name === product.category_name))
    .slice(0, 4);
  const question = `Hello Noorah, I want to order ${product.name}${selectedSize ? ` ${selectedSize.ml}ml` : ''} × ${quantity}.`;

  return (
    <div className="page container product-page">
      <div className="product-detail">
        <div className="art-panel">
          <img src={photoOf(product)} alt={`Noorah ${product.name} bottle`} className={`bottle-photo-lg ${product.image_url ? 'own-photo' : ''}`} />
        </div>
        <div>
          <span className="eyebrow">{product.category_name}</span>
          <h1>{product.name}</h1>
          <p className="tagline" style={{ color: 'var(--gold)' }}>{product.tagline}</p>
          <p>{product.description}</p>

          {notes.length > 0 && (
            <div className="notes-list">
              {notes.map((n) => (
                <span key={n} className="note-chip">{n}</span>
              ))}
            </div>
          )}

          <h3 style={{ marginTop: 24 }}>Choose your size</h3>
          <div className="size-options">
            {product.sizes.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={selectedSize?.id === s.id}
                className={`size-option ${selectedSize?.id === s.id ? 'selected' : ''} ${s.sold_out ? 'is-out' : ''}`}
                onClick={() => chooseSize(s)}
              >
                <span className="ml">{s.ml}ml</span>
                <span className="lbl">{s.label.split('·')[1] || s.label}</span>
                <span className="pr">{s.sold_out ? 'Sold out' : money(s.price)}</span>
              </button>
            ))}
          </div>

          {selectedSize?.left > 0 && <p className="few-left">Only {selectedSize.left} left</p>}
          <div className="qty-row">
            <button type="button" className="qty-btn" aria-label="One less" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
            <span>{quantity}</span>
            <button type="button" className="qty-btn" aria-label="One more" onClick={() => setQuantity((q) => Math.min(most, q + 1))}>+</button>
          </div>

          {/* On phones this row stays at the bottom of the screen */}
          <div className="buy-bar">
            <span className="buy-price"><strong>{selectedSize && money(selectedSize.price * quantity)}</strong><small>{selectedSize?.ml}ml × {quantity}</small></span>
            <button type="button" className="btn btn-ghost" disabled={soldOut} onClick={() => addItem(cartItem(product, selectedSize, quantity))}>{soldOut ? 'Sold out' : 'Add to Cart'}</button>
            <button type="button" className="btn btn-solid" disabled={soldOut} onClick={buyNow}>Buy Now</button>
          </div>

          {settings.whatsapp && (
            <a className="btn btn-whatsapp" href={waLink(settings.whatsapp, question)} target="_blank" rel="noreferrer">Order on WhatsApp</a>
          )}

          <ul className="buy-points">
            <li>Cash on delivery all over Bangladesh</li>
            <li>Delivery {money(settings.delivery_fee)}, free from {money(settings.free_delivery_over)}</li>
            <li>Bottled fresh for your order</li>
          </ul>
        </div>
      </div>

      {more.length > 0 && (
        <section className="also">
          <h2>{product.is_spray ? 'More Perfume Sprays' : 'More Attars'}</h2>
          <div className="grid product-grid">{more.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
