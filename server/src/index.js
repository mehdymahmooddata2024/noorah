const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');

const categoriesRouter = require('./routes/categories');
const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');
const authRouter = require('./routes/auth');
const contactRouter = require('./routes/contact');
const settingsRouter = require('./routes/settings');
const adminRouter = require('./routes/admin');
const reelsRouter = require('./routes/reels');
const visitsRouter = require('./routes/visits');
const inventoryRouter = require('./routes/inventory');
const migrate = require('./migrate');
const addPages = require('./pages');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, brand: 'Noorah — Perfume of Light' }));

app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/auth', authRouter);
app.use('/api/contact', contactRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/reels', reelsRouter);
app.use('/api/visits', visitsRouter);
app.use('/api/admin/inventory', inventoryRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// Product photos and reels uploaded in the admin panel (kept outside public/, so deploys never touch them)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
  maxAge: '30d',
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff')
}), (req, res) => res.status(404).end());

// Storefront: built React files, with index.html for client-side routes
const publicDir = path.join(__dirname, '..', 'public');
addPages(app, publicDir);
app.use(express.static(publicDir));
app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our end.' });
});

const PORT = process.env.PORT || 4000;
migrate()
  .catch((err) => console.error('Database update failed:', err.message))
  .then(() => app.listen(PORT, () => {
    console.log(`Noorah API running on http://localhost:${PORT}`);
  }));
