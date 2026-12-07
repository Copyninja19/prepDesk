# Prep Desk 3.0 · local readiness candidate

28 November 2026. Production, the Sites project identity, real accounts and provider configuration remain unchanged. This is a local candidate, not an Android release or public-launch certification.

## Delivered scope

| Screen / journey | Result |
| --- | --- |
| Today / first use | Compact, optional workspace invitation. Expand to select multiple interests; skip immediately or begin with a task. Existing users retain their records and get a dismissible invitation. No demo goals, tasks or activity are created. |
| Goals | Outcome/progress rows replace repetitive cards. Active and completed outcomes have distinct hierarchy. The empty view explains manual, target and linked-task progress with a clear first action. Independent goals and explicit completion semantics remain intact. |
| Workspace preferences | Areas, categories and universal-tool guidance have separate hierarchy. Readable Move up, Enable/Hide and Rename actions replace ambiguous small arrows. Hiding/renaming/reordering retains record identities. |
| Navigation / dialogs | Universal destinations appear once; career preparation is shared instead of duplicated across Student/Work. Grouped mobile More retains all legacy destinations. Back/Escape dismiss open dialogs before leaving their underlying route; search closes its history layer before moving to the exact record. |
| Focus setup | Countdown or stopwatch, custom duration, optional task and goal. On phones, optional links expand on demand so the primary start action remains within reach. No task is required. Today quick timers continue to start countdowns independently of the mode last selected in Focus. |
| Active Focus | Crisp clock over a dimmed, blurred inert workspace. Leave/re-enter immersion without losing the session; optional fullscreen degrades gracefully. Modal keyboard trap, focus return, reduced-motion and unavailable-blur fallback. |
| Planner / activity | Stopwatch status describes elapsed time accurately; goal labels are retained as historical log snapshots, including after goal deletion or activity editing. Task completion remains explicit. |
| Library / interviews / exams / diet / profile / settings | Working record flows retained; shared navigation, form/history handling, category escaping and contrast improvements apply across them. Existing regressions exercise these workflows. No domain feature expansion was attempted. |

## Persistence and security

Countdown deadlines and stopwatch elapsed/running timestamp anchors are saved per account generation or guest epoch. Rendering does not write every second. Reload, navigation and simulated suspension recompute time from anchors; paused time is excluded. Countdown expiry and the visible 24-hour stopwatch bound never auto-log or auto-complete records. Whole-minute partial logs use stable session identities and existing cross-tab serialization. Existing recovery, CAS, lost-response replay and deletion-generation guards remain authoritative.

The targeted review found and fixed category-option HTML injection in the task/activity editor. User-defined category names remain plain text in storage and are escaped at the HTML boundary. Optional historical goal identifiers/titles now receive server validation without requiring the goal to still exist. Details, evidence and open hosted boundaries are in [security.md](security.md).

## Design and accessibility review

The approved Grove/Figma/MagicPath references were reused instead of restarting exploration or manufacturing new prototypes. Product Design's targeted screenshot-first audit covered Goals, workspace preferences, first-use Today and navigation; see [journey notes](../milestone-a/mobile-journeys.md). Initially the in-app browser could not reach the sandbox loopback preview, so disposable Edge browser automation supplied the comparison captures. The final native local server was subsequently opened and visually checked in the in-app browser, and its tab was retained for the user.

Light and dark compositions use warm neutrals and charcoal with restrained sage emphasis. Small text using the light muted token was corrected: contrast is 4.902:1 on paper, 5.262:1 on the panel and 4.602:1 on the alternate surface. Automated checks cover both theme tokens, labelled controls, keyboard Focus behavior, dialog Back/Escape, small screens and modest text enlargement. This does not establish full WCAG compliance. TalkBack, physical Android keyboard/insets, OS font scaling and motor/screen-reader usability remain device checks.

[Equivalent before/after gallery](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/readiness-release/compare.html) compares the frozen 3.0 foundation and this candidate using the same illustrative records, date, theme and viewport. It contains Today, populated Goals, workspace preferences, Focus setup and active Focus at 1440×1000 and 390×844 in light/dark themes. Separate [first-use captures](../milestone-a/screenshots/after-onboarding-welcome-320.png) show the new optional setup. They are not presented as populated-versus-empty improvements. The final [capture evidence](capture-evidence.json) records build and baseline checksums, runtime errors and overflow results.

## Verification record

Final integrated results are recorded in [verification.txt](verification.txt): **120 checks passed, zero failures**, after the final implementation change. The first full run caught an outdated renderer unit fixture missing the newly required growth/mode context; its assertions were retained and the fixture corrected. That initial run is retained in [verification-initial.txt](verification-initial.txt), rather than hiding the failure. Parallel runs also exposed short document-load waits under Windows resource contention. The affected persistence/account fixtures now allow 15 seconds, preserving all record/conflict assertions, and the authoritative final run is serial. The [parallel log](verification-parallel-startup.txt), [isolated checks](verification-startup-targeted.txt) and [20-cycle startup drill](startup-stress.json) are retained. The isolated three scenarios and all 20 disposable two-tab startups passed.

Regression areas include legacy data validation, account isolation, CSRF, oversized/malformed requests, guest imports, concurrent edits/deletes, lost acknowledgements, deletion resurrection prevention, quota failure/recovery, goals/categories, navigation, search/reading focus, planning, exams/syllabus, historical food snapshots and Focus. Browser accounts Alice/Bob are disposable local fixtures; they do not verify hosted Sites accounts or two physical devices.

## Performance

The [baseline](performance-baseline.json) and [candidate measurement](performance-candidate.json) are reproducible via `node docs/readiness-release/measure-performance.mjs ./performance-candidate.json`. They measure declared uncompressed resources and loopback HTTP, not a mobile browser waterfall, Android battery use or hosted latency. Source fonts are retained, but startup now requests equivalent WOFF2: 97,200 bytes versus 239,068 bytes, with Unicode mappings, glyph order and variable axes checked during generation. Fonts remain self-hosted with their existing licenses. No tracking, remote asset service, runtime dependency, service worker or relaxed private caching was added.

The optional regeneration utility is `scripts/compress-fonts.py` with FontTools/Brotli in a developer-only environment. Normal builds and preview need only Node and the included generated fonts. Final declared startup resources are **368,547 bytes versus 474,358 bytes**, a **22.31% reduction**. This is a payload reduction, not a measured loading-time claim. The embedded Worker is 1,716,026 bytes; retaining original TTF URLs for compatibility makes that artifact larger. Version-safe static caching and physical-device responsiveness/battery baselines remain future optimization work; API and scoped HTML remain private/no-store.

## Backup and compatible rollback

The immutable pre-change source archive is `.sites-release/readiness-baseline/source.zip`, SHA256 `701c1bd2cd0c5481744980697d6d4505f18d84a5b95815148303653d652070ca`. Its extracted build passed the five original Worker checks. `PrepDesk-release.zip` remains the unchanged Grove checkpoint (SHA256 `8031a3713323ae955b0cf3759efb4204013854c2dfc72911e49b9776333866fe`). These contain source rather than user database records.

**Do not blindly deploy the old Focus implementation after stopwatch use.** A regression proves the frozen reader misinterprets a stopwatch as a paused countdown. The compatible fallback restores the previous navigation/Goals/preferences composition while retaining current Focus parsing, controls and goal-log validation. Prepare it from this checkout with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-readiness-fallback.ps1 -DestinationName readiness-fallback-new
$env:PREP_DESK_FOCUS_FALLBACK = 'E:/PrepDesk/.sites-release/readiness-fallback-new'
node --test tests/focus-rollback.mjs
Remove-Item Env:PREP_DESK_FOCUS_FALLBACK
```

The helper verifies the frozen archive checksum, refuses existing/out-of-tree destinations and builds the fallback. It copies source-only regression archives, not a live database. Existing prepared folders are `.sites-release/readiness-fallback` and `.sites-release/readiness-fallback-verified`. The final compatible fallback passed **12 browser Focus scenarios**, including the phone setup, plus three source compatibility checks; its Worker passed the five baseline backend tests. [Runtime overlay hashes](fallback-evidence.json) match the final candidate. Before any authorized hosted rollback, export records/drafts where possible, verify provider backups and current schema, deploy a compatible source fallback without restoring an old data snapshot, and test a sacrificial account's later writes/deletions. The rollout preflight must also validate already-open older clients; mode-unaware Focus code must not operate on stopwatch state. Provider backup access/retention remain unverified. Local timer recovery also depends on the original browser storage surviving.

## Preview and handoff

Run `node scripts/build.mjs`, then `node docs/readiness-release/preview.mjs`. The helper prefers port 8093 and prints another free port if occupied. Guest records persist only in that browser origin; the preview's simulated signed-in SQLite data resets on restart. Use separate browser profiles for Alice/Bob via `/__test_signin?actor=alice` or `bob`. These routes are preview-only.

`scripts/package-release.ps1` now creates **PrepDesk-readiness-candidate.zip**, preserving the original release. It includes source, migrations, tests, documentation, generated font assets and explicit source rollback archives, plus a per-file SHA256 manifest. Git, dependencies, compiled builds, credentials and user databases are excluded. Keep using the existing checkout for development; the ZIP is a portable source handoff.

The final build and all 40 viewport captures match Worker SHA256 `00a79f15b8c20fb040d86b43661f6733d67518a301e7eb190b725fca752e2b0c`. Captures have zero page runtime errors and zero horizontal overflow. The live local preview at `http://127.0.0.1:8093/?guest=1` serves the candidate; native HTTP checks returned 200 for guest/WOFF2 and 401 for anonymous account API access. Hosted checks remain pending.

## Remaining launch gates and next milestone

1. Hosted Sites session/trusted-header enforcement, separate-account and second-device acceptance, provider backup/retention and production edge abuse/storage-cost controls need a Sites-enabled operational check. Local source review cannot certify them. Run the hosted acceptance script in README with sacrificial accounts after an approved private/staging deployment.
2. Direct Google sign-in remains dependent on a provider that supplies the existing trusted Sites identity, or an approved hosting/identity migration. Adding a standalone OAuth button would not solve that boundary. Existing authentication is preserved.
3. Account/data-deletion policy must be resolved for Play: current Delete workspace deletes app records, not the external ChatGPT identity; retained generation markers and provider backups require disclosure. A public deletion-request resource and truthful Data safety inventory remain necessary.
4. Physical Android lifecycle, force-stop/relaunch, install, Back/keyboard/cutouts, TalkBack and large text are pending. No background alarm, native notification delivery, cold offline start or app-store compliance is promised.
5. Next prioritized milestone: approve a **TWA feasibility spike** against the current Sites origin. Verify Digital Asset Links hosting and actual Android sign-in before committing to the platform. If either fails, return with evidence for a Capacitor/authenticated-API decision. The [Android roadmap](android.md) covers the alternatives, API 36 requirement, signing, AAB, permissions, testing, privacy, store assets and rollback. No package generation, identity migration, deployment or Play submission has been performed.
