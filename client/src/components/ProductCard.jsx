import { Link } from 'react-router-dom';
import { bestSize } from '../format';

export default function ProductCard({ product }) {
  const defaultSize = bestSize(product.sizes);
  const soldOut = product.sizes?.length > 0 && product.sizes.every((s) => s.sold_out);

  return (
    <Link to={`/shop/${product.slug}`} className="card product-card">
      <div className="art">
        {soldOut && <span className="sold-out">Sold out</span>}
        <img src={product.image_url || '/images/bottle.jpg'} alt={`Noorah ${product.name} bottle`} className={`bottle-photo ${product.image_url ? 'own-photo' : ''}`} />
      </div>
      <div className="body">
        <span className="cat">{product.category_name}</span>
        <h3>{product.name}</h3>
        <p className="notes">{product.notes}</p>
        <div className="price">
          {defaultSize ? `৳${defaultSize.price} / ${defaultSize.ml}ml` : `৳${product.price_per_ml} per ml`}
        </div>
      </div>
    </Link>
  );
}
