# Backend quality gates

Baseline on main 9899b2b: 173 tests passed; 74% reported statement coverage included test files. Application-only baseline was 7049/10541 statements (66.87%). 92 mypy findings; 3 dependency advisories in pytest and setuptools. See CI run 47409347431.

This change excludes test files from coverage (not application modules), establishes an initial 67% coverage floor, expands OAuth verification and competing-buyer regression tests, resolves targeted typing findings, upgrades audit-identified packages and makes dependency audits blocking. Targets of 85% application coverage and 90% critical-path coverage remain incremental goals, not achieved claims. Actual staging COD operation, tax/shipping approval, backup recovery, and load testing require a configured environment and operator evidence.
