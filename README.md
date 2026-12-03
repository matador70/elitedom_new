# ELITEDOM — Commercial Launch Edition

Independent Egyptian B2C commercial launch track, extracted from [ELITEDOM Commerce Platform](https://github.com/mhmdwaelanwr/elitedom-commerce-platform). ULTIMATE engineering R&D stays upstream.

The imported runtime preserves React/Vite/TypeScript, FastAPI, PostgreSQL, Redis/Celery, Odoo 17, migrations, tests, and original licensing. The initial baseline is upstream commit b30ca86ed0e8477245a205607673dea179333410.

## Launch focus
Catalog, product detail, cart, guest checkout, cash on delivery, inventory, fulfillment, supplier operations, staff security, warranty and reconciliation. Electronic payment UI is opt-in; backend Paymob remains disabled by default. Optional functionality remains in the codebase pending deliberate scope controls.

## Start
```bash
cd elitedom-store
cp .env.example .env
make dev
```
Development is not production. Never commit real credentials or use demo data as real inventory.

See [commercial launch runbook](docs/COMMERCIAL_LAUNCH.md), [runtime guide](elitedom-store/README.md), [license](LICENSE) and [notices](NOTICE). Independent CI is required; production still needs verified provider/ERP acceptance as applicable, actual order fulfillment, HTTPS, monitoring, and backup/restore. Upstream release/deployment workflows are archived as references, not activated automatically.
