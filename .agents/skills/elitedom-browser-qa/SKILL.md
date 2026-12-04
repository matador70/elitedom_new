---
name: elitedom-browser-qa
description: Verify frontend functionality, visual regressions, mobile layouts, accessibility and release evidence using real browser tests.
---

# elitedom-browser-qa

Start from the current commit, inspect the existing Playwright workflows and available environment. Capture screenshots of real rendered pages, not generated mockups presented as the site. Cover home, catalogue, detail, cart, checkout, customer and authorized admin routes as relevant. Test mobile and desktop, AR/EN, dark/light, no unexpected page errors, overflow, broken images or failed critical network requests. Distinguish static Pages demo from real-stack staging: no credentials, actual purchases or production data in preview. Test loading, empty, retry, invalid fields, offline and repeated submission. Use role-based locators and deterministic fixtures; avoid sleeps when a meaningful readiness condition exists. Run existing frontend lint/type/build and targeted browser tests; save screenshots, logs, exact SHA and pass/fail. Never merge failing work or declare production ready from a static preview.
References: https://github.com/anthropics/skills/tree/main/skills/webapp-testing ; https://playwright.dev/docs/best-practices
