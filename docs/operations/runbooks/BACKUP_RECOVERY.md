---
title: "Backup and Recovery Runbook"
status: current
owner: operations
document_type: runbook
verified_against: "5be8b80647ecdd5e5410a84b88edc2c1bd8a95f3"
review_trigger: "Backup and Recovery Runbook behavior, evidence, or source-of-truth changes."
---

# Backup and Recovery Runbook

## Purpose

Defines backup/restore execution rules for application and Odoo data.

## Current state

Repository scripts support database backup/restore for application and Odoo targets. Production backup location, encryption, retention and media/object-storage protection depend on the deployment and must be documented operationally.

## Invariants and controls

- Back up application and Odoo databases with explicit identity/date/release context.
- Protect backup credentials/files from source control and public storage.
- Test restore into a safe isolated target before claiming recovery readiness.
- After restore, run migrations as appropriate and verify readiness plus key domain counts/state.
- Reconcile media/object storage and external provider/ERP state where point-in-time boundaries differ.

## Source of truth

- `elitedom-store/infrastructure/scripts/backup.sh`
- `elitedom-store/infrastructure/scripts/restore.sh`
- `docs/operations/disaster-recovery/`

## Verification

Perform a release/environment-scoped restore drill and record evidence in launch acceptance.

## Change policy

Update this document in the same pull request as any change that alters the described behavior. Documentation must describe implemented behavior separately from planned or provider-dependent work.

## Automated recovery evidence

The paired restore drill uses a new network-isolated PostgreSQL 15 container, requires matching app/Odoo dump names, validates gzip integrity, stops on SQL errors, and checks application migration, order, product, reservation and ERP partner counts. It does not drop databases on the live server. Optional EXPECTED_* counts allow exact reconciliation against a fixture manifest.

The Commerce Load and Recovery workflow exercises 24 concurrent HTTP COD submissions for 12 units, verifies replay without overselling, backs up the isolated application and a synthetic ERP fixture, restores both, and rejects incomplete/invalid backup pairs. CI timing is diagnostic only, not a production SLA or full load benchmark. No production data, full Odoo filestore, off-site encryption, or deployment recovery RPO/RTO has been validated by this workflow.
