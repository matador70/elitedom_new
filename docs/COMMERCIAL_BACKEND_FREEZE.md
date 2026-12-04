# Commercial backend stabilization / V5.1 handoff

Status: proposed; CI on this commit and real operator acceptance must pass before production. No deployment or commercial rate approval is implied.

## Checkout contract

- GET /api/v1/orders/checkout/quote?governorate=Cairo&session_id=<random guest cart ID> returns cart_id and decimal strings (subtotal, shipping, tax, total, currency EGP). Authenticated calls use the bearer session instead.
- POST /api/v1/orders/checkout uses the same cart identity. COD is the default. Guest COD requires customer_name, customer_mobile (Egyptian number), shipping_address and governorate; customer_email is optional. If omitted the existing non-null Partner email column uses an isolated, non-deliverable internal address. Do not expose it to the buyer or send mail to it. Do not automatically attach these guest orders to a phone account; support staff handle order lookup with appropriate verification.
- Send expected_total exactly as returned by the quote; staging and production reject omitted values, and any environment rejects a mismatched value with 409. Development-only omission is retained for legacy fixtures. Refresh and show the changed quote, then ask for confirmation again.
- Send checkout_cart_id from the quote for COD (required outside development). Same owner, same cart ID and same checkout payload replay the existing order, including its current state; different details return 409 and another owner receives 404. Persisted cart/order linkage and request fingerprint are written in the same transaction. Retry the same request after network ambiguity, never a fresh cart. The current routed frontend retries an ambiguous COD request in memory; recovery after browser reload or lost session still needs verified operator support. Electronic payment replay is out of scope while disabled.
- PAYMOB_ENABLED=false and frontend electronic payments flag false until provider acceptance; no provider keys required for COD.

## Launch gates (not yet proven for this revision)

1. CI, PostgreSQL migration and concurrency tests on the exact PR head; verify cancellation and stock release under real PostgreSQL.
2. Review remaining runtime dependency advisories after applying PR #23 package fixes, replacing python-jose with PyJWT and updating the compatible OpenTelemetry 1.45.2/0.66b2 family. Do not treat advisory-only CI as a security pass. Tooling and any remaining findings need separate classification.
3. Operator must confirm supported shipping governorates, fees, fallback policy and whether product prices are tax inclusive; existing hardcoded rates and 14% calculation are unchanged, not approved commercial values. Reject deployment until signed off or configured correctly.
4. Run real staging COD cart -> quote -> order -> dispatch -> delivery -> collection and cancellation/stock restoration. Validate Odoo stock authority or keep sync disabled, Redis, TLS/CORS, staff MFA, backup/restore and real catalog.
5. Frontend V5.1 must use real API totals, support optional email for COD, preserve auth/session handling and never claim success without a valid order response.

Freeze unrelated features and architecture. Existing mypy findings and broader modules are debt, not a reason for unrelated rewrites. Remaining release blockers must be explicitly tracked.
