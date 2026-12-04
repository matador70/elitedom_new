# Elitedom Storefront and Admin

This directory is the canonical React 19 + TypeScript + Vite frontend for Elitedom. It contains customer storefront journeys and the staff administration/control-plane UI.

## Local development

```bash
npm ci
VITE_API_URL=http://localhost:8000/api/v1 npm run dev
```

The development server listens on `http://localhost:3000` to preserve the existing backend CORS and local infrastructure contract.

Quality gates:

```bash
npm run check:design-system
npm run lint
npm run check:types
npm run test:unit
npm run build
```

`npm run verify` runs the full local frontend quality checks. Unit tests use the existing Node 22 runtime and do not require additional packages. CI installs from the committed lockfile with `npm ci`.

## Source organization

```text
src/
├── pages/        Route-level React screens
├── components/   Reusable storefront/admin UI
├── lib/          Typed API/auth/catalog/session/preferences helpers
├── styles/       Global styles and design-system entry points
└── types/        Shared TypeScript/API types
```

`src/router.tsx` owns browser routing. `src/main.tsx` is the only DOM bootstrap entry point.

## Product guarantees

New UI must preserve:

- English and Arabic;
- LTR and RTL;
- light, dark and system theme preference;
- responsive mobile/tablet/desktop behavior;
- loading, empty, error and disabled states;
- keyboard/focus/accessibility behavior;
- server-authoritative money, stock, payment, permission and order state.

The browser must never contain private payment/Odoo/Twilio/email/database credentials. `VITE_*` values are public build-time browser configuration.

## Routing and SEO

React Router handles SPA routes such as `/`, `/admin/launch`, and future storefront/account routes. Production Nginx uses `try_files ... /index.html` so deep links resolve correctly.

`scripts/generate-seo.mjs` generates `public/robots.txt` and `public/sitemap.xml` from `VITE_SITE_URL` before development/build commands.

## Production build

Vite emits static assets to `dist/`. The Docker image serves them with unprivileged Nginx and SPA fallback; public API/site/media URLs are build inputs, so changing them requires rebuilding the frontend image.

```bash
cd ../infrastructure
docker compose --env-file ../.env \
  -f docker-compose.yml \
  -f docker-compose.prod.yml \
  up -d --build frontend
```

Use a browser-reachable **HTTPS** API URL in production, not the internal Docker service hostname.

## V5.1 Glass review

The approved storefront replaces home, catalog, product, cart, checkout and confirmation. Existing account/admin routes and the monorepo remain. Use the browser verification command below to generate implementation evidence for the current revision.

For an isolated local design demo (no API, credentials, orders or payments):

```bash
npm ci
npm run preview:local
```

Open `http://127.0.0.1:3103/elitedom-NEW/`. Use another port only by running the equivalent Vite preview command manually. `dist-preview/` is separate from the production `dist/`. Prices/availability in this demo are pending; its confirmation is explicitly illustrative. Browser storage contains only demo cart product IDs and quantities. Never use this mode as an operational storefront.

For automated browser evidence:

```bash
npx playwright install chromium
npm run build:preview
# Keep preview:local running in another terminal.
npm run test:browser
```

`CHROME_PATH` can select an installed Chrome binary. `V51_URL` and `V51_OUTPUT` override the preview URL and screenshot directory. The matrix checks five widths, two languages and two themes. Structural source checks are contract checks, not proof of pixel equality or full accessibility conformance.

Live development uses the existing API (`VITE_STATIC_PREVIEW=false`). Backend inventory, quote, stock and final totals remain authoritative. Email is required by the existing checkout API. Shipping providers, electronic payment acceptance, commercial policies and deployment operations still require separate verification.

## Release quality and commercial acceptance

The Pages workflow records browser journey results, actual gzip bundle sizes, Chromium lab timings and axe rule findings. Download the `elitedom-quality-evidence` artifact. Lab data is not field Core Web Vitals or a WCAG conformance certification.

For commercial release readiness run `node --experimental-strip-types scripts/check-commercial-readiness.mjs`. Configure approved bilingual policies in `src/lib/store-policies.ts`. The check intentionally fails until the required data is complete. Configure the protected staging GitHub Environment with `SITE_URL` and `API_URL` (public HTTPS origins), deploy the exact main commit, then dispatch Staging commercial launch smoke. It exercises a guest cart and checkout quote without placing an order or initiating payment. Provider acceptance and live operator UAT are separate gates.
