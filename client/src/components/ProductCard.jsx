import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { bestSize, cartItem, money, photoOf } from '../format';

// The name is the link and covers the whole card; the cart button sits on top of it
export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const size = bestSize(product.sizes);
  const soldOut = product.sizes?.length > 0 && product.sizes.every((s) => s.sold_out);

  return (
    <article className="card product-card">
      <div className="art">
        {soldOut && <span className="sold-out">Sold out</span>}
        <img src={photoOf(product)} alt={`Noorah ${product.name} bottle`} loading="lazy" className={`bottle-photo ${product.image_url ? 'own-photo' : ''}`} />
      </div>
      <div className="body">
        <span className="cat">{product.category_name}</span>
        <h3><Link to={`/shop/${product.slug}`}>{product.name}</Link></h3>
        <p className="notes">{product.notes}</p>
        <div className="price">
          <span>{size ? <>{money(size.price)} <small>/ {size.ml}ml</small></> : `${money(product.price_per_ml)} per ml`}</span>
          {size && !soldOut && (
            <button type="button" className="quick-add" aria-label={`Add ${product.name} ${size.ml}ml to cart`} onClick={() => addItem(cartItem(product, size))}>+</button>
          )}
        </div>
      </div>
    </article>
  );
}
