# Commercial launch track

## Boundary
This repository owns the independently deployable B2C launch edition, pinned initially to upstream commit b30ca86ed0e8477245a205607673dea179333410. ULTIMATE engineering experiments and PR #140 remain upstream until validated and deliberately backported. No shared production databases or secrets.

## Launch defaults
- COD is the default and only visible payment method until VITE_ELECTRONIC_PAYMENTS_ENABLED=true at frontend build time. Keep PAYMOB_ENABLED=false and legacy Stripe credentials unset until provider acceptance. These are separate flags; frontend visibility is not API authorization.
- Start with one API worker and one Celery worker concurrency; measure CPU, RAM, queue lag and response latency before scaling.
- Keep the existing catalog, cart, checkout, order/fulfillment, inventory, suppliers, warranty and staff security code. B2B, loyalty and other modules remain in the source for compatibility; they have not all been hidden or disabled.
- Do not enable Odoo synchronization until the connector, warehouse and inventory authority have been reconciled; once enabled, Odoo remains the authoritative stock source. Avoid dual writes.
- Use distinct Compose project/deployment hosts and volumes from the engineering environment. Upstream fixed container names prevent side-by-side operation on the same host without additional isolation.

## Operator sequence
1. Copy elitedom-store/.env.example to .env and fill environment-specific secrets outside Git. Configure HTTPS, allowed hosts, CORS, MFA, Redis rate limiting and database credentials.
2. Validate production Compose, run database migrations, install/verify Odoo connector if in scope, create staff accounts and import approved catalog/inventory. Never use demo seed as real inventory.
3. Prove COD checkout, stock decrement, cancellation/release, shipping and settlement, warranty, reconciliation and backup/restore in staging.
4. Activate the store only after real operator acceptance. Measure delivered paid orders and contribution after shipping, returns and fees rather than just orders created.
5. Keep optional provider keys disabled until provider verification. Do not expose sensitive commercial records in this public repo.

## CI and provenance
Independent CI includes backend lint/tests, PostgreSQL migrations, Odoo addon checks, frontend checks and Compose validation. Upstream workflows are preserved under docs/upstream-ci-reference as inactive references; deployment and release gates require adaptation before launch. No production approval is implied.
