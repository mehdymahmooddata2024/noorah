import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import ProductCard from '../components/ProductCard';
import ComingSoon from '../components/ComingSoon';

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'all';
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = activeCategory !== 'all' ? { category: activeCategory } : {};
    api.get('/products', { params }).then((res) => {
      setProducts(res.data);
      setLoading(false);
    });
  }, [activeCategory]);

  function selectCategory(slug) {
    if (slug === 'all') setSearchParams({});
    else setSearchParams({ category: slug });
  }

  return (
    <div className="page container">
      <div className="section-head">
        <span className="eyebrow">Shop</span>
        <h2>The Noorah Collection</h2>
        <p>Priced per millilitre. Choose your size on the product page — 3ml, 6ml or 12ml.</p>
      </div>

      <div className="category-tabs">
        <button className={activeCategory === 'all' ? 'active' : ''} onClick={() => selectCategory('all')}>
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={activeCategory === c.slug ? 'active' : ''}
            onClick={() => selectCategory(c.slug)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ textAlign: 'center' }}>Loading the collection…</p>
      ) : products.length === 0 ? (
        <div className="empty-state">No products found in this collection yet.</div>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {!loading && activeCategory === 'all' && (
        <div style={{ marginTop: 80 }}>
          <ComingSoon />
        </div>
      )}
    </div>
  );
}
