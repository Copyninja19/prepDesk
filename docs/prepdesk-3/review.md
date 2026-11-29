# Prep Desk 3.0 — proposal handoff

This is **architecture and prototype work only**. No Prep Desk application code, database, authentication or production deployment was changed. The existing Grove source package remains intact.

- [Open the interactive local study](http://127.0.0.1:8091/)
- [Self-contained prototype](prototype.html)
- [Architecture, shared model, migration strategy and prioritized roadmap](../superpowers/specs/2026-11-20-prepdesk-3-design.md)
- [Editable Figma studies](https://www.figma.com/design/llIVLXcLQuUpEWbZO9UwWI?node-id=5-2)
- [Prototype verification](verification.json)

## Recommendation for approval

Keep six universal tools — Today, Focus, Goals, Planner, Practice Library and Insights — with optional Student, Work, Activities, Nutrition and custom workspace views. One shared task/event/session record appears in all relevant contexts. A workspace name or visibility preference never determines ownership or deletes history.

Approve the compatibility/migration foundation first, then the universal goals/workspace model, followed by the complete Focus engine. New Work/Activities capabilities and deeper academic, gym and nutrition tools follow in bounded releases. No bulk implementation of every proposed feature is recommended.

The main architectural risk is migration, not visual layout. Current server categories and guest sync keys are fixed. Old editors cannot represent a canonical 3.0 dataset. The proposal therefore includes a version/capability bridge, idempotent conversion, explicit draft handling, guest-epoch cutover, preserved timer deadlines and a **3.0-compatible fallback**. Restoring the original Grove UI after 3.0 writes is not a lossless rollback strategy.

## Prototype experience

The warm ivory palette remains; dark mode uses neutral charcoal with selective sage and forest accents. Geist carries interface text and timer numerals; Instrument Serif marks the current intention and reading experience. The sidebar groups universal tools and enabled areas. Phone navigation gives Focus a central place without an oversized floating control.

Today was refined after the first rendered review: its introductory slogan was removed, tasks moved upward, and a compact Focus entry replaced the full timer form. Setup lives on the dedicated Focus page. This keeps focus prominent while leaving room for the actual plan and upcoming events. The modal dims/blurs the context and uses a thin circular remaining-time indicator. Reduced motion removes blur/transitions.

The study demonstrates:

1. Enable/hide, rename and reorder workspaces; add a named custom area. Existing demo tasks remain in the same shared collection.
2. Navigate universal tools and scoped workspace views; search seeded tasks, goals and notes with Ctrl/Command K. Escape closes search.
3. Select a task or unlinked focus; use Pomodoro, countdown or stopwatch; pause, return to the workspace and reopen the current timer.
4. Review and save partial elapsed time once, with an optional note. Saving does not automatically complete the task.
5. Start explicit short/long breaks. Breaks never add focus time, and an unattended elapsed phase does not create future work sessions.
6. Switch light/dark themes and use desktop/phone navigation.

All examples are **illustrative local records**. The prototype has its own `prepdesk-3:design-study:v1` storage key and does not read or write Grove records. Refresh retains demo preferences and a session; it does not implement account sync. Resetting this one study key resets the examples. The seed contains no saved focus history: Insights is populated only by sessions actually saved in the study.

Workspaces beyond this navigation study, full goal editing/measurement/milestones, exercise logs, nutrition targets, timetable recurrence, push notifications and real migration are **not implemented**. Figma supplies eight editable layout studies, not a second live data application. The MagicPath React host displays the same self-contained document to keep the interactive study identical across local and remote previews. It is a prototype delivery choice, not a proposed production iframe architecture or framework migration.

## Verification and limits

Six focused browser checks passed: workspace preference persistence, stopwatch pause/reload/partial logging, explicit Pomodoro breaks, quota-failure retry, task duration/search/reduced motion, and responsive rendering. Sixteen screenshots cover desktop 1440px, phone 390px and small phone 320px in both themes, including navigation sheets and active Focus. The sweep found no horizontal page overflow or runtime errors. Rendered Today, Focus and phone layouts were visually inspected and refined.

Source checks confirmed the Grove ZIP's SHA-256 remained `8031a3713323ae955b0cf3759efb4204013854c2dfc72911e49b9776333866fe`, and **59 application/configuration/test files still match the verified release manifest**. The previous Grove 66-test evidence remains the production-code baseline; those unrelated suites were not rerun for isolated design artifacts.

MagicPath's final build completed for component `474582894455693312`, revision `474591055631753216`, in project `474219863167107072`; its rendered preview was inspected. Figma page `5:2` contains eight native desktop/phone Today and Focus studies, reusable navigation/task/action/day components, light/dark color variables and Geist/Instrument Serif typography. Font-family inspection confirmed both requested families. A separate architectural reviewer found no important unanswered questions before detailed planning.

Audio/fullscreen controls are browser-dependent progressive enhancements. This phase does not certify sound perception, physical device sleep, OS clock changes, mobile fullscreen, Safari or assistive-technology behavior. These remain explicit production Focus acceptance checks. The prototype is not a cross-tab/account recovery implementation, and should not be used as one.

## Reproduce

The standalone HTML embeds fonts and official Lucide SVGs. No npm runtime installation is needed to view it. Run `node docs/prepdesk-3/serve.mjs` from the project root and open its printed URL, or open `prototype.html` directly. The server serves only the design document and does not expose workspace APIs. It uses port 8091 or prints a free port.

To rebuild the document and MagicPath host, run `node docs/prepdesk-3/build-study.mjs`. For the focused checks, configure Edge/Playwright as in the existing README and run `node docs/prepdesk-3/verify.mjs`. The source-preservation assertion uses the previously extracted release manifest under `.sites-release/grove-package-check`.

Local typefaces retain their existing licenses under `web/`. Lucide icons came from the official lucide-icons repository; their license is included under `icons/LICENSE.txt`. No new package was added to the application.

Major implementation awaits approval of the architecture and staged scope. Production remains unchanged.
