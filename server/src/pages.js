const fs = require('fs');
const path = require('path');
const pool = require('./db');
const asyncHandler = require('./utils/asyncHandler');

const SITE = 'https://noorahbd.com';
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Facebook, WhatsApp and Google read a page's title and picture without running the app,
// so an article's own title and picture are written into the HTML here.
module.exports = function addPages(app, publicDir) {
  const articles = () => JSON.parse(fs.readFileSync(path.join(publicDir, 'articles.json'), 'utf8'));

  app.get('/articles/:slug', (req, res, next) => {
    let article;
    let html;
    try {
      article = articles().find((a) => a.slug === req.params.slug);
      html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
    } catch (err) {
      return next();
    }
    if (!article) return next();
    const url = `${SITE}/articles/${article.slug}`;
    const head = `<title>${esc(article.title)} | Noorah</title>
    <meta name="description" content="${esc(article.summary)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Noorah" />
    <meta property="og:title" content="${esc(article.title)}" />
    <meta property="og:description" content="${esc(article.summary)}" />
    <meta property="og:image" content="${SITE}${esc(article.image)}" />
    <meta property="og:url" content="${url}" />`;
    return res.set('Cache-Control', 'no-cache').type('html').send(html.replace(/<!-- share -->[\s\S]*<!-- \/share -->/, () => head));
  });

  app.get('/sitemap.xml', asyncHandler(async (req, res) => {
    const [products] = await pool.query('SELECT slug FROM products WHERE is_active = 1 ORDER BY id');
    const pages = ['/', '/shop', '/articles', '/reels', '/about', '/faq', '/contact',
      ...articles().map((a) => `/articles/${a.slug}`), ...products.map((p) => `/shop/${p.slug}`)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}${esc(p)}</loc></url>`).join('\n')}
</urlset>`);
  }));
};
