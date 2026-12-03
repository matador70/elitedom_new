# ELITEDOM — Commercial Launch Edition

Independent commercial launch track for the Egyptian B2C store. The engineering R&D and ULTIMATE track remains in [elitedom-commerce-platform](https://github.com/mhmdwaelanwr/elitedom-commerce-platform).

## Scope

Launch the smallest dependable store that can accept, fulfill and reconcile real orders. Keep the existing React/Vite, FastAPI, PostgreSQL, Redis/Celery and Odoo connector architecture. Prioritize catalog, product detail, cart, guest checkout, cash on delivery, inventory, shipping, supplier operations, staff access, returns/warranty and order reconciliation. Defer optional payment providers, B2B expansion, loyalty and other nonessential integrations until validated.

Do not remove security controls, migrations, tests or audit trails. No production credentials, customer information, supplier terms or financial records belong in this public repository.

## Bootstrap status

This repository is being initialized from a pinned upstream source revision; this README alone is not an executable store. See the import workflow and commercial launch profile when present. A copied source baseline is not a production-approved release.

Upstream source: https://github.com/mhmdwaelanwr/elitedom-commerce-platform  
Baseline commit: b30ca86ed0e8477245a205607673dea179333410

## Release acceptance

A commercial release requires a verified COD order, correct stock decrement and cancellation recovery, staff MFA/RBAC, shipping and settlement workflow, real inventory reconciliation, HTTPS, backups/restoration and operational monitoring. Optional integrations must stay disabled unless configured and tested.
