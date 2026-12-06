# Prep Desk 3.0 foundation — local candidate

Production is unchanged. The original Grove release ZIP is preserved, including a hash-verified copy under `.sites-release/growth-baseline/Grove-release.zip` (SHA-256 `8031a3713323ae955b0cf3759efb4204013854c2dfc72911e49b9776333866fe`).

## Implemented scope

The additive `prep-desk-growth-v3` dataset supplies explicitly typed goals, workspace preferences and categories. Existing tasks, logs, practice notes, reviews, exams, syllabus and meals remain canonical in their original collections. Shared references identify a collection and record; workspaces do not create parallel tasks. Reading Goals does not save or silently migrate a workspace. First explicit goal/preferences save creates the deterministic foundation, together with the user's edit. A fresh user's first task or unlinked session uses General rather than a CS category and atomically saves its required foundation. Existing category names are derived from real records, not a mandatory four-option menu.

Goals can be independent of a workspace and use manually recorded progress, a measurable target/unit, or linked existing tasks. Explicit completion marks linked steps complete in the same atomic workspace snapshot. Removed open references remain unavailable; deletion never implies completion. Workspaces can be enabled together, hidden, renamed, reordered and created. Hidden domains remain accessible through More. Categories can be added, and unused categories renamed; renaming a category used in task/history records is refused to preserve their existing meaning.

The sidebar now groups universal tools and enabled areas. Existing Student/Nutrition/Career views remain functional. The dark theme uses neutral surfaces with restrained accents. Focus retains its existing persistent countdown engine and partial logging, with a dimmed inert background, actual remaining-time circle and Escape return. Reduced motion removes blur. Expanded timer modes, audio and richer goal-linked Focus history remain the separately planned Focus phase.

## Compatibility and migration decision

This first phase deliberately adds organization around existing source records instead of replacing all collections at once. This is the compatibility foundation for the approved canonical transition. No database migration is required. The Worker validates typed fields, bounds, references and categories; schema-capable clients send `clientSchema:3`. Older writes cannot overwrite or strip an existing foundation, including a migration racing the capability check. An explicit same-account deletion with the correct revision/generation retains existing semantics.

Guest persistence and merges include the third dataset. Account drafts, quota failures, lost acknowledgements, whole-workspace conflicts, guest coordination and deletion generations retain their original protection. Concurrent edits/deletions to a goal preserve the conflicting alternatives. Independently added goals merge. Existing revision/mutation metadata is retained; the existing system stores current revision and recovery snapshots, not an invented permanent audit log.

See [recovery and compatibility details](recovery.md), [synthetic before/after migration sample](migrated-sample.json), and regression transcripts in this folder. The sample contains illustrative records only; legacy values remain unchanged and the new foundation is additive.

## Rollback rehearsal

`tests/growth-rollback.mjs` loads the frozen v8 Worker against a foundation-bearing disposable workspace. It confirms reads preserve all values and incompatible writes are rejected, then performs a compatible schema-3 edit and verifies the entire foundation is unchanged. The unchanged database must be retained during UI rollback. Use a schema-3-compatible Worker/sync layer; an original Grove/v8 build is a read-only historical fallback after foundation adoption, not a writable 3.0 editor. Export before changing release versions. Never restore an old database over later writes/deletion markers to undo a UI change.

The existing source backup/checksum, file-backed database snapshot drills, CAS, lost-response and deletion tests remain part of verification. No real account data was imported, migrated, deleted or exported during local checks.

## Boundaries

Full Student, Work, Activities and Nutrition feature sets are not added. Milestone editing, custom goal icons/colors, deeper category organization, a fully normalized replacement of legacy collections and the expanded Pomodoro/stopwatch engine remain follow-up work. Existing useful features remain available. Device sleep, Safari, physical installation and hosted sign-in must still be checked on their real platforms before release approval.

Run the local launcher from the project root for the candidate. Test results and actual captured comparisons accompany this report; production deployment still requires approval.

## Verification record

The integrated suite passed **88/88**, including every existing Grove regression and the new model, Worker, sync and UI tests. After the last goal-form/Focus refinements, a fresh build and **15/15 focused checks** passed, including the compatible rollback drill. See `verification.txt` and `final-checks.txt`. The initial backdrop duplication was reproduced by the timer tests and corrected; the active view now has one clock and one set of controls, with a separate inert backdrop.

Independent review caught an atomic-save guard bypass during integration. The corrected multi-dataset `workspaceWrite` retains the original deletion, guest-epoch and settings-dirtiness safeguards; a dedicated regression covers them. Used-category renames are refused rather than making historical custom types unsyncable.

[Open the candidate](http://127.0.0.1:8092/?guest=1) · [Before/after comparisons](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/growth-foundation/compare.html) · [Synthetic migration sample](migrated-sample.json)

The preview server uses disposable in-memory account storage and separate local-origin guest records. Hosted records are untouched. Real hosted sign-in, cross-device accounts and physical phone checks remain acceptance steps before any deployment.

The latest universal-category integration pass also passed **11/11** (browser/privacy, persistent focus and goal workflows), recorded in `universal-categories-checks.txt`. The gallery contains **24 actual before/after captures**, with theme assertions, zero runtime errors/page overflow and exact legacy-record preservation checked in the capture harness. See `capture-evidence.json` and `compare.html`.

An additional fresh-user regression passed for both guest and signed-in accounts: first task creation selects General and atomically persists its required foundation across reload (`fresh-categories.txt`). All refinements were built locally. The existing source ZIP was not replaced with an unapproved candidate.
