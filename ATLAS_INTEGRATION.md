# Atlas project integration

Status: in progress. This document is the implementation plan and release checklist, not a claim that the integration has shipped.

## Goal and starting point

Provide one continuous faculty workflow across Explore, Design, Collaborate, and Review, with the existing visual presentation retained. Use the 2026–2027 catalog as the common current baseline and 2023–2024 through 2026–2027 as the primary history series. A selected program, its source baseline, and the faculty's work should remain part of the same project as the user changes views or resumes a session.

Implementation branch: `integrate-atlas-project`. Starting published baseline: [PR18](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/18), commit `5ea080d74057f696f8ac4b31edb406e0762a0da7`. The preceding workflow simplification and program-connections experience remain the behavioral and visual baseline. Update the checkpoint section below as changes are verified.

## Data contract

| Area | Primary source and scope | Required behavior |
| --- | --- | --- |
| Current program selection | `program-directory-data.js`, 2026–2027 | Retain stable program identity, campus, academic affiliation, and catalog edition. Main and North Campus remain the default scope; branch campuses are selectable. |
| Current requirements | `workspace/public-requirements-full/` and its concentration index, 2026–2027 | Preserve full source fields, nested choices, credit rules, concentration associations, unresolved conditions, and source links. Opening requirements must provide a direct path into Design using this baseline. |
| Primary history | `history-inventory-data.js`, 2023–2024 through 2026–2027 | Keep the four editions explicit and preserve missing-coverage semantics. Reconstructed course counts remain distinct from reconciled program and concentration listings. |
| Current relationships | Current catalog-backed program and course-reference evidence | Distinguish required, optional/choice, concentration-specific, and prerequisite scope. A shared reference does not by itself establish a compulsory shared requirement, course equivalence, or student credit applicability. |
| Legacy evidence | `requirements-data.js`, `history-data.js`, and compatible legacy routes | Retain the historical pilot with its own edition and coverage. It must not silently supply a current-catalog view or replace the current project baseline. |

Use published source metadata and the maintained public projections. Keep unpublished proposals, raw restricted institutional exports, and private recovery material outside the public repository. Historical comparison is contextual evidence; changing a history filter must not silently change a project's current baseline.

## One project and one recovery path

The main shell should own a versioned project record. Existing degree, mapping, rotation, evidence, and review models can remain responsible for their own validation, with adapters that synchronize their records into that project. Preserve an unchanged source baseline separately from faculty-authored proposals.

The project should carry program and catalog context, the baseline, degree-design work, learning alignment, rotation and resource assumptions, collaboration notes or selections, evidence and review work, and enough route context to resume meaningfully. View changes must not create unrelated copies or reset an existing record. Adopting a different baseline must be an explicit action that preserves or clearly resolves existing work.

Autosave and resume must survive ordinary navigation, reload, and a new browser session using the same storage. Persist validated project data and a schema version; a failed write must not be reported as saved. Restore validation must be atomic: an invalid or unsupported import leaves the current project intact. Preserve existing readable exports and legacy import compatibility where supported, while providing one editable export that restores the complete project.

## Implementation sequence

1. Establish the shared project schema, validation, persistence, migrations, and import/export contract. Keep existing source models and saved records compatible.
2. Join program selection and current requirements to the main shell. Preserve existing program and connection deep links, browser Back/Forward, and explicit official-catalog links.
3. Connect Design to the chosen current baseline without flattening optional or concentration-specific rules. Retain source text and unresolved conditions that cannot yet be evaluated.
4. Connect learning alignment, rotation/resources, collaboration, and Review to the same project. Use native internal navigation and retain each view's state.
5. Ensure primary history and current relationship views use their declared catalog layers. Keep legacy evidence available with its original scope and labels.
6. Run the acceptance workflow, fix failures, record the verified checkpoint, and release only after required CI and browser gates pass. Verify the deployed entry points after publication.

## Acceptance checklist

- [ ] A program selected from the 2026–2027 directory opens its matching full requirements within the native interface and can become the Design baseline.
- [ ] Program identity, edition, source fields, nested choices, and unresolved conditions remain identifiable after that handoff.
- [ ] Required, optional, concentration-specific, and prerequisite references remain distinguishable in current relationship evidence and imported baselines.
- [ ] A meaningful draft survives Explore → requirements → Design → Collaborate → an actual related-program selection → Review → Design, including exact Back/Forward routes.
- [ ] Learning outcomes, assessment artifacts, rotation/resource assumptions, consultation work, and review notes remain attached to the same project across their views.
- [ ] Autosave is verified by reloading after edits and reopening in a fresh browser session using the saved profile. The active project and meaningful context resume without manual reconstruction.
- [ ] One project export restores the same semantic records in an isolated, empty browser profile. Existing supported saved-file formats still import or migrate correctly.
- [ ] Malformed, unsupported, or cancelled restore leaves the current project and its saved copy unchanged. A simulated storage failure does not produce a false saved confirmation.
- [ ] The primary history view exposes all four editions from 2023–2024 through 2026–2027; missing coverage is not shown as zero. Historical browsing does not change the current Design baseline implicitly.
- [ ] Current relationship views use 2026–2027 evidence; legacy pilot views retain their historical edition and cannot masquerade as current requirements.
- [ ] Existing visual maps, accessible controls, keyboard selection, source details, compact panels, and phone layout remain usable without horizontal overflow.
- [ ] Required model/data, route, compatibility, saved-project, and real-browser checks pass, followed by a verified deployment and live entry-point check.

## Checkpoints and test pointers

Record each durable checkpoint with its commit, implemented scope, commands/results, and remaining work. Commit and push meaningful increments to the integration branch; an uncommitted local state is not a durable recovery checkpoint. Do not mark an acceptance item complete solely because its implementation exists.

| Checkpoint | Reference | Status |
| --- | --- | --- |
| Published baseline | PR18 / `5ea080d74057f696f8ac4b31edb406e0762a0da7` | Published before this integration |
| Integration plan and documentation | This file; `HISTORY.md`; `REQUIREMENTS.md` | Prepared; implementation and acceptance results to be recorded |
| Integrated project release | Add verified PR, commit, CI, and deployment links here | In progress |

Existing checks to extend include `tests/verify.cjs`, `tests/verify-browser.cjs`, `tests/verify-workspace-routing.cjs`, `tests/verify-program-connections.cjs`, and `tests/verify-historical-inventory.cjs`. Keep the legacy pilot tests as compatibility coverage. New acceptance tests should exercise actual user transitions and persisted data, including browser restart and a complete project round trip, rather than only matching implementation strings.
