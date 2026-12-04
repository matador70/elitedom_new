# Commercial policy approval worksheet — not publishable

Status: **DRAFT / OWNER APPROVAL REQUIRED**. Do not copy this file into the public storefront or mark the configuration approved until the operator has verified every field. No legal or commercial terms are represented as approved.

| Area | Required owner decision / evidence |
| --- | --- |
| Seller identity | Legal business name, trading name, registered address, registration/tax details where applicable |
| Delivery | Actual serviceable governorates and areas, carrier, verified rate table, handling and estimated delivery times, delivery exclusions, failed-delivery procedure |
| Warranty | Supplier-backed coverage by SKU, term, start date, eligible defects, exclusions, evidence, claim procedure and repair/replacement/refund handling |
| Returns and refunds | Approved conditions, applicable statutory rights, timelines, return-shipping responsibility, refund method and settlement timing |
| Privacy | Actual personal data, purpose, recipients/processors, retention, security, rights/contact and cookies |
| Terms | Order acceptance, price/stock verification, cancellation, payment method, complaints and mandatory rights |
| Contact | Official monitored email, business phone, working hours and address |
| Approval | Owner, reviewer, effective date, approved Arabic and English wording |

## Proposed flow (not binding terms)

- Show the backend quote before confirmation; never publish example shipping rates as actual tariffs.
- Keep electronic payments disabled until provider acceptance. COD only is the existing launch configuration.
- Display verified warranty duration per product; do not promise blanket coverage without supplier evidence.
- Provide a support channel and clearly explain how to request service, return or warranty handling after final approval.
- Ensure both languages match the approved terms. Do not restrict mandatory consumer rights.
- Complete `src/lib/store-policies.ts` only with final verified data; run the commercial readiness check before launch.

Actual shipping, COD settlement, returns and provider acceptance must be evidenced on staging, not inferred from isolated CI.
