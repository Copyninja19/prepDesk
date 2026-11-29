# Visual reset exploration

Approval stage. Three independent image boards are shown in the conversation. [The comparison gallery](index.html) links to responsive clickable prototypes and matched desktop/phone captures. [Figma](https://www.figma.com/design/llIVLXcLQuUpEWbZO9UwWI) contains six editable native frames. The private MagicPath canvas holds the built interactive exploration.

## What fell short

The current interface retains the original wide sidebar and stacked sections. An oversized page title and a task panel dominate the screen without connecting to time or supporting knowledge. Separators often split content that belongs together. Mobile stacks these sections, increasing scrolling. The proposed reset changes the product’s spatial model as well as its identity.

## Decisions to compare

| Direction | Main interaction | Strength | Tradeoff |
| --- | --- | --- | --- |
| 1 · Fieldwork | Plan tasks beside a time ruler | Calm daily use, explicit relationship between intention and available time | The full production time-planning interaction needs specification after approval |
| 2 · Signal | Select a task in a compact table, work in its detail pane | Fast switching, clear persistent session context | Dense desktop views need careful touch adaptation |
| 3 · Atelier | Navigate topics, select a note, read and recall | Strongest reading and revision experience | Today must remain an accessible starting point for task-oriented users |

My recommendation is Fieldwork for the primary experience. Its task/time composition makes the largest improvement to daily planning. Signal offers the strongest alternate interaction for users who prefer density. Atelier is the clearest alternate product identity for study and recall.

## Whole-product application after selection

| Surface | Fieldwork | Signal | Atelier |
| --- | --- | --- | --- |
| Today and focus | Daily task/time plan | Task table and persistent inspector | Daily reading/practice outline |
| Tasks | Action list beside available time | Sortable dense rows | Checklist within a study outline |
| Practice | Review queue and selected note | Searchable records with detail | Topic directory, note index, reading pane |
| Interviews | Dated agenda and preparation | Round list and detail inspector | Preparation brief and follow-up notes |
| Exams | Syllabus beside deadline | Subjects and progress list | Study outline with revision annotations |
| Insights | Weekly activity alongside days | Compact charts and evidence table | Topic and practice history report |
| Diet | Meal journal | Food records and nutrient detail | Daily journal entry |
| Profile/settings | Quiet form groups | Compact preference rows | Document-like preferences |
| Search/forms/status | Contextual sheet | Command overlay | Reading/search overlay |

## References and evaluation

The reference research focused on task hierarchy and restrained grouping in [Things](https://culturedcode.com/things/), the visible relationship between tasks and calendars in [Sunsama](https://www.sunsama.com/), contextual work density in [Linear](https://linear.app/features), command access in [Raycast](https://www.raycast.com/), readable documents in [Craft](https://www.craft.do/), and adaptable content organization in [Notion](https://www.notion.com/product). These are design interpretations from the public product presentations, rather than claims of testing their paid applications. Sunsama’s rendered presentation was also inspected in the browser.

Product Design guided the three independent visual boards. Superpowers supplied the design-selection boundary. Context7 informed responsive pane and dialog behavior. Figma contains manually editable native concept frames. MagicPath successfully built the interactive demo, whose render was inspected. No existing team library components matched the planner/task-row queries, so the Figma exploration uses local native layers.

## Verification and limits

The six local captures were checked at 1440 × 1024 and 390 × 844. Prototype search and navigation passed without runtime errors or horizontal page overflow. The timeline overlap was corrected, and mobile Fieldwork now places its focus action above the task list. Native dialog controls support Escape and keyboard focus.

The image boards establish the visual target. The prototypes test composition and interaction and deliberately use illustrative data, charts and local demo feedback. They are not completed production implementations. Complete screen details, both themes, accessibility acceptance, backend connections, and exact behavior of proposed time planning follow the selected direction. Production source and user records have not been edited during this exploration.
