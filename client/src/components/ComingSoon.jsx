// New perfumes that can't be ordered yet. To start selling one, add it as a product
// in the admin dashboard and remove it from this list.
const PERFUMES = [
  {
    name: 'Aqua Mist',
    mood: 'Unisex · Fresh & aquatic',
    text: 'Cool, clean and softly sophisticated. Made for summer days, the office and everyday wear.',
    notes: ['Bergamot', 'Marine', 'Neroli', 'White Musk']
  },
  {
    name: 'White Luxury',
    mood: 'Unisex · Clean & creamy',
    text: 'Soft, exclusive and luxurious, without a heavy oud smell. Made for meetings and special occasions.',
    notes: ['Bergamot', 'Sandalwood', 'White Musk', 'Soft Amber']
  },
  {
    name: 'Citrus Bloom',
    mood: 'Unisex · Bright & energetic',
    text: 'Refreshing citrus with a light, clean green-tea finish. Made for daytime and hot weather.',
    notes: ['Lemon', 'Sweet Orange', 'Green Tea', 'Neroli', 'Soft Musk']
  },
  {
    name: 'Velvet Rose',
    mood: 'Feminine · Soft & floral',
    text: 'A modern floral with a gentle sweetness. Made for daily wear and romantic evenings.',
    notes: ['Rose', 'Jasmine', 'Vanilla', 'White Musk']
  }
];

export default function ComingSoon() {
  return (
    <section id="coming-soon">
      <div className="section-head">
        <span className="eyebrow">Coming Soon</span>
        <h2>Four New Perfumes</h2>
        <p>Our own original scents, each planned as an alcohol-free perfume oil and as an Eau de Parfum spray.</p>
      </div>
      <div className="grid">
        {PERFUMES.map((p) => (
          <article key={p.name} className="card" style={{ padding: '32px 24px' }}>
            <span className="eyebrow">{p.mood}</span>
            <h3 style={{ marginTop: 10 }}>{p.name}</h3>
            <p>{p.text}</p>
            <div className="notes-list">
              {p.notes.map((n) => (
                <span key={n} className="note-chip">{n}</span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
