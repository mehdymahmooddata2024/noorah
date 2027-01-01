import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import ProductCard from '../components/ProductCard';
import Segments from '../components/Segments';
import { bestSize } from '../format';

const price = (p) => Number(bestSize(p.sizes)?.price ?? p.price_per_ml);

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'all';
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('');

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    api.get('/products').then((res) => setProducts(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Sprays first, then attar with its own collections
  const tabs = [
    { slug: 'all', name: 'All' },
    ...categories.filter((c) => c.is_spray),
    { slug: 'attar', name: 'All Attar' },
    ...categories.filter((c) => !c.is_spray)
  ];
  const inTab = (p) => activeCategory === 'all' || (activeCategory === 'attar' ? !p.is_spray : p.category_slug === activeCategory);

  function selectCategory(slug) {
    setSearchParams(slug === 'all' ? {} : { category: slug }, { preventScrollReset: true });
  }

  const words = search.trim().toLowerCase().split(/\s+/);
  const shown = products.filter((p) => inTab(p) && words.every((w) => `${p.name} ${p.notes} ${p.category_name}`.toLowerCase().includes(w)));
  if (sort) shown.sort((a, b) => (sort === 'low' ? price(a) - price(b) : price(b) - price(a)));

  return (
    <div className="page container">
      <div className="section-head">
        <span className="eyebrow">Shop</span>
        <h2>The Noorah Collection</h2>
        <p>Attar comes in 3ml, 6ml and 12ml, sprays in 15ml, 30ml, 50ml and 100ml.</p>
      </div>

      <div className="shop-tools">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search: oud, rose, musk…" aria-label="Search perfumes" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
          <option value="">Sort</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      <div className="category-tabs">
        {tabs.map((c) => (
          <button key={c.slug} type="button" aria-pressed={activeCategory === c.slug} className={activeCategory === c.slug ? 'active' : ''} onClick={() => selectCategory(c.slug)}>
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ textAlign: 'center' }}>Loading the collection…</p>
      ) : shown.length === 0 ? (
        <div className="empty-state">{search ? `Nothing found for “${search}”. Try a note like oud, rose or citrus.` : 'No products found in this collection yet.'}</div>
      ) : (
        <Segments items={shown}>
          {(own) => <div className="grid product-grid">{own.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        </Segments>
      )}
    </div>
  );
}
