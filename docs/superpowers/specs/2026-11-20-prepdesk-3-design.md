# Prep Desk 3.0 — proposed personal growth architecture

Status: **proposal for approval, not an implemented release**. Product brief: the supplied “Personal Growth Workspace” request. Preserve the verified Grove release (`PrepDesk-release.zip`, SHA-256 `8031a3713323ae955b0cf3759efb4204013854c2dfc72911e49b9776333866fe`). Application code, live records and production remain unchanged during this planning phase.

## Product decision

Make Prep Desk a personal workspace with a small universal core and optional, purpose-built areas. A person can use several areas simultaneously. Do not replace the present CS defaults with another mandatory identity or a giant collection of widgets.

**Recommended:** one shared task/goal/event/session model, shown through enabled workspace views. Considered alternatives: independent apps per workspace make duplication and conflicting progress likely; a general database/page builder adds schema, formula and layout machinery before the core experience warrants it. Neither is recommended. This is the recommended architecture, awaiting approval.

Three boundaries matter:

1. A workspace organizes work. A category classifies it. A goal describes an outcome. They must not become three competing task containers.
2. Focus records attention; it cannot prove that an academic topic is mastered, a task completed, or a fitness target met.
3. A personal growth platform must be useful with one workspace and a few tasks. Advanced tools stay inside the workspace that needs them.

## Current code facts and consequences

| Existing implementation | Consequence for 3.0 |
| --- | --- |
| `web/app.js` and `worker/validate.mjs` enforce DSA/Backend/Projects/Interview | Dynamic categories require a coordinated client/server migration, not a renamed select. |
| Two datasets: `prep-desk-v1` and `prep-desk-college-diet-v1` | The new model needs an explicit schema and deterministic conversion. Unknown new top-level entries are rejected by the current Worker. |
| `web/sync.js` uses a fixed `syncKeys` list for guest reads/merges | Adding collections only to the UI would lose guest persistence/merge coverage. |
| One JSON payload per authenticated account, CAS revision, mutation replay and deletion generation; 2 MB request cap | Keep the reliable envelope initially. Bound record sizes and measure realistic history before expanding gym/nutrition logs; do not simply raise limits indefinitely. |
| Timer deadline/paused remainder stored per account generation or guest epoch, with tab coordination | Extend the time engine. Do not replace it with interval counters or couple it to modal mounting. |
| Logs have whole minutes; queue completion removes the task | Imported history cannot invent exact seconds or reconstruct historical completed tasks by matching titles. |
| Grove modules already render Library, Exams, Interviews, Diet, Insights, Profile and Settings | Rehost useful flows instead of rebuilding them as parallel systems. |

The existing full 66-test release evidence remains the baseline. This design phase checks relevant source paths and prototypes; it does not rerun unrelated backend audits.

## Information architecture and navigation

Universal navigation, always available: **Today, Focus, Goals, Planner, Practice Library, Insights**. No workspace switcher that changes a user's identity or hides other roles.

Desktop has two groups: **Your desk** (universal tools) and **Workspaces** (enabled, ordered areas). The workspace group expands to show relevant views; only the selected group needs to expand by default. A distinct compact Focus action and persistent session dock make focus easy to reach. Search and quick add remain global; account and preferences sit in the footer.

Phone navigation: **Today · Planner · Focus · Library · More**. Focus uses a restrained center action, not an oversized floating button. More opens Goals, Insights and enabled workspaces. Workspace preferences use a sheet with enable/hide, rename, reorder and a clear add action. Hiding does not delete data, stop an active session, clear a goal, or hide that record from global search/export. Workspace records are excluded from default Today suggestions while hidden; users can explicitly find and resume them.

Proposed initial areas:

| Area | Initial useful composition | Later expansion |
| --- | --- | --- |
| Student | Existing subjects, syllabus, exams, revision and materials; linked shared tasks | Class timetable, assignments, academic schedules |
| Work | Shared projects/goals/tasks/notes and meetings when event support is ready | Follow-ups, work schedules and reusable meeting agendas |
| Activities | Typed activity planning and simple recorded sessions | Full gym routine/exercise/set logging, running distance, reading, habits |
| Nutrition | Existing daily meal journal and history | Explicit targets, saved meals, custom-food catalog and optional weight history |
| Custom | Name/icon/color and existing tools: tasks, goals, notes, events | Curated optional tools; no arbitrary schema/formula builder initially |

Workspace names are user-facing labels; their stable IDs and capabilities survive renaming. The same record can be surfaced through a workspace and the global planner without copying it. Start with one primary workspace per record and optional secondary tags; multi-workspace membership can follow actual demand.

Existing data drives suggested areas, not mandatory personas. Subjects/exams suggest Student; meals suggest Nutrition. CS category names survive as editable categories, without automatically creating goals or asserting the user's occupation. Existing interviews remain discoverable through a preserved Career preparation view; placement and professional interview preparation can reference that same capability from Student or Work.

### Entry and daily journeys

New users get one skippable “What would you like to make room for?” selection with multiple areas allowed, followed by an optional template preview. Skip reaches a clean Today with quick focus and task creation. A template is applied only after explicit selection, once, with stable provenance; it never silently manufactures achievements or duplicates an existing setup. Existing users retain their desk and see a dismissible organization invitation.

A typical daily journey is: choose a task in a goal or workspace, schedule that same task in Planner, start Focus from Today, save measured work, then see the same session in goal history and Insights. Completing the task is explicit. Hiding its workspace leaves the history intact and makes the record available through an intentional global search or export.

Ship workspace capabilities only when their end-to-end workflow works. An initial Work area can use shared goals/tasks/notes before meetings arrive. Unbuilt domain tools stay absent from navigation; they do not appear as inert controls or “coming soon” destinations.

## Shared model

Use one canonical versioned dataset, proposed key `prep-desk-growth-v3`, within the existing revision/generation/mutation envelope. Its schema version is explicit. The old datasets become **migration inputs, never parallel writable sources of truth**. Keep plain JavaScript with small domain modules; no framework, ORM or hosting rewrite is justified by this step.

| Entity | Core fields and rules |
| --- | --- |
| Workspace | `id`, `kind`, `name`, `iconKey`, accessible `colorToken`, `enabled`, `order`, enabled capabilities. Kind affects tools, never ownership. |
| Category | `id`, name, optional parent ID, icon/color, archived flag. Support category + subcategory initially; reject cycles. Categories are optional and portable between areas. |
| Goal | ID, name, description, icon/color, optional workspace/category, deadline, status, **one progress rule**, linked notes/milestones. No mandatory goal for a task or a focus session. |
| Task | ID, title, description, optional goal/workspace/category, optional parent task, status, due date, planned date/time/duration, priority, order and completion timestamp. Scheduled time and deadline remain different concepts. Subtasks use task IDs and cannot form cycles. |
| Milestone | Goal ID, name, due date, status, optional task references. It is a checkpoint; its tasks are not counted a second time. |
| Event | ID, title, kind, workspace/goal links, start/end, timezone, optional recurrence definition and source entity reference. Timed appointments store instants plus timezone; all-day deadlines keep a local date. An exam/interview meeting is a typed event or linked source, not a duplicate generic meeting. |
| Note | ID, title, body, optional goal/workspace/category, links. Practice notes retain review schedule and history. Meeting/material notes use the same note identity and an explicit context. |
| Focus session | ID, goal/task IDs plus display snapshots, mode, phase, duration where bounded, exact measured milliseconds for new sessions, transition anchors, status, owner device, optional notes. One session ID yields at most one logged work record. |
| Activity record | Typed observation: duration, distance/unit, repetitions, pages/count or completion. Do not force a walk, book and workout into the same metric. |
| Domain extensions | Existing subjects/units/exams, interviews, meals and review events retain stable identities and semantics. Add routines/exercises/workout sets, nutrition targets and body observations only with their own bounded validation and workflows. |

Ownership remains derived from the authenticated server identity. IDs/references cannot select another account. Validate nested structures, bounds, references and allowed capability types server-side. Use stable icon keys and semantic color choices rather than arbitrary uploaded script/style data.

### Progress without invented intelligence

- **Task-based:** completed eligible leaf tasks / eligible leaf tasks. Parent tasks, milestones and canceled tasks are not counted again. Show numerator and denominator; adding or removing work can change the ratio. Define this visibly instead of implying a permanent score.
- **Measurable:** recorded observations toward an explicit target/unit/time window. The goal chooses its source, such as focus duration or activity distance, so a manual entry and a session cannot count the same work twice. No adding kilometers to minutes or aggregating percentages across unrelated goals.
- **Manual:** user-set progress with dated history, explicitly labelled “Updated by you.” It is not a computed readiness score.
- A deadline supplies urgency, not progress. Imported sessions remain recorded whole-minute history; they do not acquire invented precision. Empty data produces an actionable empty state, never synthetic trends.

Global Insights derives category/workspace/time filters from the user's records and enabled areas. Weak topics continue to use actual recall responses. Workout personal records, when introduced, compare the same exercise, units and set convention; estimates must be labelled. No universal personal growth or placement-readiness score.

## Flagship Focus

Open Focus as a modal layer over a dimmed, softly blurred workspace. Use a neutral charcoal canvas in dark mode, warm ivory in light mode, a thin sage/forest progress arc and restrained terracotta for breaks. Keep Geist for controls and precise numerals; use Instrument Serif for the task/intent. Do not tint the whole app green or surround the clock with a large dashboard card.

Setup is brief: choose a task/goal optionally, choose **Pomodoro / Countdown / Stopwatch**, duration when applicable, then begin. Optional goal linking must never block a quick session. Active state shows goal, task, time, pause/resume and finish/log. Secondary controls offer sound and fullscreen. Returning to the workspace keeps a compact live dock; reopening restores the same session.

Pomodoro uses configurable work, short-break and long-break durations, with a long break after four completed work intervals by default. Every phase transition is explicit in the first release. No automatic break-to-work loop while the user sleeps; no fabricated sessions after an unattended deadline. Break time never contributes to work totals.

The state machine separates idle, running, paused, elapsed and awaiting-log. Countdown uses a persisted end timestamp; stopwatch uses accumulated elapsed time plus a running anchor. The interval only refreshes the display. Reconcile on visibility/pageshow and reload. Reuse account/generation/guest-epoch isolation and tab locks. One browser/device owns the live timer initially; other devices see saved history. Cross-device live timer control is a later protocol, not a promise made by adding sync fields.

Sleep: a countdown can elapse during sleep; a stopwatch continues elapsed wall time. On a long absence show the elapsed amount for review before logging. Arbitrary OS clock changes cannot be made perfectly accurate by a browser clock; detect significant discontinuity where possible and ask to review, never silently award implausible hours. Persist transitions before acknowledging them. If storage fails, keep the current state in memory, show the durability error and offer export.

Finishing pauses and opens a measured-time review. Cancel returns to the paused session; save logs once. Completing the associated task is a separate explicit choice. Existing partial logging, removed-task snapshots and lost-acknowledgement protections remain acceptance requirements. Ambient sound defaults off, starts only through user action and must not be used to defeat browser throttling. Fullscreen gracefully degrades when the host/iframe disallows it. Reduced motion removes blur/scale transitions; keyboard users get native dialog focus containment, Escape-to-return and meaningful focus restoration.

## Safe migration and rollback

1. **Preserve/export:** retain the verified Grove source package and existing DB backup procedure. Offer an account export before migration. Prepare disposable migration fixtures from every legacy record type, drafts, deleted generations and active/paused timers.
2. **Compatibility bridge first:** add schema/capability negotiation to the existing Worker before activating v3 writes. A migrated account must reject older client writes with an actionable upgrade response. Preserve CAS, replay IDs and deletion generations. A new UI must not “upgrade” an offline or conflicted account draft behind the user's back.
3. **Pure conversion:** convert one reviewed snapshot deterministically. Preserve original values, record IDs or explicit stable source-ID mappings, historical nutrition snapshots, review events, syllabus checks, dates, user name, stack and weekly goal. Task/log IDs can overlap across old collections: namespace mappings by source key + collection + ID. Preserve unknown legacy fields in a lossless migration archive/export rather than silently deleting them. Do not match tasks to historical logs by title.
4. **Atomic account cutover:** write the canonical v3 snapshot conditional on the inspected revision and generation, with a stable migration mutation ID and migration marker. Replay is idempotent. If another device writes, re-read and present recovery; never replace it with the earlier converted snapshot. No dual writing. Migrate pending edits only after resolving them into the reviewed source snapshot; conflicted alternatives stay downloadable.
5. **Guest cutover:** use the existing guest lock/IndexedDB coordination and a new schema key plus epoch. Stage and verify the converted snapshot and timer, then advance the epoch as the commit marker. Old open tabs fail their epoch check. Never erase the old source until the new snapshot is durable. The v3 client must recognize a migration-in-progress marker after interrupted writes and recover safely. Account drafts and guest records never merge automatically.
6. **Timer conversion:** migrate its exact existing deadline/remainder and task source mapping; never restart the duration. Do not copy account timers into guest mode. Existing logged sessions remain history; no active-session inference.
7. **Round-trip check:** validate entity counts, IDs, relations, totals, checks, reviews and exported original fields. Run failure injection between migration steps, duplicate replay, stale tabs, response loss, quota, offline reload and deletion. Freshly created v3 records must survive the same tests.
8. **Rollback rule:** before cutover, Grove can be restored normally. After v3 writes, use a **v3-compatible fallback build**, preserving the same canonical data. A code-only rollback to the original Grove UI cannot represent goals, typed activities or stopwatch sessions. Do not claim it is lossless; retain the original package as a historical checkpoint and keep v3 exports/data intact. Never restore an old DB snapshot over newer writes/deletions as a routine UI rollback.

Keep the current one-row CAS design for the first bounded release. Measure serialized size and conflict frequency using realistic records. Before full workout/nutrition histories, prototype normalized D1 history storage with the same ownership, idempotency, generation and export semantics. A measured limit, not a calendar promise, determines that storage change. Cloud note attachments are out of initial scope.

## Prioritized roadmap and dependencies

| Stage | Deliverable | Exit gate |
| --- | --- | --- |
| A — this proposal | Navigation/Focus prototypes, model, migration and phased scope | User approves architecture, navigation and the first implementation slice. |
| B — compatibility foundation | Bridge/version gate, deterministic converter, account/guest/timer recovery fixtures | Legacy records and fresh v3 records survive offline/conflict/delete/retry drills; rollback rehearsal uses a compatible fallback. |
| C — universal desk | Grouped navigation, workspaces/preferences/onboarding, dynamic categories, shared tasks/goals/milestones/notes, existing Student/Nutrition/Career flows rehosted | One record appears consistently across goal, workspace, Today and Planner; hidden areas retain their data; progress rules are transparent. |
| D — flagship Focus | Three modes, explicit Pomodoro breaks, modal/dock, persistent transitions, goal-linked history and partial logs | Reload/background/sleep/tab-race/lost-response checks, keyboard/mobile/reduced-motion review; sound/fullscreen degrade clearly. |
| E — purposeful new areas | Shared events plus Work meetings/follow-ups; typed Activities and weekly planning | No parallel task/event copies; date/time/recurrence exceptions specified before timetable or repeating routines. |
| F — domain depth | Gym routines/exercises/sets/history/PRs; nutrition targets/saved meals/weight; academic timetable/assignments | Each domain has its own practical workflow and actual-record analytics; realistic history-size/storage checks pass. |

**Recommended first implementation approval: B + C, then D.** Treat this as staged delivery, not a single bulk rewrite. The flagship Focus prototype is part of this proposal, so its visual direction can be approved now; persistence migration must precede universal goals and goal-linked saved sessions. A superficial overlay could ship earlier, but would leave the category/data problem unsolved and is not the recommended product sequence.

Dependencies: shared IDs and references precede goal/planner linkage; schema/version gates precede canonical writes; the timer state machine precedes its new modes; the event model precedes meetings/timetables; typed activity and exercise definitions precede gym PRs; nutrition observations/targets precede nutrition trends. Onboarding recommends areas but does not create unwanted tasks or goals. Existing users get a dismissible “Organize your desk” invitation, not forced onboarding.

## Scope decisions and non-goals

Recommend deferring AI coaching, social features, arbitrary page/database builders, external calendar sync, push reminders, native-store packaging, automatic nutrition prescriptions and cross-device live timer ownership. In-app upcoming items are not reliable background notifications; real reminders require explicit browser/device capability and permission work later. No new Google identity migration is bundled into this product redesign.

Keep the current authentication and hosting identity. Keep source modular in the existing stack and add reusable domain selectors and validators instead of new global categories in every render function. Rendering the timer should update digits/progress, not rebuild the whole workspace. Validate relationships and deletion behavior centrally. Archive a goal/category by default; deleting an area never cascades into unrelated shared records. Explicit destructive operations must explain scope, preserve history snapshots where needed, and obey the current workspace-generation protections.

## Prototype and acceptance boundaries

The interactive navigation/Focus study uses clearly labelled illustrative records and its own storage key, entirely separate from Grove records. It demonstrates workspace preferences, linked task selection, three timer modes, pause/return/reopen, breaks, partial log review and theme/layout behavior. Figma provides editable desktop/phone layout studies with neutral dark surfaces and scoped accents. Prototype history is local demo data, not account sync; simulated history must never be reported as user achievements.

Approval covers the recommended architecture and staged scope, not a production release. After approval, produce the detailed implementation plan and begin with the compatibility foundation. Retain the existing complete regression suite; add cases for every reproduced migration/timer/domain defect. No production deployment occurs without a separately verified candidate and approval.

Builder check: a separate architectural reviewer read this proposal and the relevant current model/sync constraints, and reported **“nothing important left.”** This confirms readiness for detailed planning after approval, not implementation correctness or user approval.
