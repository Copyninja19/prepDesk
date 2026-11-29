# Focus-first Stage B implementation plan

> Use superpowers:subagent-driven-development for bounded tasks and independent review. Production stays unchanged.

Goal: implement the approved refined Focus-first experience in the existing classic JS/Sites app.
Spec: docs/focus-first/README.md, user approval + eight refinements, and the refined prototype/gallery.

- [x] Refine and capture existing prototype; 28 matched captures, zero runtime errors/overflow; first task visible at 360/375/390/412; keyboard wrap and inert overlay checked.
- [x] Freeze current source before app edits: .sites-release/focus-first-baseline/source.zip SHA256 afad3be5359e0fb29b74cfc08f0f17c7056d80a48f64cf5d4da8c26074a665fb. Existing release ZIPs remain unchanged.
- [x] Typed additive goal milestones/task references and optional focus settings. Keep schemaVersion3 readable; new writes require capability4 when extensions exist, enforced atomically to prevent old writers dropping them. Preserve every legacy record.
- [x] Goals detail: canonical queue tasks, milestones, subtasks, explicit completion snapshots, bounded depth/cycle validation, leaf-only progress, safe deleted/unavailable history, keyboard accessible editors/reorder controls.
- [x] Focus: stable timestamp segments and zone capture, daily committed interval union plus distinct local provisional time, bounded countdown/stopwatch/breaks, explicit logging and cancellation, upgrade handling for legacy timers. Never infer complete at zero or double count live/logged sessions.
- [x] Today: focus first; immediate basic session; real daily target/progress; relevant tasks and up to two goals; quick task creation and explicit one-action completion; keep planner and all historical records accessible.
- [x] Navigation Today/Focus/Goals/Explore on phone and simplified desktop. Explore preserves universal tools and enabled workspaces; management still available.
- [x] Theme tokens and purposeful density throughout, progressive task fields, urgency distinct from priority; no fake data in application.
- [x] Verify model/recovery/rollback before adopting extensions; browser tests for affected flows; final build and appropriate full regressions serially (functional wait budgets, no concurrent browser overload). Matched actual app captures and independent review. No deployment.

Contracts: growth.goals[].milestones optional ordered [{id,title}]; taskRefs optional milestoneId/parentId, references remain canonical queue IDs, no duplicated tasks. growth.focusSettings optional {dailyTargetMinutes,breakMinutes}. Helpers provided by domain task: growthTaskGoalOptions(taskId), growthApplyTaskGoal(taskId,goalId), growthLeafProgress(goal) and goal detail route #goals/<id>. Goal editor must retain extension properties when editing legacy fields. Queue optional deadline validates as a calendar date. Focus metadata contract coordinated between Focus/domain implementers; root owns worker capability gates, sync extension preservation, Today/shell/themes and integration.

Focus totals policy: only explicitly tracked Focus intervals are focus minutes; legacy generic activity remains readable and is not invented into tracked intervals. Union overlapping committed intervals across session IDs; a local active session is labelled provisional and excluded if its stable ID already appears in logs. Midnight allocation uses captured session zone. Cancellation adds no committed time. No promise of cross-device live timer synchronization.

Ruling: this remains a single codebase with additive JSON extensions, not a replacement schema or framework. Backward readers can read records; mode-/extension-unaware writers must upgrade before writes. No backend audit repetition or hosting/auth change.


