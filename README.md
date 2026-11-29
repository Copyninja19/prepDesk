# Prep Desk

The current checkout contains the local [Focus-first Stage B candidate](docs/focus-first/implementation/RELEASE.md): compact Today, Today / Focus / Goals / Explore navigation, linked milestones and tasks, and interval-based Focus progress. See the [matched working screens](docs/focus-first/implementation/gallery.html) and [prototype refinement comparison](docs/focus-first/comparison.html). Production has not been updated. Earlier Grove and readiness ZIPs remain preserved.

The [foundation report](docs/growth-foundation/release.md) records the additive compatibility model and migrated sample. Run all tests with `node --test --test-concurrency=1 tests/*.mjs` after the build and Playwright setup below. Helpers contain no tests; the test preview serves only with `--serve`. The dedicated current preview is `node docs/focus-first/implementation/preview.mjs` (port 8095). The earlier preview on 8093 remains separate; guest records are scoped to their original browser origin.

The approved Focus-first palette uses Coconut Cloud / Thunder Navy / Tomato Red in light mode and Matte Black / Stormy Grey / Sunflare Yellow in dark mode. The preserved Grove tools for planning, practice, exams, interviews and nutrition remain reachable through Explore and workspace preferences. The frontend remains HTML, CSS and JavaScript; the Worker retains the existing Sites identity and D1 database.

Start with the [Grove release report](docs/grove-release/review.md), [before/after gallery](docs/grove-release/compare.html), [design system](docs/grove-release/design-system.md) and [rollback procedure](docs/rollback.md). Production has not been changed by this redesign. Publishing this candidate requires final approval.

Earlier implementation records are retained in the [Today report](docs/today-release/review.md), [workspace report](docs/workspaces-release/review.md) and [intelligence report](docs/intelligence-release/review.md).

Use Ctrl/Command K for global search and Alt+Shift+N for a task. Planner supports optional dates, times and priorities, with week-column drag-and-drop and an accessible Edit alternative. Notes support active recall and revision history. Insights uses real logs, review responses and syllabus checks; its streak and topic totals remain available.

Fonts are self-hosted WOFF2 assets generated from the retained licensed source TTFs. Normal builds require no Python or font dependencies. Optional asset regeneration uses `python scripts/compress-fonts.py` in a developer environment with `fonttools[woff]` installed; it checks character mappings, glyph order and variable axes. No browser tracking or external font requests are introduced.

## Windows setup and checks

Use Node.js 24 or later. Double-click **Preview Prep Desk.cmd** and open the local address it prints. The launcher builds the candidate and starts a disposable preview. If port 8080 is occupied, it prints a free port. The build and local preview have no npm dependencies.

To build and run from PowerShell in the extracted folder:

```powershell
node scripts/build.mjs
node --test tests/worker.test.mjs
node tests/preview.mjs --serve
```

Open [the local preview](http://127.0.0.1:8080/). The local server uses temporary in-memory SQLite data. To test authenticated paths locally, open [test account Alice](http://127.0.0.1:8080/__test_signin?actor=alice) or [test account Bob](http://127.0.0.1:8080/__test_signin?actor=bob) in separate browser profiles. The preview sign-in endpoint exists only in the local test server. Stop the server with Ctrl+C.

To run the browser tests with installed Microsoft Edge:

```powershell
npm.cmd install --prefix "$env:TEMP/prepdesk-browser" --no-audit --no-fund playwright-core
$env:PREP_DESK_PLAYWRIGHT = "$env:TEMP/prepdesk-browser/node_modules/playwright-core"
node --test --test-concurrency=1 tests/worker.test.mjs tests/browser.mjs tests/sync-regressions.mjs tests/focus-regressions.mjs tests/today.mjs tests/rollback.test.mjs tests/rollback-browser.mjs tests/workspaces.mjs tests/intelligence.test.mjs tests/intelligence-browser.mjs tests/planning.mjs tests/experience.mjs tests/grove-workspaces.mjs tests/grove-preparation.mjs tests/grove-integration.mjs
```

The rollback suites use the frozen v8 workspace ZIP in `.sites-release/baseline-v8/`. Its required checksum and restore instructions are in the rollback procedure.

Set `PREP_DESK_EDGE` to the absolute Edge executable path if Edge is installed outside its default location. The tests start and stop their own loopback server. Use serial execution on this Windows machine: concurrent Edge jobs produced five-second navigation timeouts under load. Functional checks are separate from the pending device performance measurements.

Create the current source handoff with `powershell -ExecutionPolicy Bypass -File scripts/package-release.ps1`. It writes `PrepDesk-focus-first-candidate.zip`, preserving both earlier release ZIPs. The ZIP includes source, migrations, tests, documentation and explicit source-only rollback archives; it excludes Git, dependencies, generated builds, local databases, credentials and browser records. Every payload file has a SHA-256 entry in `RELEASE-MANIFEST.json`. Extract it to a fresh folder before running the launcher. The ZIP is a source copy; use the existing folder for ongoing local work.

## Drafts, recovery, and privacy

The browser stores pending edits under the authenticated account's Site-specific scope. The current tab resumes its draft after reload. Other drafts can be found in the recovery panel. Use Retry sync after connectivity returns. If a write committed but the response went missing, replaying the same request acknowledges it while it remains the most recent write. If another write followed it, Prep Desk compares the saved snapshot and keeps a draft when recovery is ambiguous.

Guest edits use cross-tab coordination. Independent records merge and a conflicting edit, deletion or reordering keeps both versions for review. Importing browser records into a new account saves both datasets together. You can choose which source to import if older and guest records disagree.

Focus sessions keep their countdown deadline or stopwatch timestamp anchors on this browser, scoped to the guest workspace or signed-in account generation. Pausing excludes paused time; navigation, suspension and reload recompute elapsed time from those anchors. Logging records whole minutes and keeps the task in the queue unless the user chooses to complete it. Reaching zero never logs automatically. Optional goal labels are historical snapshots; deleting a goal does not invalidate old activity. Profile exports include the current local timer. This is browser persistence, not a guaranteed background alarm or cross-device live timer. Clearing browser storage removes the local timer.

If both the signed-in saved workspace and draft differ, download both versions before choosing which snapshot to keep. Recovery uses whole workspace snapshots so a record deletion, task reorder, or subject-and-exam edit cannot be silently reversed by a merge. A replacement is conditional on the reviewed revision. A further concurrent save brings the recovery choices back.

Profile can export the synced records and browser drafts, delete the synced workspace, or clear guest records in that browser. A small account-keyed revision and generation marker remains in D1 after deletion to reject stale writes. Older drafts on other browsers can be downloaded or discarded there. Deletion covers current Prep Desk records and this browser's drafts. Downloaded exports, the ChatGPT account, and any provider-managed backups fall outside these controls. Drafts and guest data use browser storage. Use separate browser profiles on shared devices, and clear site data when appropriate. Geist and Instrument Serif are served with the app under their included licenses. The optional dietary-reference link opens an external site only when selected. Layout density, sidebar and timer defaults are browser preferences; workspace records remain account-scoped.

## Publish a verified candidate from a Sites-enabled session

The existing project is `appgprj_6afbd470f37c81919ef6139f45bd63c3`, with D1 binding `DB`. The recorded v8 audience is public. Preserve the current audience when publishing an authorized update. The clean release ZIP is for source handoff. The Sites deployment archive comes from the verified remote checkout.

1. In an empty writable folder, resolve and check the source endpoint with `Resolve-DnsName git.chatgpt-team.site -DnsOnly` and `Test-NetConnection git.chatgpt-team.site -Port 443`. If sandbox DNS blocks Git, run the repository workflow in a network-enabled Sites session. Avoid reinitializing the deployment under a new project.
2. Use Sites `get_site` to confirm the existing project and its actual audience, then `create_source_repository_write_credential`. Run the bundled workflow helper from the empty folder, substituting the installed Sites plugin root:

   ```powershell
   node "<sites-plugin-root>/scripts/site-workflow.mjs" --project-id appgprj_6afbd470f37c81919ef6139f45bd63c3
   ```

   When prompted, supply `{"credential": <returned credential object>}` through the helper's hidden stdin. Keep the returned opening result. Never put credentials into shell text, files, or the archive.
3. Overlay `web`, `worker`, `scripts`, `drizzle`, `tests`, `.openai/hosting.json`, `.gitignore`, and `README.md` from the release source into the returned checkout. Review `git diff` and untracked files. Run the Windows checks above from that checkout.
4. Run the same helper again. Supply JSON with `credential`, `source` (the entire opening result), `commands` set to `[["node","scripts/build.mjs"],["node","--test","tests/worker.test.mjs"]]`, and `archivePath` set to an absolute `.tar.gz` path outside the checkout. The helper builds and pushes source and prepares the archive. This phase requires no new migration. Check the existing migration state before deploying. If deployment fails after migration, inspect deployment status and migration state before editing migration history.
5. For this project's public audience, call Sites `save_site_version` with the returned commit SHA and archive, then `deploy_site_version` with the returned version ID. Preserve the current sharing settings. Check `get_deployment_status` until terminal if needed, then confirm the Site's audience and run the hosted checks below.

Direct Google sign-in requires either a Sites-supported Google identity provider that produces the trusted Sites identity or a separately designed hosting and identity migration. Google OAuth credentials alone do not produce the trusted Sites identity used by Prep Desk. Users who created their ChatGPT account with Google can authenticate through ChatGPT using that account. See [OpenAI's Sites sign-in and sharing guide](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites).

## Hosted acceptance and public launch

1. Open the deployed URL in two separate browser profiles with authorized test accounts A and B. Confirm the public home page serves the welcome screen and the anonymous workspace API returns 401. Open `/?guest=1` to verify guest mode works independently of account data.
2. In A, create a uniquely named task, syllabus item, and meal. Check that A sees them in a second browser and B sees none of them. Create a different task in B and confirm it only appears in B.
3. With two A tabs on the same revision, save a change in one and edit or delete the same record in the other. Confirm recovery appears, download both snapshots, then discard the stale draft to recover the synced version. Repeat after taking the draft tab offline and reloading once the site is reachable.
4. Export A’s test data and verify its contents. Delete A’s sacrificial test workspace while a stale A tab is open, then attempt a save in the stale tab. Confirm it can only download or discard the old draft and B’s records remain intact. Verify guest clear leaves A and B’s synced data alone.
5. On Android, check Chrome’s Install or Add to Home screen action and launch the icon. On iPhone, use Safari’s Share > Add to Home Screen and launch the icon. Confirm navigation, sign-in and sync, and light/dark appearance. Local desktop emulation covers viewport layout and manifest assets. Physical install prompts and standalone launch need real devices.
6. Verify the existing public audience and version, then record the source SHA and deployment result. If a candidate fails acceptance, follow the rollback procedure against the current database to preserve subsequent writes and deletions.
