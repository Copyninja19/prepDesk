# Focus-first Stage A · approval study

The requested direction is one coherent design: focus first, a compact task list, then two relevant goals. Navigation is Today / Focus / Goals / Explore. Coconut Cloud + Thunder Navy + restrained Tomato actions in light mode; neutral matte black with Sunflare Yellow actions in dark mode.

Open http://127.0.0.1:8094/ after `node docs/focus-first/preview.mjs`. This is isolated HTML with embedded licensed Geist. All records are illustrative and memory-only; refresh resets the study. It does not access authentication, APIs, production records or application browser storage. The previous application remains on port 8093.

Evaluate quick add, task editing and goal association; complete the linked Unit task and watch goal progress change; edit/reorder/delete milestones; customize and start Focus, pause, leave/re-enter, cancel or explicitly log partial minutes. Toggle themes and empty/populated examples. Desktop and phone share the same fixture.

Progress rule: count completed leaf tasks once; milestones group them, never add weight. Deletion explicitly recalculates the denominator. Production implementation must preserve deleted/completed history and avoid automatic resurrection. Manual/target goals remain supported in the proposed system; the second Today goal illustrates a user-entered page target.

Focus accounting proposal for Stage B: signed-in daily target in shared settings; persisted session ID with pause/resume segments and explicit pending/logged/discarded states. Keep provisional time visibly separate from committed totals. Count the session ID once when acknowledged, partition segments at local calendar boundaries using the session's recorded time zone, and do not reinterpret past days after a zone change. Cross-device overlaps need explicit review/union-of-interval rules before claiming unique focus time. The current prototype shows one browser's provisional session only; no persistence, cross-device deduplication, midnight handling or break automation is implemented here.

The break preference control is an interaction proposal; it does not schedule notifications or automatically run a break. Explore destinations explicitly identify the preserved application functionality outside this four-experience study.

The user approved this direction and authorized Stage B after the focused refinement pass. Refined prototype verification: 28 matched captures, no runtime errors or horizontal overflow; ten additional checks cover phone discoverability, keyboard trapping, inert background, progressive entry and goal feedback. The original study is retained in `before/`.

Stage B is implemented locally. See `implementation/gallery.html` for the actual application, `implementation/RELEASE.md` for verification and compatibility details, and the implementation plan under `docs/superpowers/plans/`. Production remains unchanged. Prototype controls remain illustrative; use the application preview to test persistence and real record relationships.
