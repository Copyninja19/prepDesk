# Prep Desk 3.0 readiness implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development to implement the bounded tasks below. Keep production unchanged.

**Goal:** Improve the current Grove candidate's first-use mobile journeys, Focus reliability and release evidence without replacing its data or authentication architecture.

**Architecture:** Extend the existing HTML/CSS/classic JavaScript product and Sites Worker. Canonical records, workspace generations, local drafts and compare-and-swap saves remain authoritative. Native packaging is a recommendation and approval gate only.

**Tech stack:** Existing static frontend, Worker/D1, Node test runner, disposable SQLite preview, Playwright/Edge browser tests.

**Spec:** User's 2026-11-28 Production-Grade Product Transformation request; prior `docs/superpowers/specs/2026-11-20-prepdesk-3-design.md` and approved Grove layouts.

## Preservation and boundaries

- [x] Freeze source in `.sites-release/readiness-baseline/source.zip`, SHA256 `701c1bd2cd0c5481744980697d6d4505f18d84a5b95815148303653d652070ca` and extract for equivalent comparisons. Retain the previous release ZIP unchanged.
- [x] Verify restored build and rollback tests. Do not mutate real account records.
- No new domain feature sets, auth-provider migration, deployment or Android package generation.

## A — Mobile and first-use journeys

- [x] Capture current Today/Goals/Spaces phone states before modifying their composition.
- [x] Refine `web/growth.js`, `growth.css`, `shell.js`: purposeful empty goals, denser organization controls, expandable workspace navigation, coherent mobile More behavior.
- [x] Add skippable `web/onboarding.js/css`, load after shell; persist explicit workspace choices through existing canonical writes. No demonstration records.
- [x] Test fresh/existing users, skipped/reloaded onboarding, keyboard forms, small phone layouts, enabled/hidden areas and account separation.

## B — Focus

- [x] Add regression failures for stopwatch anchors, restoration, pause/resume, deduplicated partial logging and explicit completion.
- [x] Extend `web/app.js` timer schema additively; absence of mode means legacy countdown. Snapshot optional goal linkage; retain historical goal labels after deletion.
- [x] Refine only Focus renderer in `experience.js` and `growth-focus.css`: task/goal setup, countdown/stopwatch, crisp immersive controls, leave/reopen, optional fullscreen, focus handling and reduced effects.
- [x] Update Today/Planner status labels for stopwatch; keep existing quick countdown flows.
- [x] Verify legacy Focus and new browser regressions after coordinated build.

## C — Targeted readiness

- [x] Review existing trust boundary, input validation, CSRF, private caching, recovery, deletion and guest migration; add focused regressions for uncovered cases.
- [x] Fix category-option HTML escaping at its rendering boundary; preserve plain-text user categories.
- [x] Validate optional focus goal snapshots without requiring a live goal.
- [x] Measure real local payload/timing baseline; report hosted/session/abuse controls as unverified where platform controlled. Do not add fake local rate limiting.

## D — Android decision (documentation only)

- [x] Verify current official Android/Play and Capacitor documentation. Compare TWA, Capacitor and native against current identity and origin constraints.
- [x] Record conditional recommendation, signing/AAB/target SDK/device test/privacy/deletion/store release gates. Seek platform approval before implementation.

## Integration and handoff

- [x] Review changed code independently, run build and affected plus established regression suites once integrated; investigate failures before fixes.
- [x] Capture equivalent before/after fixture states on desktop and phone, light/dark; inspect screenshots and accessibility behavior.
- [x] Publish only a local preview and local comparison/report. Update README, record actual results, unresolved risks and next milestone. Production remains unchanged.

Local result: build passed; final serial suite 120/120, compatible fallback Focus 12/12, 40 matching viewport captures with no page errors/overflow. Hosted operations, physical Android, identity-provider compatibility and packaging remain external/approval gates, not completed release claims.
