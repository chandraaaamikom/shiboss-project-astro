# Shiboss

Shiboss is a dine-in ordering experience and operations dashboard for Kedai Susu Segar Shi Boss. Astro owns the page routes, shared layouts, and navigation. Existing interactive customer and admin screens run as focused React islands, with screen modules loaded per route.

## Requirements

- Node.js `>=22.23.4`
- npm `>=9.6.5`

## Local development

```sh
npm install
npm run dev
```

The Astro dev server listens on port `3000`. Set `DISABLE_HMR=true` in environments where hot module replacement and file watching should be disabled.

## Build and serve

```sh
npm run build
npm start
```

Astro writes the static site to `dist/`. The existing Express server serves that directory, listens on `PORT` (default `3000`), and exposes `/healthz` for the deployment health check.

Customer routes: `/`, `/menu`, `/cart`, `/checkout`, `/payment`, `/order`.

Admin routes: `/admin`, `/admin/menu`, `/admin/orders`, `/admin/qris`, `/admin/login`.

Customer cart and in-progress order UI state use `sessionStorage`; this is not backend or cross-device persistence. Admin access is verified with Supabase Auth and the `admin_users` allowlist; session storage does not grant authorization. Customer menu, admin menu, orders, payments, and menu photos are stored in Supabase.

See [Supabase setup](docs/supabase-setup.md) for environment configuration, migration/seed application, and first-admin provisioning.

For Astro's local static preview instead of Express:

```sh
npm run preview
```

## Brand assets

The logo, favicon set (`32/180/192/512`), square mark, and 1200×630 Open Graph card live in `public/assets/`. They are generated from `public/assets/logo-shiboss-2026.jpg`:

```sh
powershell -ExecutionPolicy Bypass -File scripts/generate-brand-assets.ps1
```

Menu photos live in `public/assets/menu/` (800×800 WebP) and are mapped by `src/data/menuPhotos.ts`. Admin uploads from the dashboard override them per item. To rebuild the bundled set from the Drive shoot:

```sh
node scripts/build-menu-photos.mjs
```

Set `PUBLIC_SITE_URL` in production (for example `https://shiboss.id`) so `<link rel="canonical">` and the `og:image` URL are absolute. WhatsApp and other chat apps cannot reliably resolve relative preview images.

## Checks

```sh
npm run lint
npm test
```

`npm run clean` removes generated `dist/` and `.astro/` output only; it preserves application source and the Express server.
