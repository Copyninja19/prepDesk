# Workspace release candidate

The local candidate extends Today with Practice Library and Interview Calendar. Production publication is pending approval.

## Product decisions

Practice Library holds explanations, questions and optional review dates alongside searchable activity history. A note can prefill a task for a timed session. Interview Calendar uses a chronological agenda with company, round, date, time, status and preparation/follow-up notes. A round can prefill a preparation task. Today links to the earliest due note and nearest scheduled interview.

The remaining screens share the Today system through heading proportions, monochrome surfaces, sharper panel corners, restrained dividers, form spacing and touch controls. Diet totals form a single band. Library and Calendar are available from desktop navigation and the phone’s More menu. No fictional records are seeded into user workspaces.

## Compatibility

Notes and rounds are optional arrays in the existing college/diet dataset. Old records remain readable and writable. The server validates nested fields, lengths, dates, times and statuses. No database migration or authentication change is required. Cross-tab guest merging treats absent optional arrays as empty collections. Conflicting edits retain both versions. New records participate in existing export, deletion, drafts, account scoping and revision checks.

The pre-phase Today ZIP is preserved at .sites-release/phase2-baseline/Today.zip. Earlier frontends retain optional arrays in cloned records but hide their UI. Keep an export containing notes and interviews before rollback and retain this candidate to access those features. See [the rollback guide](../rollback.md). Existing rollback tests exercise old records and pending drafts and do not certify hosted database restoration.

## Verification

- The affected browser/backend suites passed, covering sync conflicts, import, quota failure, deletion races, timer persistence, partial logging, account separation and navigation.
- Three new tests cover nested validation and legacy compatibility, Library/Calendar create-edit-search-plan-delete flows in guest and account sessions, and first-exam continuation after subject creation.
- Library and Calendar layout checks passed at 320, 375, 768 and 1440 pixels in both themes and storage modes.
- Four rollback tests passed. The broad run passed 29 tests, followed by the updated workspace and rollback run with seven passes. These overlapping runs cover 34 distinct tests.
- [Rendered overview](overview.png) contains nine routes in desktop light and phone dark. [Library](images/desktop-library.png) and [interviews](images/desktop-interviews.png) use synthetic review data only. Capture regeneration is in capture.mjs.

Physical device installation, screen-reader user testing and hosted two-account checks remain release acceptance work. Automatic spaced repetition, reminders, calendar integration and a company application pipeline remain future product decisions.
