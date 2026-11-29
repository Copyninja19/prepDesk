# Phase 3 local release

[Before/after gallery](compare.html) · [Nine-screen overview](overview.png) · [Rollback guide](../rollback.md)

## Functionality

- Practice reviews offer hidden explanations and explicit Again, Hard and Good recall responses. Saving a response automatically sets the next local-calendar review date. Good advances through 1, 3, 7, 14, 30 and 60 days. Again resets to tomorrow. Hard steps back one interval. Manual review-date editing remains available. Review history is retained with the note.
- Activity now shows actual minutes, sessions, active days and sessions by preparation area for the last seven days. Topics are flagged when their latest note response is Hard or Again. A later Good response clears that note’s flag. Syllabus coverage uses checked/total units. These are preparation evidence, with no estimated hiring probability or readiness score.
- Today highlights due reviews and exams/interviews within three days. Queue order remains the user’s decision. More distant interviews and exams remain visible in the side column. Reminders are shown when opening the app.
- Search opens with the visible Search button or Ctrl/Command K. It searches tasks, activity, notes, interviews, subjects, syllabus text and food logs. Tab reaches results, Enter opens the first result, and Escape dismisses the dialog. Search results link to their workspace and do not alter source records.
- Activity and Library initially render at most 50 matching entries. Library search retrieves older records and global search displays up to 30 matches. Existing data stays stored and exported.

## Screen review decisions

| Screen | Phase 3 refinement |
| --- | --- |
| Today | Time-sensitive actions follow the main task. Duplicate exam and review links were removed. Mobile ordering preserves the task’s first position. |
| Tasks | Queue rows use the full content width, with a small queue label and reduced panel framing. |
| Activity | A dedicated evidence section precedes dated entries. Initial history rendering is bounded. |
| Library | Recall action, response history and automatic scheduling accompany explanations. Long explanations scroll within the entry. |
| Interviews | Preparation notes are visually anchored to each dated round. Near-term rounds appear on Today. |
| Exams | Subject checklist progress is also summarized in preparation evidence and near-term dates appear on Today. |
| Diet | Global search can retrieve food-log names and dates. Existing serving snapshots and date controls remain the source of nutrition totals. |
| Profile | Desktop privacy guidance and account/install actions use a two-column layout. Phone reading order follows the source. |
| Settings | Forms use a constrained reading width. Existing goals and appearance settings continue to drive the app. |

The prior design direction supplied the visual foundation. Product Design’s screenshot review was applied to matched captures. Context7 supplied current dialog and keyboard guidance. No new Figma or MagicPath canvas was needed for these refinements.

## Verification and boundaries

Thirty-eight distinct tests passed across the affected-suite runs and targeted reruns. This includes four new tests for review scheduling, evidence calculations, metadata validation, and guest/account review/search persistence. All nine screens were checked at 320, 375, 768 and 1440 pixels in both themes and storage modes. Existing sync, quota, deletion, focus and rollback checks passed. An initial duplicate-link failure on Today was corrected and the Today suite passed again.

The gallery compares all nine screens at desktop light and phone dark widths with identical synthetic records and a fixed clock. The local launcher is Preview Prep Desk.cmd in the project root. Capture generation is in capture.mjs.

The preceding candidate is frozen in .sites-release/phase3-baseline/Workspaces.zip. No database migration is needed. Recall metadata is optional, validated server-side and follows the existing draft/conflict/export paths. Earlier frontends retain the fields in cloned records but hide their UI. Export before rollback, preserve the candidate for access to its review history, and follow the existing code rollback procedure.

Production publication remains pending approval. Device installation, hosted two-account verification and screen-reader testing remain release acceptance checks. Reminders currently require opening the app. Push notifications, external calendars and predictive placement scoring were deferred because this phase has no delivery infrastructure or validated prediction model. The interval schedule is a transparent heuristic and can be adjusted through the note’s review date.
