# Commercial backend stabilization / V5.1 handoff

Status: proposed; CI on this commit and real operator acceptance must pass before production. No deployment or commercial rate approval is implied.

## Checkout contract

- GET /api/v1/orders/checkout/quote?governorate=Cairo&session_id=<random guest cart ID> returns decimal strings (subtotal, shipping, tax, total, currency EGP). Authenticated calls use the bearer session instead.
- POST /api/v1/orders/checkout uses the same cart identity. COD is the default. Guest COD requires customer_name, customer_mobile (Egyptian number), shipping_address and governorate; customer_email is optional. If omitted the existing non-null Partner email column uses an isolated, non-deliverable internal address. Do not expose it to the buyer or send mail to it. Do not automatically attach these guest orders to a phone account; support staff handle order lookup with appropriate verification.
- Send expected_total exactly as returned by the quote; staging and production reject omitted values, and any environment rejects a mismatched value with 409. Development-only omission is retained for legacy fixtures. Refresh and show the changed quote, then ask for confirmation again.
- Use cryptographically random guest session IDs; do not log or share them. A consumed cart cannot produce a second order in the current flow; a repeated request may return 404, not the original receipt. On network ambiguity do not automatically create another cart or resubmit a fresh purchase. Durable idempotency/replay and verified guest order recovery remain launch acceptance work.
- PAYMOB_ENABLED=false and frontend electronic payments flag false until provider acceptance; no provider keys required for COD.

## Launch gates (not yet proven for this revision)

1. CI, PostgreSQL migration and concurrency tests on the exact PR head; verify cancellation and stock release under real PostgreSQL.
2. Review remaining runtime dependency advisories after applying PR #23 package fixes and the reported python-jose fixed version for two older advisories. Do not treat advisory-only CI as a security pass. Review ECDSA, remaining JOSE advisories, compatible OpenTelemetry releases and tooling separately.
3. Operator must confirm supported shipping governorates, fees, fallback policy and whether product prices are tax inclusive; existing hardcoded rates and 14% calculation are unchanged, not approved commercial values. Reject deployment until signed off or configured correctly.
4. Run real staging COD cart -> quote -> order -> dispatch -> delivery -> collection and cancellation/stock restoration. Validate Odoo stock authority or keep sync disabled, Redis, TLS/CORS, staff MFA, backup/restore and real catalog.
5. Frontend V5.1 must use real API totals, support optional email for COD, preserve auth/session handling and never claim success without a valid order response.

Freeze unrelated features and architecture. Existing mypy findings and broader modules are debt, not a reason for unrelated rewrites. Remaining release blockers must be explicitly tracked.
