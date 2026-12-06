# Focus-first Stage B · local release candidate

Scope: the approved Focus-first direction, its eight requested prototype refinements, then local implementation. No production deployment, identity-provider change, new framework, database migration or real user-record rewrite.

## Review the result

- Prototype before/after: [archived comparison](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/focus-first/comparison.html) (16 matched pairs).
- Refined prototype: [archived prototype gallery](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/focus-first/gallery.html) (28 desktop/phone, light/dark captures), `../refinement-checks.json` (10 interaction/layout checks).
- Working application: [archived application gallery](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/focus-first/implementation/gallery.html) (28 captures at 1440×1000 and 390×844); `evidence.json` lists runtime, overflow and discoverability checks.
- Run `node scripts/build.mjs`, then `node docs/focus-first/implementation/preview.mjs`; open http://127.0.0.1:8095/?guest=1. This is a disposable local preview. The earlier origin on 8093 and its browser records are separate. No demonstration data is seeded into normal use.

## What changed

Today uses the available desktop width for a focused start action, real daily progress, substantial task rows and two relevant goals. On phones, the next task is visible without dismissing optional setup. Inactive tasks complete in one action; an active Focus task opens explicit session logging. Basic task entry requires only a title, with goal, deadline, priority, area and scheduling fields available through Details.

Navigation is Today / Focus / Goals / Explore. Planner, Library and Insights remain universal; contextual destinations follow enabled workspaces. Workspace management, settings, profile and historical records remain accessible.

Light mode uses Coconut Cloud, Thunder Navy and Tomato Red; dark mode uses Matte Black, Stormy Grey and restrained Sunflare Yellow. Secondary text is stronger, controls have visible focus states, and primary task controls have 44px targets. Task titles stay neutral rather than inheriting primary-button fills.

Focus has a minimal progress arc, explicit task/goal context and running, paused and time-up states. Solid immersive and dimmed/blurred presentations share an accessible modal region, inert background, keyboard trapping and clear exit controls. Reduced-motion/transparency and unsupported-filter fallbacks remove the effect. Native fullscreen is progressive and reports an unavailable request; exiting the view preserves the timer.

Rendered verification: zero page errors or horizontal overflow in the 28 matched captures; next task visible and completion hit area at least 44px at 360/375/390/412px in both themes. Edge accepted native fullscreen in all four desktop/phone-emulated theme runs. Overlay Shift+Tab wrap and inert background were checked in each. Phone emulation does not verify physical mobile fullscreen or on-screen keyboards.

Goals have a dedicated detail route, ordered milestones and canonical task/subtask references. Only leaf tasks count once; milestones add no weight. Completion snapshots remain completed history. A removed task becomes unavailable, rather than silently becoming complete or being resurrected. Explicit unlinking recalculates the denominator. Progress changes have accessible status feedback.

## Persistence and compatibility

Existing JSON collections remain canonical. Optional additions are `growth.focusSettings`, `goals[].milestones`, `taskRefs[].milestoneId/parentId`, queue `deadline` and log `focus` evidence. Strict validation bounds relationships and prevents cycles/deep nesting. Existing valid records remain readable and writable.

Client capability 4 protects these additions. Older readers can read and explicitly delete with the normal generation/revision protections; older writers receive 426 once extension records exist. The server checks this again in the atomic SQL write predicate, including the race where an old client read just before adoption. Authentication and ownership still derive from Sites' trusted identity.

Focus persists stable session IDs, captured time zones and active intervals in account/generation-scoped browser storage. Pauses add no evidence. Committed daily totals union overlapping saved intervals; a live session is visibly provisional and excluded once its stable ID is logged. Midnight allocation uses the captured zone. Edited activity minutes remain separate from tracked evidence. Legacy time without recorded intervals stays in the session/history and is labelled unallocated; timestamps are never invented.

New recovery checks preserve same-ID timer transitions from another tab, refuse untracked resume after the 256-interval capacity, reject stale task/goal/settings editors, and handle a task becoming active during asynchronous completion. Quick-add preserves corrected titles after storage failure and text entered while a prior save is pending. Removed staged records require an explicit new-draft action and a fresh ID.

## Backup and rollback

Frozen pre-implementation source: `.sites-release/focus-first-baseline/source.zip`, SHA-256 `afad3be5359e0fb29b74cfc08f0f17c7056d80a48f64cf5d4da8c26074a665fb`. Earlier release ZIPs are preserved. Archives contain source, not private browser or account records; user data backup remains Profile → Export my data.

For a conservative UI fallback, run `pwsh -File scripts/prepare-focus-first-fallback.ps1 -DestinationName my-focus-fallback`, then `node docs/focus-first/implementation/verify-fallback.mjs E:/PrepDesk/.sites-release/my-focus-fallback`. The helper refuses overwrites and verifies the baseline checksum before restoring the earlier shell/daily composition into a separate folder. It retains the current extension-aware server, validation, timer ledger, goal detail and capability gates. **Do not use the raw old source as a writable rollback after new fields have been saved.** No database restore or deletion is required for this additive change.

The prepared `.sites-release/focus-first-fallback-verified` passed both API compatibility checks and an Edge edit through the conservative UI, retaining milestones, focus settings and saved interval evidence. Add `--browser` to the verification command to repeat that UI check with Playwright available. The frozen v8 browser test deliberately selects a legacy Area and verifies pending-draft/deletion recovery only inside that older release's supported data boundary.

## Practical limits

Live timers and voluntary break countdowns are local to a browser; breaks are not durable alarms. Saved records and settings use existing account sync, but there is no promise of cross-device live timer synchronization or background notifications. Fullscreen and install/standalone behavior still require physical Android/iOS checks. Hosted provider sign-in and actual multi-account acceptance were not repeated for this local-only candidate. Existing deployment and two-account instructions remain in the root README.

## Final verification · 29 November 2026

Build passed. The final complete serial regression run passed **158/158 checks**, with zero failures, skips or cancellations (449.9 seconds). This includes authentication/ownership, account and guest recovery, lost acknowledgements, deletion conflicts, old records, rollback, Goals, Focus, navigation, forms and preserved workspace flows. See `verification.txt` for the complete run.

The final actual-app capture run produced 28 matched screenshots, zero page errors/overflow and 16 additional viewport, touch, fullscreen and keyboard checks. The refined prototype has its separate 28 captures and ten checks. An independent source review found three recovery defects; each was fixed with a regression, and a later review found the pending quick-add text race, also reproduced red and verified green.

Older UI tests were updated for Explore navigation, progressive task details, immediate inactive-task completion and the new welcome copy. Functional tests now wait for asynchronous notices, dialog decisions and completed history transitions. A priority select received an explicit accessible name. A run interrupted by overnight machine suspension is retained outside this report; the final run above was uninterrupted.

One earlier basic-completion attempt was declined by a guard; it did not reproduce in the focused or final full reruns. The test now requires a successful result and records guard/scope/snapshot diagnostics if it recurs. No record loss was observed; do not describe that transient symptom as a separately diagnosed product fix.

Reproduce with the root README's Edge/Playwright setup, `node scripts/build.mjs`, and `node --test --test-concurrency=1 tests/*.mjs`. Capture scripts use disposable fixtures only. The current compiled Worker SHA-256 is `0297683cc885f2cf4c1baf2a80cdba820c656302be5accca18472df3626cc66d`.
