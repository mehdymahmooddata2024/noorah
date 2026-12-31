import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useCart } from '../context/CartContext';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setAdded(false);
    api
      .get(`/products/${slug}`)
      .then((res) => {
        setProduct(res.data);
        setSelectedSize(res.data.sizes.find((s) => s.is_default) || res.data.sizes[0]);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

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

  function handleAdd() {
    addItem({
      product_id: product.id,
      size_id: selectedSize.id,
      product_name: product.name,
      ml: selectedSize.ml,
      label: selectedSize.label,
      unit_price: Number(selectedSize.price),
      quantity
    });
    setAdded(true);
  }

  return (
    <div className="page container">
      <div className="product-detail">
        <div className="art-panel">
          <img src={product.image_url || '/images/bottle.jpg'} alt={`Noorah ${product.name} bottle`} className={`bottle-photo-lg ${product.image_url ? 'own-photo' : ''}`} />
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
              <div
                key={s.id}
                className={`size-option ${selectedSize?.id === s.id ? 'selected' : ''}`}
                onClick={() => setSelectedSize(s)}
              >
                <span className="ml">{s.ml}ml</span>
                <span className="lbl">{s.label.split('·')[1] || s.label}</span>
                <span className="pr">৳{s.price}</span>
              </div>
            ))}
          </div>

          <div className="qty-row">
            <button className="qty-btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
            <span>{quantity}</span>
            <button className="qty-btn" onClick={() => setQuantity((q) => Math.min(20, q + 1))}>+</button>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-solid" onClick={handleAdd}>
              Add to Cart — ৳{selectedSize ? selectedSize.price * quantity : ''}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                handleAdd();
                navigate('/cart');
              }}
            >
              Buy Now
            </button>
          </div>

          {added && <p className="alert alert-success" style={{ marginTop: 18 }}>Added to your cart.</p>}
        </div>
      </div>
    </div>
  );
}
