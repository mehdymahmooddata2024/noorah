import { useSettings } from '../context/SettingsContext';
import { waLink } from '../format';

export default function Footer() {
  const { settings } = useSettings();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>Noorah — Perfume of Light</h4>
            <p className="slogan">Mystic Potion</p>
            <p>
              Hand-selected perfume and oud oils, bottled by the millilitre. Rooted in Arabian
              perfumery tradition, made for everyday wear.
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              <li><a href="/shop?category=perfume-sprays">Perfume Sprays</a></li>
              <li><a href="/shop?category=attar">All Attar</a></li>
              <li><a href="/shop?category=signature-ouds">Signature Ouds</a></li>
              <li><a href="/shop?category=arabian-classics">Arabian Classics</a></li>
              <li><a href="/shop?category=bold-modern">Bold &amp; Modern</a></li>
            </ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <ul>
              {settings.whatsapp && <li><a href={waLink(settings.whatsapp)} target="_blank" rel="noreferrer">WhatsApp: {settings.whatsapp}</a></li>}
              {settings.phone && <li><a href={`tel:${settings.phone}`}>Call: {settings.phone}</a></li>}
              {settings.facebook && <li><a href={settings.facebook} target="_blank" rel="noreferrer">Facebook</a></li>}
              <li>Cash on delivery available</li>
              <li><a href="/articles">Articles</a></li>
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
