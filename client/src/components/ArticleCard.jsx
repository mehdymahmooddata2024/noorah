import { Link } from 'react-router-dom';

export default function ArticleCard({ article }) {
  return (
    <Link to={`/articles/${article.slug}`} className="card article-card">
      <img src={article.image} alt="" loading="lazy" />
      <div className="article-card-body">
        <h3>{article.title}</h3>
        <p>{article.summary}</p>
        <span className="article-read">Read the article</span>
      </div>
    </Link>
  );
}
