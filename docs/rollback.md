# Roll back Prep Desk

## Grove source checkpoint

The source immediately before the Grove redesign is frozen in `.sites-release/grove-baseline/source.zip` (49 files). SHA-256: `87f6519586e9f4641e43cc2b3303cc6c53691de0350eae930b3c65c8e592bc53`. It was expanded to a separate tree, built, and passed its five Worker checks. The release handoff includes that ZIP and the older v8 archives below.

For a Grove UI rollback, export current records first, verify the archive hash, expand this source ZIP to a **fresh** folder, build there, and follow the existing Sites code-deployment process using the same project and DB binding. Keep the current database. No migration was added for Grove. Rehearsal data must be disposable; never import an old export over a live workspace as a UI rollback.

Grove adds optional `plannedDate`, `startTime` and `priority` keys to tasks. Older Workers retain these keys on reads and whole-workspace saves. However, editing a scheduled task with the old task editor reconstructs that row without the new fields. Avoid editing scheduled tasks in a fallback UI, or backport field-preserving edits before an extended rollback. The source checkpoint cannot preserve records that were never exported or synchronized; account/guest data are deliberately absent from source archives.

```powershell
$groveArchive = (Resolve-Path '.sites-release/grove-baseline/source.zip').Path
if ((Get-FileHash -LiteralPath $groveArchive -Algorithm SHA256).Hash -ne '87f6519586e9f4641e43cc2b3303cc6c53691de0350eae930b3c65c8e592bc53') { throw 'Wrong Grove baseline' }
$groveFallback = Join-Path $env:TEMP ('prepdesk-before-grove-' + [guid]::NewGuid())
Expand-Archive -LiteralPath $groveArchive -DestinationPath $groveFallback
Push-Location $groveFallback
try {
  node scripts/build.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Fallback build failed' }
  node --test tests/worker.test.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Fallback checks failed' }
} finally { Pop-Location }
```

## Earlier public v8 fallback

For a UI or Worker regression, restore v8 code against the existing `DB` binding and keep the current database. Both releases use migrations `0000_workspace` and `0001_recovery`. This path preserves writes and deletions made after the release. Use a database restore only for a confirmed data incident with an identified recovery point.

## Restore the v8 source locally

The pre-change handoff includes two archives in `.sites-release/baseline-v8`. Store a copy with the release record so it remains available outside this checkout. The workspace archive contains the 33 pre-change source, asset, configuration, test and README files. The separate Git archive identifies the canonical Sites source commit.

| Archive | SHA-256 |
| --- | --- |
| `prepdesk-v8-workspace.zip` | `9241ff9f96aaa16fa9373d29a554d77d65eee87880ec7451c82d5d765d116623` |
| `prepdesk-v8-source.zip` (Sites commit `89ecc2bdc84f717b2be002f4ac37ac96b945f3b8`) | `081d10615042938843fe6bfeffb518d9f9daabe319e53674a33c9bdd513b7e22` |

Run in PowerShell from the candidate root with Node.js 24 or later. The new directory contains a working v8 tree alongside the candidate.

```powershell
$archive = (Resolve-Path '.sites-release/baseline-v8/prepdesk-v8-workspace.zip').Path
$expected = '9241ff9f96aaa16fa9373d29a554d77d65eee87880ec7451c82d5d765d116623'
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) { throw 'Wrong v8 archive' }
$restoredSource = Join-Path $env:TEMP ('prepdesk-v8-' + [guid]::NewGuid())
Expand-Archive -LiteralPath $archive -DestinationPath $restoredSource
Push-Location $restoredSource
try {
  node scripts/build.mjs
  if ($LASTEXITCODE -ne 0) { throw 'v8 build failed' }
  node --test tests/worker.test.mjs
  if ($LASTEXITCODE -ne 0) { throw 'v8 worker checks failed' }
} finally { Pop-Location }
```

## Rehearse against disposable data

From the candidate root, rebuild its Worker first. The tests verify the trusted ZIP, extract it to a new directory and build v8 independently. To use a separately held copy of the ZIP, set `PREP_DESK_V8_ARCHIVE` to its full path.

```powershell
node scripts/build.mjs
if ($LASTEXITCODE -ne 0) { throw 'Candidate build failed' }
node --test tests/rollback.test.mjs
```

The database tests cover these recovery points.

- A populated `0000` database is backed up before migration. The migrated file accepts an edit. A separate recovery file reproduces the original columns, payload and revision.
- The candidate creates tasks, logs, subjects, units, exams and meals in a file-backed `0001` database with committed writes in its WAL. A second account is deleted. Restoring the snapshot reproduces every workspace row, including revision, generation and last mutation. A later write stays available in the source database.
- The archived v8 Worker opens the restored data, acknowledges replay of the previous save and delete, rejects a stale-device write with HTTP 409, and commits a new edit readable by the candidate. Overwrites, missing inputs, orphan destination sidecars and incorrect checksums are rejected.

For the browser drill, use the Edge and Playwright setup in the README. For the default Windows installation run these commands from the candidate root.

```powershell
$env:PREP_DESK_PLAYWRIGHT = "$env:TEMP/prepdesk-browser/node_modules/playwright-core"
node --test tests/rollback-browser.mjs
```

In an isolated Edge profile the candidate creates a task with its save request interrupted. Reloading the same tab with the archived v8 app resumes the draft. A second scenario deletes the account’s saved workspace while its draft is pending. v8 can download both versions and the server retains its deletion marker. All test page requests are served by the local Worker fixtures.

## Back up and check a local SQLite file

Supply an existing Prep Desk SQLite file and an existing, access-controlled directory on an NTFS volume. The ordinary local preview uses an in-memory database. The helper uses SQLite’s online backup API to include committed WAL data. It checks integrity and stages a standalone snapshot before publishing to a fresh filename. The JSON result contains the schema, row count and SHA-256 digest. Protect the snapshot as private account data and retain its digest separately.

```powershell
$database = Read-Host 'Full path of existing local Prep Desk database'
$directory = Read-Host 'Full path of existing private backup directory'
$stamp = [guid]::NewGuid().ToString()
$snapshot = Join-Path $directory "prepdesk-$stamp.sqlite"
$recovered = Join-Path $directory "prepdesk-recovered-$stamp.sqlite"
node scripts/local-database.mjs check "$database"
if ($LASTEXITCODE -ne 0) { throw 'Source database check failed' }
$receipt = node scripts/local-database.mjs backup "$database" "$snapshot"
if ($LASTEXITCODE -ne 0) { throw 'Backup failed' }
$receipt | ConvertFrom-Json | Format-List
```

To recover, use a new filename and paste the digest from the recorded receipt. Keep the verified snapshot and the original database available until the recovered copy passes application checks. Open the recovered copy with the schema-compatible release. A `0000` copy needs the normal `0001` migration before the v8 Worker can serve it.

```powershell
$digest = Read-Host 'SHA-256 from the backup receipt'
node scripts/local-database.mjs restore "$snapshot" "$recovered" "$digest"
if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
node scripts/local-database.mjs check "$recovered"
if ($LASTEXITCODE -ne 0) { throw 'Recovered database check failed' }
if ((Get-FileHash -LiteralPath $recovered -Algorithm SHA256).Hash -ne $digest) { throw 'Digest differs' }
```

## Hosted Sites and D1

Before an authorized deployment, record the existing project's serving version ID, source commit, audience and `DB` identity. Have the Sites or D1 administrator record a pre-change recovery bookmark or supported database export with its UTC time and retention window. The local fixture drills establish source and format compatibility. Hosted backup access and a production restore require the administrator’s own verification.

For a code rollback, select the previously recorded v8 version of project `appgprj_6afbd470f37c81919ef6139f45bd63c3` and redeploy it using the Sites release procedure. Check the resulting deployment status, recorded audience (public for v8) and serving version. On sacrificial accounts, confirm existing records are visible, one edit survives reload, another account stays isolated and an older draft cannot overwrite a deletion. Keep the v8 version and a fresh source record available until acceptance passes.

For a data incident, coordinate a write pause with the administrator. Preserve the current state or bookmark and identify all edits and deletions after the proposed recovery point. A whole-database rewind can resurrect deleted accounts’ records and make older browser revisions valid again. Reconcile those deletions and valid later edits while writes and client retries are paused. Reopen access only after checking revisions, generations, record counts, account isolation and stale-write rejection. Use a provider-supported export and disposable database for rehearsal. D1 Time Travel restores its target in place and returns a bookmark for undoing the operation. [Cloudflare D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)

## Browser-only records

Before cutover, download any pending or conflicting guest drafts in the candidate. Close other guest tabs before reverting and use one guest tab in v8. Older code cannot coordinate guest writes or recover these candidate-only drafts. Finish an active session first. If clearing a device after rollback, use browser site-data controls to remove residual candidate timer keys after exporting anything you wish to keep.

Before changing versions, use Profile on each affected account and browser to export saved records and pending drafts. For a conflict, download both versions from recovery. In guest mode, export guest records from that same browser. Record an active focus session before switching to v8 if its elapsed time needs to become a saved activity. The source archives and SQLite backups contain server-side code or data. Guest records, account drafts, timer state and preferences live in the browser and need their own recovery steps.

Keep the same browser profile, Site origin, signed-in account and tab for a pending draft. After a code rollback, reload and check the sync status. Review any conflict and export both versions before choosing a replacement. When a deletion is reported, download the old draft if needed and preserve the deletion. A Profile export provides a readable copy of records. Restoration to a managed database follows the administrator’s recovery procedure.
