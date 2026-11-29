# Grove foundations

The production implementation uses the approved [Grove studies](https://www.figma.com/design/llIVLXcLQuUpEWbZO9UwWI?node-id=2-2) and pinned MagicPath revision `474351190411460608` of component `474348607026376704`. It stays in the existing HTML/CSS/classic JavaScript stack.

## Color roles

| Role | Light | Dark | Purpose |
| --- | --- | --- | --- |
| Canvas | `#f6f4ec` | `#191f1c` | Warm ivory or charcoal green |
| Raised/input surface | `#fcfbf6` | `#202923` | Forms and discreet supporting surfaces |
| Ink | `#252e28` | `#e9e9de` | Main text |
| Secondary ink | `#657166` | `#afbbad` | Metadata and supporting text |
| Action | `#173f35` | `#b6cfaf` | Primary controls, progress |
| Selection | `#e3e9dd` | `#303e33` | Current record or focus context |
| Terracotta | `#a14d30` | `#e29a76` | Calendar dates and keyboard focus |
| Hairline | `#d7dcd0` | `#39463c` | List rhythm and necessary boundaries |

Color complements text and checked/selected states. It never carries outcome or completion information on its own. Theme follows the device until explicitly changed. Manifest splash and browser chrome match the Grove palette.

## Typography and rhythm

Geist variable is the interface face. Instrument Serif gives note-reading titles a deliberate editorial character. Both are served locally with their licenses. Body is 14px, metadata 12px, section headings 17px, page headings 25–32px; note prose and the focus clock have dedicated scales. Compact density changes row rhythm without reducing reading size. Type roles matter more than introducing a different font on every screen.

Spacing uses 4/8/12/16/24/32px steps. Controls have restrained 4–5px corners. Lists use separators rather than individual cards. The focus surface, current syllabus action and recall area use sage because they represent an actionable context. Timer numerals and quantitative data use stable number spacing. Icons use a shared 24-unit grid, line caps and 1.6px strokes.

## Layout and interaction

- Today: flat task plan and actual dated timeline; separate focus inspector on desktop, compact focus surface first on phones.
- Planner: editable rows or a horizontally scrollable week board. Drag to a day/time; labelled Edit controls provide the same scheduling operations without dragging.
- Library: topic/index alongside an editorial reader; phone navigation moves between list and document. Selected document headings receive keyboard focus. Recall reveals, ratings and revision history operate on the selected real note.
- Exams: subject rail, syllabus checklist and a dates table. The phone subject rail scrolls independently of the page.
- Interviews: dated round list and preparation inspector; company filtering and real outcome updates.
- Insights: actual daily minutes, topic counts, streak, area totals, recall evidence and syllabus counts. Charts include an accessible data table.
- Diet: daily meal journal, nutrition totals and previous dates. Historical entries retain their original per-serving nutrition snapshot.
- Profile/settings: grouped account/privacy operations and preferences. Destructive data operations require confirmation.

Desktop sidebar can collapse. Below 850px it gives way to persistent mobile navigation and a More dialog. Library switches to list/reading states below 700px. Forms adapt to a bottom sheet on small screens. Main controls retain comfortable hit areas, visible focus, native labels and dialog semantics. Native date, time and select pickers follow the active theme. Motion is limited to short state feedback and respects reduced-motion preferences.

## Boundaries

Global styles and shared tokens live in `web/grove.css`; each specialist workspace has a scoped Grove stylesheet. Rendering stays in existing modules and the small `planning.js` and `experience.js` modules. Persistence still goes through the existing workspace, draft and timer engines. Historical CSS and the previous Today source remain available in the checkout but are no longer linked by the live shell. No new runtime package, external font service or analytics service was added.
