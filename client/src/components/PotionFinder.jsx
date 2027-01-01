import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import Segments from './Segments';

// Each mood is matched against the fragrance notes typed in the admin panel,
// so new perfumes show up here by themselves.
const MOODS = [
  { id: 'mysterious', label: 'Mysterious', line: 'Dark oud, smoke and leather.', notes: /oud|agarwood|smok|leather|tobacco|bakhur|frankincense/i },
  { id: 'romantic', label: 'Romantic', line: 'Rose, jasmine and soft vanilla.', notes: /rose|jasmine|vanilla/i },
  { id: 'fresh', label: 'Fresh', line: 'Citrus, sea air and green tea.', notes: /citrus|bergamot|lemon|orange|neroli|marine|green|fresh/i },
  { id: 'calm', label: 'Calm', line: 'White musk, powder and sandalwood.', notes: /musk|powder|sandalwood/i },
  { id: 'royal', label: 'Royal', line: 'Saffron, amber and warm spice.', notes: /saffron|amber|spice|aged/i }
];

const soldOut = (p) => p.sizes?.length > 0 && p.sizes.every((s) => s.sold_out);

function matches(products, mood) {
  return products
    .map((product) => ({ product, score: (product.notes || '').split(',').filter((n) => mood.notes.test(n)).length }))
    .filter((m) => m.score > 0 && !soldOut(m.product))
    .sort((a, b) => b.score - a.score)
    .map((m) => m.product);
}

export default function PotionFinder({ products }) {
  const [moodId, setMoodId] = useState(MOODS[0].id);
  if (products.length === 0) return null;

  const mood = MOODS.find((m) => m.id === moodId);
  const found = matches(products, mood);

  return (
    <section id="find-your-potion" className="potion">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Mystic Potion</span>
          <h2>Find Your Potion</h2>
          <p>How do you want to feel today? Pick a mood and we'll match it to a perfume.</p>
        </div>
        <div className="category-tabs" role="group" aria-label="Mood">
          {MOODS.map((m) => (
            <button key={m.id} type="button" aria-pressed={m.id === moodId} className={m.id === moodId ? 'active' : ''} onClick={() => setMoodId(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <p className="potion-line" role="status">{found.length > 0 ? mood.line : 'Nothing in stock for this mood right now.'}</p>
        <Segments items={found} max={4}>
          {(own) => <div className="potion-grid">{own.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        </Segments>
        <p className="potion-more"><Link to="/shop">See all perfumes</Link></p>
      </div>
    </section>
  );
}
