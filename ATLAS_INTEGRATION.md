# Atlas project integration

Status: complete and published. [PR19](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/19) merged at `765292e7cc5b6827a1f5e6f1bdec4c96af8a6b6c`. All required checks passed on exact feature head `c7ee28885ff5c48711b7dd302d6f55456cb24e20` and on the merged main commit. Pages deployment succeeded, and the public site was verified on December 13, 2026. Exact evidence is recorded below.

## Goal and starting point

Provide one continuous faculty workflow across Explore, Design, Collaborate, and Review, with the existing visual presentation retained. The common current baseline is the **2026–2027 catalog snapshot captured December 9, 2026**. The primary history series is **2023–2024 through 2026–2027**. A selected program, its source baseline, and the faculty's work belong to the same project across native views and saved sessions. A captured snapshot is not a live catalog feed.

Implementation branch: `integrate-atlas-project`. Starting published baseline: [PR18](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/18), commit `5ea080d74057f696f8ac4b31edb406e0762a0da7`. The preceding workflow simplification and program-connections experience remain the behavioral and visual baseline. Update the checkpoint section below as changes are verified.

## Data contract

| Area | Primary source and scope | Required behavior |
| --- | --- | --- |
| Current program selection | `program-directory-data.js`, 2026–2027 | Retain stable program identity, campus, academic affiliation, and catalog edition. Albuquerque remain the default scope; branch campuses are selectable. |
| Current requirements | Structured `workspace/public-requirements/` plus `workspace/public-requirements-full/` and the concentration index; 2026–2027, December 9, 2026 snapshot | Preserve full source fields, nested choices, credit rules, concentration associations, unresolved conditions, and source links. The native requirements view provides a direct path into Design using this baseline. |
| Primary history | `history-inventory-data.js`, 2023–2024 through 2026–2027 | Keep the four editions explicit and preserve missing-coverage semantics. Reconstructed course counts remain distinct from reconciled program and concentration listings. |
| Current relationships | Current catalog-backed program and course-reference evidence | Distinguish required, optional/choice, concentration-specific, and prerequisite scope. A shared reference does not by itself establish a compulsory shared requirement, course equivalence, or student credit applicability. |
| Legacy evidence | `requirements-data.js`, `history-data.js`, and compatible legacy routes | Retain the historical pilot with its own edition and coverage. It must not silently supply a current-catalog view or replace the current project baseline. |

Use published source metadata and the maintained public projections. Keep unpublished proposals, raw restricted institutional exports, and private recovery material outside the public repository. Historical comparison is contextual evidence; changing a history filter must not silently change a project's current baseline.

## Implemented project and recovery path

The shell owns one validated `atlas-curriculum-project` version 2 record. Complete version 1 projects migrate with an empty program-structure record and empty guided proposal drafts; their existing baseline, degree, planning records, notes and source evidence are retained. It contains the selected program/concentration and catalog context, source provenance and unresolved conditions, a separately retained baseline, the authored degree draft, editable program sections, learning mapping, rotation/resources, workbench and evidence notes, selected connection, and consultation/review work, including separately saved guided proposal drafts for each proposal type. Existing worksheet models validate their records. Opening another program's requirements is exploration; replacing an authored baseline is an explicit action with a backup download.

Changes autosave to `localStorage` for this site's origin in the current browser profile. The visible status distinguishes a completed save from unavailable storage, an unreadable saved record, or a competing tab. Reload/resume uses that same browser storage. This is one project shared across application views, not cloud account storage, cross-device synchronization, or multiuser collaborative editing. Clearing the site's browser data removes its local saved copy. A complete project JSON download is the portable backup and transfer format.

`Download project` includes the baseline, draft, attached planning records, source context and notes. Import validates the entire replacement before changing the active project. A stale tab cannot silently overwrite a different saved version: the user can export its open work, reload the saved copy, or explicitly keep the open version. Optional worksheet JSON, CSV and readable exports remain available, but moving between native views does not require file handoffs.

The original selected published sources travel with that file: `sourceSnapshot` retains the exact selected program/concentration records, including their full public fields, structured rows, snapshot date and edition. Design exposes this captured copy under **Saved published requirements**. It remains distinct from the converted starting baseline and the authored draft, so later editing does not replace the source with an inferred summary. The source disclosure stays open while draft fields are edited.

Earlier degree, comparison, mapping, rotation, workbench, evidence and planning-summary JSON formats are recognized through their existing validators. An imported legacy worksheet is not automatically claimed to match a published catalog identity. Older freeform workbench/evidence text retained inside supported project records remains visible and editable without conversion to an empty structured form. Standalone compatibility pages retain their original explicit-save behavior.

## Architecture and source interpretation

| Component | Responsibility |
| --- | --- |
| `atlas-project-model.js` / `atlas-project-store.js` | Validate the complete project, adapt supported saved formats, autosave, import/export, reload and detect competing saved versions. |
| `atlas-integration.js` / `atlas-navigation.js` | Native view mounting, program and connection context, internal routes, project actions and Review summaries. Atlas views are mounted into the main document; they do not embed a second Atlas interface in an iframe. |
| `atlas-catalog-model.js` / `atlas-catalog.js` | Load matched current source records, show complete available published fields, create a source-grounded starting draft and retain unresolved interpretation. |
| `atlas-planning-model.js` | Refresh every named course from Design into learning mapping, and selected named courses into rotation while retaining authored learning outcomes, assessment evidence and resource assumptions. Unsafe horizon or identity changes require review rather than a destructive partial update. |
| `atlas-tool-project.js` and worksheet controllers | Bind controls to their project records, preserve focus on local edits, apply externally changed records, reset for new projects and flush pending changes. |
| `atlas-native-copy.js` / `atlas-legacy-route.js` | Explain native project saving, keep worksheet files optional, and carry older public tool links into the same native application. `?standalone=1` retains an explicit compatibility surface. |

The catalog handoff preserves source wording, nested groups and concentration associations. Only supported rule structures become modeled requirement groups. Named references inside choices remain candidates; a mention is not proof that every student must complete that course. Admissions conditions, prerequisites, minimum-grade conditions, substitutions and other unmodeled qualifications remain source evidence or explicit unresolved items. The source baseline and authored draft are distinct, and neither is an institutional degree audit. The catalog checks cover 978 complete named-candidate imports and exact full-source project round trips, with no capacity exceptions and a largest selected candidate set of 153; those results do not mean every source rule has been normalized or evaluated.

Compatibility routing retains `#view=navigator` as an alias for Review. Earlier worksheet paths enter their native views, and older public `workspace/index.html#program=...` links enter the matching native requirements record. Section links are carried as section context. Source hyperlinks to official institutional systems remain explicit external links. Historical filters and related-program exploration do not silently change the active current baseline.

## Implemented and verified workflow

1. Program selection opens the captured current requirements inside the shell, retaining catalog identity and provenance.
2. Starting Design creates a separate baseline and draft, with source conditions available for review.
3. Learning alignment, rotation/resources, redesign notes, collaboration and Review read and update the same project. Local control updates do not rebuild focused fields on each keystroke.
4. Historical exploration retains its own selected edition; current relationships use their declared 2026–2027 evidence. Earlier pilots remain explicitly historical compatibility evidence.
5. Autosave and whole-project export/import provide the continuing working record. Optional worksheet exports support focused exchange and earlier files.
6. The strengthened acceptance workflow and every required feature-head gate passed before merge. Main checks, Pages deployment and the live public entry points were then verified.

## Acceptance checklist

- [x] A program selected from the 2026–2027 directory opens its matching full requirements within the native interface and can become the Design baseline.
- [x] Program identity, edition, source fields, nested choices, and unresolved conditions remain identifiable after that handoff.
- [x] Required, optional and concentration-specific source conditions remain identifiable in current reference evidence and imported baselines. Older prerequisite-pilot data are not presented as current evidence.
- [x] A meaningful draft survives Explore → requirements → Design → Collaborate → an actual related-program selection → Review → Design, including exact Back/Forward routes.
- [x] Learning outcomes, assessment artifacts, rotation/resource assumptions, consultation work, and review notes remain attached to the same project across their views.
- [x] Autosave is verified by reloading after edits and reopening in a fresh browser session using the saved profile. The active project and meaningful context resume without manual reconstruction.
- [x] One project export restores the same semantic records in an isolated, empty browser profile. Existing supported saved-file formats still import or migrate correctly.
- [x] Malformed, unsupported, or cancelled restore leaves the current project and its saved copy unchanged. A simulated storage failure does not produce a false saved confirmation.
- [x] The primary history view exposes all four editions from 2023–2024 through 2026–2027; missing coverage is not shown as zero. Historical browsing does not change the current Design baseline implicitly.
- [x] Current relationship views use 2026–2027 evidence; legacy pilot views retain their historical edition and cannot masquerade as current requirements.
- [x] Existing visual maps, accessible controls, keyboard selection, source details, compact panels, and phone layout remain usable without horizontal overflow.
- [x] Required model/data, route, compatibility, saved-project, and real-browser checks pass, followed by a verified deployment and live entry-point check.

## Checkpoints and test pointers

Record each durable checkpoint with its commit, implemented scope, commands/results, and remaining work. Commit and push meaningful increments to the integration branch; an uncommitted local state is not a durable recovery checkpoint. Do not mark an acceptance item complete solely because its implementation exists.

| Checkpoint | Reference | Status |
| --- | --- | --- |
| Published baseline | PR18 / `5ea080d74057f696f8ac4b31edb406e0762a0da7` | Published before this integration |
| Integration plan and source-scope documentation | `577c54bc73222abc99a7c7e5bd72ff435547e1f6`; this file, `HISTORY.md`, `REQUIREMENTS.md` | Architecture and source boundaries recorded before implementation |
| Native shared-project implementation | [PR19](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/19), [`3d75d7bca3ef19326a2a84b300e0cc48cc7919a6`](https://github.com/caitlippitt/curriculum-at-unm-demo/commit/3d75d7bca3ef19326a2a84b300e0cc48cc7919a6) | Durable implementation checkpoint; subsequent fixes remain part of the release candidate |
| Legacy-record preservation and recovery checks | [`8ce07a9374b9da9f97d34421fef5a69edd980e52`](https://github.com/caitlippitt/curriculum-at-unm-demo/commit/8ce07a9374b9da9f97d34421fef5a69edd980e52); [run 49142254408](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49142254408) | New integrated-browser journey passed; the existing compatibility gate failed on phone/hash navigation. This was not a complete gate pass. |
| Native navigation and selected-curriculum comparison fix | [`3ab2dc4f70f523c9badae28d09a679841dbfed7c`](https://github.com/caitlippitt/curriculum-at-unm-demo/commit/3ab2dc4f70f523c9badae28d09a679841dbfed7c); [run 49142513572](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49142513572) | All required checks passed; subsequently extended with browser-process restart and portable-file recovery assertions. |
| Exact feature-head acceptance | [`c7ee28885ff5c48711b7dd302d6f55456cb24e20`](https://github.com/caitlippitt/curriculum-at-unm-demo/commit/c7ee28885ff5c48711b7dd302d6f55456cb24e20); [run 49143373636](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49143373636), [job 151173230805](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49143373636/job/151173230805) | All required checks passed, including actual Chrome restart with the same profile, file import into a truly fresh profile, focused native workbench/evidence edits and rehydration, numeric input before blur, and exact full-source round trips for all 978 source selections. |
| Integrated project merge | [PR19](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/19), [`765292e7cc5b6827a1f5e6f1bdec4c96af8a6b6c`](https://github.com/caitlippitt/curriculum-at-unm-demo/commit/765292e7cc5b6827a1f5e6f1bdec4c96af8a6b6c) | Merged after the exact feature-head gate passed. |
| Main checks and publication | [Main CI 49143588344](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49143588344); [Pages 49143586798](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49143586798) | Both succeeded on merge commit `765292e7cc5b6827a1f5e6f1bdec4c96af8a6b6c`. |
| Live public verification | [Published Atlas](https://caitlippitt.github.io/curriculum-at-unm-demo/), December 13, 2026 | Verified default Albuquerque scope, Geography search and matching requirements, a 2026–2027 Design baseline with 120 credits, captured original source text dated 2026-12-09, current-program Collaborate context, Review continuity, all four history editions, zero iframes, and a retained project with Saved status after reload. |

The new checks are `tests/verify-project-store.cjs`, `tests/verify-catalog-integration.cjs`, `tests/verify-planning-integration.cjs` and `tests/verify-integration-browser.cjs`. They complement `tests/verify.cjs`, the existing `tests/verify-browser.cjs` journey, routing/connection/history checks and legacy saved-file coverage. The release workflow in `.github/workflows/public-checks.yml` sets `ATLAS_REQUIRE_BROWSER=1`; a missing browser is a failure there, not a successful browser test. Local runs without Chromium can verify model behavior but cannot establish DOM, routing, layout or session-recovery acceptance. The checked functional items are supported by the exact feature-head and main hosted runs; publication and live verification support the final release item. The extensive edited-project and fresh-profile round trips ran in hosted CI. The live check used the actual Geography catalog and project flow without adding fictional workbench or evidence notes.

## Design and Review simplification, December 14, 2026

Design defaults to Program map with visible Learning outcomes and Student pathway views. `design-workspace-app.js` controls the shared views and opens the existing degree editor for a selected course or requirement. Program-section assignments change only `programMap`, using persistent course identities; they do not move courses between terms or alter credits or requirement groups. The old `#view=mapping` route opens Learning outcomes in Design.

Review begins with the applicable process controls and the Kuali link. `proposal-guide-data.js`, `proposal-guide-model.js` and `proposal-guide-app.js` supply versioned, source-linked preparation guidance and original examples. The current live Kuali form is authoritative; the public guides do not establish a verified current required-field schema. `review.proposal.drafts` keeps responses and conditional options separate by proposal type. Original discussion notes remain under Planning notes and comparison.

The new model and browser gates exercise program sections, full elective inventory, source-aware roles, focused editing, per-type drafts, exact source preservation, legacy project migration, exports/reloads, keyboard controls, direct routes and phone layout. See `PROGRAM_MAP.md` and `REVIEW_GUIDANCE.md` for the specific contracts and sources.
