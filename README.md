# ELITEDOM — Commercial Launch Edition

Independent Egyptian B2C commercial launch track, extracted from [ELITEDOM Commerce Platform](https://github.com/mhmdwaelanwr/elitedom-commerce-platform). ULTIMATE engineering R&D stays upstream.

The imported runtime preserves React/Vite/TypeScript, FastAPI, PostgreSQL, Redis/Celery, Odoo 17, migrations, tests, and original licensing. The initial baseline is upstream commit b30ca86ed0e8477245a205607673dea179333410.

## Launch focus
Catalog, product detail, cart, guest checkout, cash on delivery, inventory, fulfillment, supplier operations, staff security, warranty and reconciliation. Electronic payment UI is opt-in; backend Paymob remains disabled by default. Optional functionality remains in the codebase pending deliberate scope controls.

## Repository architecture

ELITEDOM uses a modular full-stack monorepo. The frontend follows a component/page-oriented React structure; business capabilities are separated in the FastAPI backend. Keep the current physical paths stable for Docker, CI, previews, and parallel feature branches.

| Area | Location | Responsibility |
| --- | --- | --- |
| Frontend | [frontend/](elitedom-store/frontend/) | React, Vite, TypeScript storefront and staff UI |
| Backend | [backend/](elitedom-store/backend/) | FastAPI, business rules, authorization and API contracts |
| ERP | [odoo/](elitedom-store/odoo/) | Odoo 17 add-ons and ERP integration |
| Infrastructure | [infrastructure/](elitedom-store/infrastructure/) | Docker Compose development, E2E and production topologies |
| Engineering scripts | [scripts/](elitedom-store/scripts/) | Validation and release tooling |
| Documentation | [docs/](docs/) | Architecture, product, engineering and operational knowledge |

### Frontend organization

- [pages/](elitedom-store/frontend/src/pages/) — Home, Catalog, Product Detail, Cart, Checkout, Account, Warranty and admin routes.
- [components/](elitedom-store/frontend/src/components/) — Reusable storefront and authentication UI.
- [lib/](elitedom-store/frontend/src/lib/) — API clients, session, cart, checkout, commerce rules and helpers.
- [hooks/](elitedom-store/frontend/src/hooks/) — Shared React hooks.
- [assets/](elitedom-store/frontend/src/assets/), [styles/](elitedom-store/frontend/src/styles/) and [types/](elitedom-store/frontend/src/types/) — Shared assets, styles and types.
- [routes/](elitedom-store/frontend/src/routes/) — Domain route registrations.
- [router.tsx](elitedom-store/frontend/src/router.tsx) and [main.tsx](elitedom-store/frontend/src/main.tsx) — Routing and application entry point.
- [e2e/](elitedom-store/frontend/e2e/) — Browser tests.

### Backend organization

- [app/modules/](elitedom-store/backend/app/modules/) — Products, inventory, orders, payments, shipping, fulfillment, customers, auth, admin, suppliers, warranty, reporting, loyalty, marketing and B2B.
- [app/integrations/](elitedom-store/backend/app/integrations/) — External provider adapters (presence does not imply production enablement).
- [app/middleware/](elitedom-store/backend/app/middleware/) and [app/shared/](elitedom-store/backend/app/shared/) — Cross-cutting backend functionality.
- [app/tests/](elitedom-store/backend/app/tests/) and [alembic/](elitedom-store/backend/alembic/) — Backend tests and database migrations.

Business capabilities may span frontend and backend directories; the server remains authoritative for authorization and checkout totals. The map describes existing paths, not a claim that every module is ready for launch. See [architecture documentation](docs/architecture/README.md) for deeper system boundaries.

## Start
```bash
cd elitedom-store
cp .env.example .env
make dev
```
Development is not production. Never commit real credentials or use demo data as real inventory.

See [commercial launch runbook](docs/COMMERCIAL_LAUNCH.md), [runtime guide](elitedom-store/README.md), [license](LICENSE) and [notices](NOTICE). Independent CI is required; production still needs verified provider/ERP acceptance as applicable, actual order fulfillment, HTTPS, monitoring, and backup/restore. Upstream release/deployment workflows are archived as references, not activated automatically.
