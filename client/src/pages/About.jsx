export default function About() {
  return (
    <div className="page container" style={{ maxWidth: 820 }}>
      <div className="section-head">
        <span className="eyebrow">Our Story</span>
        <h2>Noorah — Perfume of Light</h2>
      </div>

      <img src="/images/welcome-poster.jpg" alt="Noorah brand poster" style={{ borderRadius: 12, marginBottom: 32, border: '1px solid var(--border)' }} />

      <p>
        Noorah began as a small counter of hand-labelled perfume bottles — oud, musk, rose and bakhur,
        each one dated and priced by the millilitre, the way perfume oil has always been sold. The name
        means "light," and every blend in the collection is built around that idea: warm, radiant
        scents that sit close to the skin rather than shouting across a room.
      </p>
      <p>
        Instead of competing on knock-offs of designer names, Noorah leans into fully original
        blends — <em>Shahi Oud</em>, <em>Musk Al Kaaba</em>, <em>Maryam</em>, <em>Havok</em> — each
        one its own signature rather than someone else's imitation.
      </p>

      <h3 style={{ marginTop: 40 }}>How It Works</h3>
      <p>
        Every scent is priced per millilitre. Pick a size — a 3ml traveler to try something new, a
        6ml signature bottle for daily wear, or a 12ml collector bottle at a better per-ml rate — and
        we bottle it fresh to order.
      </p>

      <img src="/images/collection-poster.jpg" alt="The Noorah collection" style={{ borderRadius: 12, marginTop: 32, border: '1px solid var(--border)' }} />

      <h3 style={{ marginTop: 40 }}>From the Counter</h3>
      <div className="about-gallery">
        <img src="/images/shop-1.jpeg" alt="Noorah perfume bottles with scent tags" />
        <img src="/images/shop-2.jpeg" alt="Noorah perfume bottles on display" />
      </div>
    </div>
  );
}
