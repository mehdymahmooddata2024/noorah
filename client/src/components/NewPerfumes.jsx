import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useCart } from '../context/CartContext';
import { bestSize, money } from '../format';

// Shows the Perfume Sprays on sale. Prices, photos and text come from the admin panel.
export default function NewPerfumes() {
  const { addItem } = useCart();
  const [perfumes, setPerfumes] = useState([]);
  const [added, setAdded] = useState(null);

  useEffect(() => {
    api.get('/products', { params: { category: 'perfume-sprays' } }).then((res) => setPerfumes(res.data)).catch(() => {});
  }, []);

  if (perfumes.length === 0) return null;

  function add(p, size) {
    addItem({
      product_id: p.id, size_id: size.id, product_name: p.name, ml: size.ml, label: size.label, unit_price: Number(size.price), quantity: 1
    });
    setAdded(p.id);
  }

  return (
    <section id="new-perfumes">
      <div className="section-head">
        <span className="eyebrow">New Arrivals</span>
        <h2>New Perfume Sprays</h2>
        <p>Our own original scents as Eau de Parfum sprays, in 30ml, 50ml and 100ml.</p>
      </div>
      <div className="grid">
        {perfumes.map((p) => {
          const size = bestSize(p.sizes);
          return (
            <article key={p.id} className="card soon-card">
              <Link to={`/shop/${p.slug}`} className="soon-photo">
                <img src={p.image_url || '/images/bottle.jpg'} alt={`Noorah ${p.name} bottle`} width="800" height="960" loading="lazy" />
              </Link>
              <div className="soon-body">
                <h3><Link to={`/shop/${p.slug}`}>{p.name}</Link></h3>
                <p>{p.tagline}</p>
                <div className="notes-list">
                  {(p.notes || '').split(',').filter(Boolean).map((n) => <span key={n} className="note-chip">{n.trim()}</span>)}
                </div>
                {size && (
                  <div className="soon-buy">
                    <strong>{money(size.price)} <small>/ {size.ml}ml</small></strong>
                    <button className="btn btn-solid btn-small" disabled={size.sold_out} onClick={() => add(p, size)}>{size.sold_out ? 'Sold out' : 'Add to Cart'}</button>
                    <span role="status">{added === p.id && <Link to="/cart">Added. View cart</Link>}</span>
                    <Link to={`/shop/${p.slug}`}>More sizes</Link>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
