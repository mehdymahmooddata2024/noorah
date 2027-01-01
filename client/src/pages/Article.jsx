import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import { useArticles } from '../articles';
import ArticleCard from '../components/ArticleCard';
import ProductCard from '../components/ProductCard';
import Segments from '../components/Segments';
import NotFound from './NotFound';

export default function Article() {
  const { slug } = useParams();
  const articles = useArticles();
  const [products, setProducts] = useState([]);
  const article = articles?.find((a) => a.slug === slug);

  useEffect(() => {
    api.get('/products').then((res) => setProducts(res.data)).catch(() => {});
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!article) return undefined;
    const before = document.title;
    document.title = `${article.title} | Noorah`;
    return () => { document.title = before.includes('| Noorah') ? 'Noorah — Perfume of Light | Mystic Potion' : before; };
  }, [article]);

  if (!articles) return <div className="page container"><p>Loading…</p></div>;
  if (!article) return <NotFound />;

  const shown = article.products.map((s) => products.find((p) => p.slug === s)).filter(Boolean);
  const at = articles.indexOf(article);
  const more = [1, 2, 3].map((n) => articles[(at + n) % articles.length]);

  return (
    <div className="page container">
      <article className="article">
        <Link to="/articles" className="article-back">← All articles</Link>
        <h1>{article.title}</h1>
        <p className="article-summary">{article.summary}</p>
        <img src={article.image} alt="" className="article-photo" />
        {article.body.map((b, i) => {
          if (b.h) return <h2 key={i}>{b.h}</h2>;
          if (b.list) return <ul key={i}>{b.list.map((t) => <li key={t}>{t}</li>)}</ul>;
          return <p key={i}>{b.p}</p>;
        })}
      </article>
      {shown.length > 0 && (
        <section className="article-after">
          <h2>Perfumes to try</h2>
          <Segments items={shown}>
            {(own) => <div className="article-products">{own.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
          </Segments>
        </section>
      )}
      <section className="article-after">
        <h2>Read next</h2>
        <div className="article-grid">{more.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
      </section>
    </div>
  );
}
