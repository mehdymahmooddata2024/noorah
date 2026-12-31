import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  const defaultSize = product.sizes?.find((s) => s.is_default) || product.sizes?.[0];

  return (
    <Link to={`/shop/${product.slug}`} className="card product-card">
      <div className="art">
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
