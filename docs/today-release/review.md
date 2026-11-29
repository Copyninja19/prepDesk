# Today release candidate

The candidate is local. Public v8 is the rollback target. Both versions use the same Sites project identity, authenticated workspace API, two database migrations, and record format.

[Visual comparison](compare.html) · [Image index](contact.png) · [Rollback procedure](../rollback.md) · [Original audit](../audit-2026-11-19/review.md)

## Experience and design decisions

1. Today gives the first position to the next queued task. Starting it replaces that surface with its running timer. The same URL used by old Dashboard bookmarks still works.
2. An upcoming exam links directly to its subject. Queue order, weekly practice, goal, streak and dated activity use existing records. Type and topic totals are available under Practice details. A student with an empty workspace sees a first-task action and a standalone timer.
3. The dark theme uses a charcoal focus surface. On both themes the mobile navigation prioritizes Today, Tasks, Exams and Activity. Diet, Profile and Settings remain available through More. Keyboard route changes focus the destination heading. A running or paused session remains reachable from other pages.
4. The approved FigJam flow informed the session model. Two private MagicPath wireframes explored a timer-first spread and a task-first agenda. The task-first composition earns its space before, during and after practice. The implementation uses existing local typefaces and browser APIs. No frontend dependency was added. [FigJam flow](https://www.figma.com/board/doOpCJ4iQjDETXgjiEIC7Y)

## Data handling

| Case | Candidate behavior |
|---|---|
| New account imports browser records | The account receives one revision containing both datasets. The open models update before the next edit. Disjoint guest and older browser records combine. If versions disagree, both copies can be downloaded and the user chooses a source. |
| A newer server revision refuses deletion | The newer records populate the current view. While the deletion response is pending, editing is disabled across routes. Drafts changed in another tab after confirmation survive for recovery. |
| Concurrent guest changes | Browser writes are serialized. Distinct additions survive. Conflicting records, edit/delete pairs and incompatible reorders retain the original, local and saved copies for review. The browser uses Web Locks when available and an IndexedDB transaction fallback otherwise. [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) |
| Lost acknowledgement or deleted workspace | Revision, mutation and deletion-generation checks remain in force. An obsolete draft can be downloaded without becoming the base for fresh edits. A stale offline tab cannot remove a newer timer. |
| Timing and logging | Running and paused timers survive reload in the matching account or guest generation. A partial session logs whole minutes, shows elapsed time, and keeps the task. Completing a task is explicit. Session IDs and deterministic completion IDs prevent duplicate logs from concurrent submissions. |
| Browser storage fills | A pending edit remains available for download. The submitted form yields focus to recovery so the export control can actually be reached. The workspace status distinguishes saved, pending and attention states. |

## Verification

- The build and 31 automated tests passed. The suites cover the authenticated Worker, migration and database rollback, browser rollback to v8, existing application flows, and the new sync, timer and Today regressions.
- The layout suite checked the expected heading and document width on all seven main routes at 320, 375, 768, 1024 and 1440 pixels in light and dark. All 70 checks passed. The first-task action stayed above mobile navigation, and startup connection failure offered usable recovery without an inert logging button.
- Sixteen matched images compare v8 and the candidate in four states at 1440 × 900 in light mode and 375 × 812 in dark mode. The images use the same clock, records and theme. Timer actions, partial logging, navigation and forms were exercised in Edge.
- A separate reviewer reproduced duplicate completion, loss of unsaved Settings text after a timer update, cleanup of a newer timer by a stale tab, editing during delayed deletion, and mixed-source import loss. Each case has a regression test. The reviewer also ran the four rollback tests independently.
- The restore drill compared all 33 archived workspace files byte for byte, rebuilt v8, and exercised candidate data and browser drafts in the old version. The local database helper verifies checksums and SQLite integrity and refuses to overwrite a destination.
- To regenerate screenshots, extract the frozen workspace ZIP to `.sites-release/baseline-v8/restore-local`, run `node scripts/build.mjs` there and in the candidate root, then run `node docs/today-release/compare.mjs` from the candidate with the browser-test environment in the README.

## Release boundaries and next work

The local preview uses disposable account records. Production sign-in, real two-account isolation, physical Android/iOS installation, screen-reader interaction and provider-managed database restoration still require hosted or device verification. The Codex embedded browser timed out connecting to the persistent Windows loopback preview. The local Edge suites and launcher-entry HTTP check exercised the app successfully. Start the Windows launcher from the project folder to try it in a regular browser.

Timers follow the current browser and account. Saved activities sync across devices. For a rollback to v8, finish any active timer and download guest conflicts first. The old client does not understand the candidate’s guest drafts. The rollback guide covers deployment rollback separately from database restoration.

The next product slices are **Practice Library** for searchable attempts and a review queue, and **Interview Calendar** for rounds, deadlines and linked preparation. Both can use Today for a due review or nearest round once their dedicated workflows exist. Google identity changes, Play Store distribution and a redesign of the remaining workspaces require separate implementation and release checks.
