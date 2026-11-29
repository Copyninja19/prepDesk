# Prep Desk 3.0 first implementation phase

Goal: add a tested compatibility foundation, typed shared goals/categories/workspaces and universal navigation without replacing the proven sync envelope or removing legacy features.

Spec: ../specs/2026-11-20-prepdesk-3-design.md, approved with the user's seven engineering conditions.

Architecture: introduce a versioned additive foundation dataset `prep-desk-growth-v3`. Existing task, log, exam, note and meal records remain canonical in their existing collections during this first phase; references identify source collection and ID rather than copying records. This deliberately postpones destructive canonical cutover until its migration and compatible fallback have been proven. The new Worker rejects older writes to accounts containing the foundation. No production deployment.

- [x] Freeze the existing release/source and verify rollback inputs.
- [x] Implement pure deterministic foundation conversion and strict server validation, including relational and legacy compatibility tests.
- [x] Integrate dataset into account/guest persistence, merges, recovery and deletion; negotiate client capability and test stale clients/concurrent writes.
- [x] Implement universal goals and workspace preferences/navigation, preserving existing domain views, independent goals and record references.
- [x] Refine neutral dark surfaces and immersive accessible focus presentation while retaining the existing timer engine.
- [x] Verify affected and existing workflows, migrated sample data, actual desktop/phone visuals, and document compatibility/fallback limitations. Provide local preview and comparisons. Keep the existing Grove release ZIP intact.

Evidence: docs/growth-foundation/release.md, verification.txt (88/88), final-checks.txt (15/15), universal-categories-checks.txt (11/11), capture-evidence.json (24 views). No deployment. Ruling: additive typed foundation preserves legacy canonical collections for this phase; destructive canonical conversion is deferred until a compatible writable fallback is available. This avoids pretending an old application can losslessly edit new goal records.
