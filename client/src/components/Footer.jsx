export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>Noorah — Perfume of Light</h4>
            <p>
              Hand-selected perfume and oud oils, bottled by the millilitre. Rooted in Arabian
              perfumery tradition, made for everyday wear.
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              <li><a href="/shop">All Collections</a></li>
              <li><a href="/shop?category=signature-ouds">Signature Ouds</a></li>
              <li><a href="/shop?category=arabian-classics">Arabian Classics</a></li>
              <li><a href="/shop?category=bold-modern">Bold &amp; Modern</a></li>
            </ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <ul>
              <li>WhatsApp / Inbox to order</li>
              <li>Cash on delivery available</li>
              <li><a href="/faq">FAQ</a></li>
              <li><a href="/contact">Contact us</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Noorah. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
