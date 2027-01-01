import ArticleCard from '../components/ArticleCard';
import { useArticles } from '../articles';

export default function Articles() {
  const articles = useArticles();
  return (
    <div className="page container articles-page">
      <div className="section-head">
        <span className="eyebrow">Articles</span>
        <h2>The Perfume Guide</h2>
        <p>Simple advice on choosing, wearing and caring for perfume.</p>
      </div>
      {!articles && <p style={{ textAlign: 'center' }}>Loading…</p>}
      {articles?.length === 0 && <p style={{ textAlign: 'center' }}>Could not load the articles. Please refresh the page.</p>}
      <div className="article-grid">{articles?.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
    </div>
  );
}
