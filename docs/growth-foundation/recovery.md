# Foundation persistence and recovery

This phase adds `prep-desk-growth-v3` to the existing workspace envelope. It contains schema version 3, workspace preferences, categories and goals. The two legacy datasets remain the canonical sources for tasks, logs, subjects, exams, notes, interviews and meals. Their records are neither copied nor rewritten by initialization. `growthDefaults(entries)` derives deterministic display defaults; loading the application does not persist a foundation record. The first explicit goal, category or workspace preference edit saves the foundation alongside the unchanged source datasets in one normal revision.

Every new client PUT and DELETE body includes `clientSchema: 3`. The Worker checks capability before accepting saved-entry changes to a workspace containing the foundation, while retaining revision/generation comparisons and mutation replay. An older signed-in client must reload into a compatible client before saving edits. Explicit whole-workspace deletion remains available to older clients, subject to the existing account scope, revision and generation checks. A failed or rejected save keeps its account-scoped local draft. Download the draft before clearing browser storage.

## Guest tabs

The new key uses the existing guest epoch and the same Web Locks/IndexedDB write coordination. Reads, exports, imports, storage notifications, deletion and recovery now include all three datasets. There is no guest epoch conversion in this additive phase: the old source collections and timer identities remain intact. An old open guest client writes only its original two keys, so it cannot remove the new third key. A refreshed client reads all three. Clearing guest data advances the epoch and removes all three current-epoch datasets; tabs on the previous epoch cannot recreate them.

Disjoint goal additions merge by stable record ID. Editing or deleting the same goal concurrently retains the complete base, local draft and saved snapshot for recovery. Cross-record merges that would create invalid foundation relationships also require recovery. Merge defaults are available even before the dynamic growth model registers, so simultaneous first saves do not throw or silently drop the new dataset.

## Offline changes and conflicts

Account drafts remain scoped to the original account. Guest drafts remain scoped to the guest epoch. Opening another account does not import or upload another account's draft. Browser import remains an explicit choice and includes the foundation when present. Exports include saved entries, the active local draft and other recoverable drafts; conflict downloads include all three versions.

After a lost acknowledgement, retry reuses the existing mutation ID and exact in-flight entries. A server deletion advances the generation. An older draft remains downloadable under its recovery key, while new edits start in the new generation. It cannot silently restore deleted records. Guest storage failures keep the in-memory draft and show an unavailable status; download edits before leaving if durable browser storage failed.

For a same-generation conflict, download both versions before choosing **Replace saved with my draft** or **Discard my draft**. Replacement is explicit and applies to the full envelope. A draft from a deleted generation is available for download or discard, not direct replacement of the new generation.

## Fallback limits

The original Grove release ZIP remains a historical checkpoint. Its legacy UI cannot display new goals or foundation preferences, and its authenticated edit saves are rejected after a foundation save. Use a schema-3-compatible fallback to continue editing that account. Do not remove the foundation key to bypass the capability gate or restore an old database snapshot over newer writes/deletions. This additive phase does not claim the destructive canonical cutover, timer conversion, or later focus modes described in the broader design.

Verification: `node --test tests/growth-sync.mjs` exercises initialization without writes, concurrent first saves without registered models, edit/delete conflicts, relational conflicts, quota failure, legacy guest preservation, guest deletion epochs, offline drafts, account separation, lost acknowledgement replay and deleted-generation recovery. Existing sync browser regressions exercise the shared Web Locks/IndexedDB fallback and recovery UI.
