import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

// Short message after something goes into the cart, on every shop page
export default function Added() {
  const { lastAdded } = useCart();
  const [show, setShow] = useState(null);

  useEffect(() => {
    if (!lastAdded || Date.now() - lastAdded.at > 1000) return undefined;
    setShow(lastAdded);
    const timer = setTimeout(() => setShow(null), 4500);
    return () => clearTimeout(timer);
  }, [lastAdded]);

  return (
    <div role="status">
      {show && (
        <div className="added" key={show.at}>
          <span>✓ {show.name} {show.ml}ml added</span>
          <Link to="/cart" onClick={() => setShow(null)}>View cart</Link>
        </div>
      )}
    </div>
  );
}
