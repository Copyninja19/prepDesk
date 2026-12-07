# Grove local release · 20 November 2026

The approved Grove direction is implemented in the actual Prep Desk application. Production was not deployed or changed. This candidate preserves the existing Sites project, authentication boundaries, D1 schema, account drafts, guest separation, revision/generation checks and timer engine.

[Before/after gallery](https://github.com/Copyninja19/prepDesk/blob/d81e5fd83137a20d9e96f24d9d816a53cab1e8dc/docs/grove-release/compare.html) · [Design system](design-system.md) · [Windows setup](../../README.md) · [Rollback](../rollback.md)

## Delivered experience

| Surface | Result and verified interactions |
| --- | --- |
| Shell and welcome | Forest sidebar with saved collapse preference; mobile Today/Planner/Practice/Exams/More navigation; search, theme, manual logging and persistent focus context. Real sign-in/guest entry points retained. |
| Today | Navigable week, selected day, flat task plan, real dated timeline, upcoming exams/interviews and revision counts, logged activity and integrated focus inspector. Phone focus context precedes the plan. |
| Planner | All-task list and week board, optional planned date/time/priority, scheduling through labelled forms or drag-and-drop, reschedule/edit/reorder/remove and actual completion. Legacy unscheduled tasks stay in the backlog and are available on Today. |
| Focus | Dedicated immersive view, running/paused/elapsed states, custom/preset durations, persistent controls, partial-session logging and explicit task completion. Unbound timers never claim a queued task. |
| Practice Library | Topic/search index, editorial document reader, phone list/reading states, prior activity reader, recall/reveal, ratings, next-review dates and review history. Keyboard selection moves focus to the selected reading title. |
| Exams | Subject rail, live syllabus counts and checkboxes, next unchecked topic, date/time/venue table, subject/exam/syllabus CRUD and first-exam subject setup. |
| Interviews | Company filter, dated round list, selected preparation inspector, notes, outcomes, CRUD and preparation task creation. Long valid company/round names produce bounded task suggestions. |
| Insights / Activity | Seven-day actual minutes and sessions, accessible daily totals table, area breakdown, current active-day streak, today/seven-day topic counts, latest-review weak topics, checklist coverage and searchable/paginated full activity. No readiness score or fictional statistics. |
| Diet | Day navigation, actual per-serving totals and meal rows, history, food search/recent selections, Indian food catalog/protein shake and custom foods. Editing quantity preserves the historical nutrition snapshot. |
| Profile / Settings | Account/display name, privacy explanation, export, destructive confirmation, clear guest/delete workspace controls, install instructions, theme, density, focus default, stack and weekly goal. |

## Engineering and review findings resolved

The root implementation and workspace specialists were integrated, then reviewed independently using synthetic records in Edge. Reproductions drove the fixes below.

- A taskless quick timer inherited the first queue title in Today. Active sessions now display only their real bound task, or Focus session.
- Global search navigated to a workspace but lost the chosen record. Results carry record identity and open the exact note, previous activity, interview or food date; tasks receive direct focus.
- Route changes could override search-result focus, and a search input consumed the first Escape. Navigation now applies one coordinated focus target after rendering and Escape closes search immediately. Historical numeric food aliases are retained as exact dropdown values.
- Desktop note selection lost keyboard focus after rendering. The selected reader title now receives focus on desktop and phone.
- Manual logging was hidden on the narrowest phones. It stays available at 320px; the brand label yields space.
- Editing a historical food quantity substituted current catalog nutrition. Existing title, serving and per-serving macros now remain intact unless the user selects a different food or edits a custom entry.
- Retrying a review after a quota failure appended another review and advanced scheduling twice. Each review dialog now uses one stable event and scheduling baseline. A newer review received while the dialog is open is preserved and prompts the user to review the latest version.
- A valid long interview could generate an invalid task and make subsequent account saves fail. Suggestions respect task limits and save-time checks catch programmatically seeded overlong text. Context7/MDN confirmed why native maxlength alone misses programmatic values.
- Earlier same-day exams displaced later interviews from Coming up. Known past times are filtered and actual date/time orders the remaining events.
- The previous streak and topic session counts were missing in the new composition. Both remain available in Insights with real records and explicit time windows.
- Extras forms retain input and downloadable drafts when saving is undurable or requires conflict recovery. Retried creates reuse one record identity; deleted records cannot be silently recreated from an open form.

## Verification

The final build succeeded and the complete integrated suite passed **66/66**, with zero failures or skips, on Node.js 24.18.0 and installed Microsoft Edge. Results are recorded in `verification.txt`; the focused integration suite also passed 14/14 in `interaction-verification.txt`. All prior focus, sync, Worker, privacy, nested validation, guest/account, CRUD and rollback checks remain in the final command documented in the README.

One integrated run overlapped screenshot/gallery browser workloads and hit a five-second click timeout in the interview edit/save test (65/66 passed). The unchanged workspace suite then passed 3/3 in isolation. The earlier output is retained in `verification-load-timeout.txt`; the final full pass was run without concurrent capture work. Execution load is a plausible cause, not a confirmed product diagnosis.

The comparison harness captured **80 matched views**: ten routes × desktop/phone × light/dark × before/after. It reported **zero page overflows and zero runtime errors**. The captured date is fixed, and both versions receive the same synthetic logs, notes, meals, tasks, rounds and live timer. The previous Focus route is intentionally shown as its former Today fallback. Browser tests additionally cover 320/375/768/1440px, both themes and guest/signed-in paths. The main screenshots and contact sheets were inspected, including individual Today, reading and settings screens.

A further **34 actual flow captures** cover welcome, empty workspaces, task forms, weekly planning, recall/reveal, search, mobile More and failed-save recovery across both themes. The final phone forms use contextual bottom sheets. The capture run reported no page overflow or runtime errors. Selected individual dialog/menu/error captures were inspected. All images are under `images/flow-*`. The comparison gallery embeds its images and works without a server or external asset requests; its PNG download controls were also checked.

Figma's sixteen approved native studies and the pinned MagicPath Grove render were used as visual references. Product Design guided screenshot-based usability review. Superpowers supplied implementation, reproduction and verification discipline. Context7 supplied current native form, scheduling and interaction documentation. This phase did not spend budget repeating design exploration or a backend rewrite.

The pre-Grove source checksum was verified, its separate restored tree built, and its **five Worker checks passed**. Existing v8/database rollback drills also passed. No schema migration is required; planning fields are optional and old records remain accepted.

## Preview, source and deployment

Double-click `Preview Prep Desk.cmd` in the working or freshly extracted folder. Node.js 24+ is required. Open the URL printed by the launcher; it uses a free port if 8080 is busy. The local server uses disposable in-memory account data. Guest records persist in that browser at that local origin. It supports explicit Alice/Bob test accounts only for local verification. Actual Sites sign-in remains a hosted-only check.

`PrepDesk-release.zip` is the source handoff. It contains source, migrations, tests, documentation and source-only rollback archives, with an internal SHA-256 manifest. It excludes credentials, user records, Git, dependencies, extracted rollback trees and generated builds. Keep using the existing checkout for ongoing work; extract the ZIP to a fresh folder to transfer or rehearse it.

To regenerate comparisons, first expand the pre-Grove source ZIP into `.sites-release/grove-baseline/restored` and build from inside that restored directory. Build the candidate from the project root, configure Playwright as in the README, then run `node docs/grove-release/capture.mjs`, `node docs/grove-release/flows.mjs`, `node docs/grove-release/make-gallery.mjs` and `node docs/grove-release/check-gallery.mjs` from the candidate root. The screenshot harness intentionally uses synthetic data; it does not load a user's browser profile or account records.

The current production project remains `appgprj_6afbd470f37c81919ef6139f45bd63c3`. The previous release record identifies public v8. This local redesign was not published. After final approval, use the existing Sites source/release workflow in the README, preserve its project/DB/audience, run hosted acceptance, and retain the prior version for code rollback.

## Remaining limits

- No new hosted deployment or real hosted account verification was performed in this design phase. The local two-account fixture validates application ownership and recovery, not the external sign-in provider.
- Physical Android/iPhone install prompts, standalone launch, mobile keyboards, Safari and device assistive technologies still need device checks. The manifest/icon assets and emulated layouts were verified locally.
- This is keyboard, native-semantics and responsive verification, not a claim of complete WCAG certification or a broad performance benchmark.
- There is no offline application shell/service worker. Durable drafts and timers survive transient failures and reloads when the application can load; full offline first-open is not claimed.
- Direct Google sign-in still depends on a Sites-supported identity provider or a separately approved identity/hosting change. Existing ChatGPT sign-in and guest mode were retained.
- Old editors omit Grove planning fields when rebuilding a task. Export before code rollback and avoid editing scheduled tasks in the fallback UI; see the explicit rollback caveat.

No known reproduced release-blocking local defect remains after the recorded final checks. Approval and hosted/device acceptance remain the next release gate.
