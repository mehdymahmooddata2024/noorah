import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page container empty-state">
      <h2>Page not found</h2>
      <Link to="/" className="btn btn-solid" style={{ marginTop: 16 }}>Back Home</Link>
    </div>
  );
}
