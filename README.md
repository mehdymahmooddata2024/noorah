# Noorah — Perfume of Light

Full-stack e-commerce site for the Noorah perfume brand: React (Vite) frontend,
Node.js/Express API, MySQL database.

## Structure

```
website/
  server/   Node.js + Express + MySQL API
  client/   React (Vite) storefront + admin dashboard
```

## Prerequisites

- Node.js 18+
- MySQL 8+ (or MariaDB) running locally, with a user that can create databases

## 1. Database setup

Create the schema (this also creates the `noorah` database):

```powershell
mysql -u root -p < server/sql/schema.sql
```

## 2. Backend setup

```powershell
cd server
copy .env.example .env
# edit .env: set DB_PASSWORD, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
npm install
npm run seed      # creates categories, the 18 Noorah products, sizes, and the admin user
npm run dev        # starts API on http://localhost:4000
```

## 3. Frontend setup

In a second terminal:

```powershell
cd client
npm install
npm run dev        # starts the site on http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:4000`, so just
open http://localhost:5173.

## Admin dashboard

Visit `/admin/login` and sign in with the `ADMIN_USERNAME` / `ADMIN_PASSWORD`
you set in `server/.env` (re-run `npm run seed` after changing them). From the
dashboard you can view/update orders and manage product pricing & visibility.

## Catalog

The seed script loads the 18-scent Noorah collection across three categories
(Signature Ouds, Arabian Classics, Bold & Modern), each sold in 3ml / 6ml / 12ml
sizes priced per millilitre, matching the brand's existing collection poster.

Pricing, descriptions and fragrance notes are editable from the admin Products
page, or directly in `server/src/seed.js`.

## Checkout & payments

Orders support Cash on Delivery, bKash, or Nagad (customer enters their own
transaction ID for the latter two — there's no live payment gateway wired in,
matching the "inbox to order" style of the existing business). Hook up a real
payment gateway (SSLCommerz, bKash merchant API, etc.) later by extending
`server/src/routes/orders.js`.

## Live site

https://noorahbd.com runs as one Node.js app in cPanel (`noorah-app`): Express
serves the API and the built storefront from `noorah-app/public`. Passwords live
only in `noorah-app/.env` on the hosting, never in this repository.

First-time setup on a new, empty database: fill in `.env`, then run `npm run setup`.

## Deploying

Every push to `main` goes live by itself, usually within about 6 minutes:

1. `.github/workflows/publish.yml` builds the site and saves it to the `live` branch.
   If the build fails, the live site stays as it is.
2. A cPanel cron job checks that branch every 5 minutes and runs `hosting/install.sh`,
   which copies the new version into `noorah-app`, installs packages if they changed,
   and restarts the app. It never touches `.env` or the database.

Don't edit the `live` branch by hand. The install log is `noorah-deploy.log` in the
hosting home folder.
