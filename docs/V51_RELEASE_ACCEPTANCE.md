# V5.1 release acceptance

The public Pages build is an isolated design demo, not a production store. No real orders, customer data or payments.

## Owner approval (blocking for commercial launch)

Complete all five bilingual policy sections in `elitedom-store/frontend/src/lib/store-policies.ts`: delivery coverage, pricing and delivery estimates; warranty periods and exclusions by product; returns/refunds and exceptions; privacy and data rights; terms and seller identity; official support phone and email. Approve only the actual final text with an effective date. Do not invent business facts. Electronic payments stay disabled until acceptance.

## Evidence

- Pages workflow runs browser journeys and emits Chromium bundle/route timings and axe WCAG-rule findings in the quality-evidence artifact. Local synthetic timings are not field Core Web Vitals or Lighthouse scores. Review violations, contrast, keyboard/screen-reader behavior manually before asserting WCAG conformance.
- Production smoke workflow requires exact deployed release SHA, HTTPS origins and a protected staging environment. Run provider tests with authorized sandbox accounts; retain order, stock, settlement, return, and backup/restore evidence. Never submit real payments during smoke.
- Catalog sitemap only contains verified public route types; product URL generation/SSR or prerendering and Search Console verification remain production infrastructure tasks.
