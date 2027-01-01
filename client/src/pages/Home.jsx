import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import ProductCard from '../components/ProductCard';
import NewPerfumes from '../components/NewPerfumes';
import PotionFinder from '../components/PotionFinder';
import Reels from '../components/Reels';
import ArticleCard from '../components/ArticleCard';
import { useArticles } from '../articles';
import { useSettings } from '../context/SettingsContext';
import { money, photoOf } from '../format';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get('/products').then((res) => setProducts(res.data));
    api.get('/categories').then((res) => setCategories(res.data));
  }, []);

  const articles = useArticles();
  const { settings } = useSettings();
  // The sprays have their own section at the top, so they aren't repeated here
  const featured = products.filter((p) => p.is_featured && !p.is_spray).slice(0, 10);

  return (
    <div>
      <section className="hero">
        <video className="hero-media" src="/video/hero.mp4" autoPlay muted loop playsInline poster="/images/cover.png" />
        <div className="hero-mist" aria-hidden="true"><i /><i /><i /></div>
        <div className="hero-sparks" aria-hidden="true">{[...Array(14).keys()].map((n) => <i key={n} style={{ '--n': n }} />)}</div>
        <div className="hero-overlay">
          <span className="eyebrow">Noorah</span>
          <h1>Perfume of Light</h1>
          <p className="slogan">Mystic Potion</p>
          <p className="tagline">Oud, perfume oils and Eau de Parfum sprays.</p>
          <p className="lede">
            A collection of signature ouds, Arabian classics and bold modern blends — hand-selected
            and sold fresh, from 3ml travel vials to full collector bottles.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-solid">Shop the Collection</Link>
            <Link to="/about" className="btn btn-ghost">Our Story</Link>
          </div>
        </div>
      </section>

      <section className="trust-strip container">
        <div className="trust-item">Cash on delivery, nationwide</div>
        {settings.free_delivery_over > 0 && <div className="trust-item">Free delivery from {money(settings.free_delivery_over)}</div>}
        <div className="trust-item">Fresh-bottled to order</div>
        <div className="trust-item">Original blends — no clone names</div>
        <div className="trust-item">Dated &amp; batch-labelled bottles</div>
      </section>

      <div className="page container" style={{ paddingBottom: 0 }}>
        <NewPerfumes />
      </div>

      <PotionFinder products={products} />

      {featured.length > 0 && (
        <section className="page container" style={{ paddingBottom: 0 }}>
          <div className="section-head">
            <span className="eyebrow">Best Loved</span>
            <h2>Featured Attars</h2>
            <p>Perfume oils you can try from a small 3ml bottle.</p>
          </div>
          <div className="grid product-grid featured-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <div className="page container" style={{ paddingBottom: 0 }}>
        <Reels strip />
      </div>

      <section className="page container">
        <div className="section-head">
          <span className="eyebrow">Explore</span>
          <h2>Attar Collections</h2>
          <p>Start small or go all in.</p>
        </div>
        <div className="collection-grid">
          {categories.filter((c) => !c.is_spray).map((c) => {
            const own = products.filter((p) => p.category_name === c.name);
            const face = own.find((p) => !photoOf(p).endsWith('/bottle.jpg')) || own[0];
            return (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className="card collection">
                {face && <img src={photoOf(face)} alt="" loading="lazy" />}
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="page container" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <span className="eyebrow">The Ritual</span>
          <h2>How to Wear Perfume Oil</h2>
          <p>One bottle, three steps. Oil-based perfume behaves differently from a spray — here's how to get it right.</p>
        </div>
        <div className="steps-grid">
          <div className="step-card">
            <span className="step-num">01</span>
            <h3>Dab, don't spray</h3>
            <p>Touch a drop to your pulse points — wrists, neck, behind the ears. A little goes a long way; our perfume oil is concentrated.</p>
          </div>
          <div className="step-card">
            <span className="step-num">02</span>
            <h3>Let it bloom</h3>
            <p>Give it a minute or two on skin before judging the scent. Oil-based perfume opens up slowly as it warms.</p>
          </div>
          <div className="step-card">
            <span className="step-num">03</span>
            <h3>Reapply light</h3>
            <p>Because it's oil, the perfume lingers for hours. Touch up lightly later in the day rather than reapplying heavily.</p>
          </div>
        </div>
      </section>

      <section className="page container" style={{ paddingTop: 0 }}>
        <div className="section-head">
          <span className="eyebrow">Authenticity</span>
          <h2>How You Know It's Real</h2>
          <p>Bangladesh's perfume market has a lot of cut compound passed off as oud. Three checks you can run on any oud or perfume oil.</p>
        </div>
        <div className="compare-grid">
          <div className="compare-card">
            <span className="eyebrow">Test 01</span>
            <h3>How it sits on skin</h3>
            <div className="compare-row real">
              <strong>Real</strong>
              <p>A real perfume oil warms slowly on skin and lasts for hours.</p>
            </div>
            <div className="compare-row fake">
              <strong>Fake</strong>
              <p>Sold as pure oil but smells sharply of alcohol, and is gone within an hour.</p>
            </div>
          </div>
          <div className="compare-card">
            <span className="eyebrow">Test 02</span>
            <h3>The bottle itself</h3>
            <div className="compare-row real">
              <strong>Real</strong>
              <p>Named blend, MFG/EXP dates and batch info on every bottle.</p>
            </div>
            <div className="compare-row fake">
              <strong>Fake</strong>
              <p>No dates, no batch number — just a vague "Arabian perfume" label.</p>
            </div>
          </div>
          <div className="compare-card">
            <span className="eyebrow">Test 03</span>
            <h3>The price</h3>
            <div className="compare-row real">
              <strong>Real</strong>
              <p>Oud and rose cost more than musk or citrus blends — raw material cost, not arbitrary markup.</p>
            </div>
            <div className="compare-row fake">
              <strong>Fake</strong>
              <p>Every "luxury" scent priced the same, regardless of what's supposedly inside.</p>
            </div>
          </div>
        </div>
      </section>

      {articles?.length > 0 && (
        <section className="page container" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <span className="eyebrow">Articles</span>
            <h2>The Perfume Guide</h2>
          </div>
          <div className="article-grid">{articles.slice(0, 3).map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
          <p className="reels-more"><Link to="/articles">See all articles</Link></p>
        </section>
      )}

      <section className="container" style={{ paddingBottom: 80 }}>
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <span className="eyebrow">Ordering</span>
          <h2>Inbox to Order, or Checkout Online</h2>
          <p>
            Order directly through the website with cash on delivery, bKash or Nagad — or message us
            on WhatsApp if you'd rather chat first.
          </p>
          <Link to="/contact" className="btn btn-ghost" style={{ marginTop: 16 }}>Get in Touch</Link>
        </div>
      </section>
    </div>
  );
}
