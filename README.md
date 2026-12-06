# Prep Desk

Prep Desk is a study planner for the part between making a plan and actually sitting down to work. I built it around a simple routine: pick something to do, start a focus session, then come back to the notes or topics that still need work.

**[Try Prep Desk](https://sumit-prep-desk.greyreed68.chatgpt.site)** · Choose **Continue as guest** to try it without an account.

## What you can do

- **Plan the week.** Put tasks on specific days, set priorities and deadlines, and keep unscheduled work in a backlog.
- **Work in a focus session.** Use a countdown or stopwatch, pause when you need to, and log the session when you're done.
- **Prepare for exams and interviews.** Keep a subject checklist and exam timetable, revisit practice notes when they're due, and track interview rounds.
- **Use the parts you need.** Workspaces help organize tasks and goals; food and activity logging are available without making them part of your study plan.

![Prep Desk’s Today view on desktop, showing the day’s plan and Focus controls](docs/focus-first/implementation/images/today-desktop-light.png)

*Screenshot from this repository’s Focus-first build. The [hosted app](https://sumit-prep-desk.greyreed68.chatgpt.site) is deployed separately and may look different.*

## Run it locally

Use **Node.js 24 or later**. From the repository root:

```sh
node scripts/build.mjs
node tests/preview.mjs --serve
```

Open the address printed in the terminal and choose **Continue as guest**. On Windows you can also double-click `Preview Prep Desk.cmd`. The local preview uses a disposable SQLite database, not production data. Guest entries stay in that browser at that address.

Run the Worker tests after building:

```sh
node --test tests/worker.test.mjs
```

## How the code is organized

| Path | Purpose |
| --- | --- |
| `web/` | HTML, CSS, JavaScript, and assets for planning, Focus, and the workspace tools. |
| `worker/` | Cloudflare Worker for serving the app and saving signed-in workspaces. Production uses D1. |
| `drizzle/` | SQL migrations for workspace storage and recovery. |
| `tests/` | Worker, browser, and rollback checks, plus the local preview server. |

Guest mode and signed-in accounts have separate storage. The Focus timer keeps its state in the current browser across refreshes; it isn't a cross-device timer or a guaranteed background alarm.

For implementation details, see the [Focus-first release notes](docs/focus-first/implementation/RELEASE.md) and the [rollback guide](docs/rollback.md).
