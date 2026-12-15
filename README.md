# Curriculum Atlas at UNM

*Mapping pathways, connections, and possibilities.*

Independent faculty-facing workspace for prospective curricular planning, learning alignment, cross-unit coordination and review. CEDAR remains the preferred resource for existing curriculum interpretation, institutional analytics, mapping maintenance and observed pathways. Atlas supports the decisions and working artifacts that follow those inquiries. See [CEDAR compatibility and product boundaries](CEDAR_COMPATIBILITY.md) for the development scope and evidence contract. Official institutional processes retain their authority. No restricted institutional exports are included.

## Five connected views

The main navigation remains **Home, Explore, Design, Collaborate and Review**. The interface release `20261214-connected-atlas-1` refines these existing views without changing saved-project schemas, official source authority, or approval routing.

- **Home** opens with *The curriculum we share*, the published six-category credential composition, an academic-area view with documented Arts & Sciences divisions, and concise campus/history comparisons. The bar lengths communicate the number of directly affiliated parent catalog listings, not student enrollments or program quality.
- **Explore** offers distinct program/department search and exact course-code lookup. Course results link to published programs and qualify required, choice, elective, concentration-dependent, and unresolved references. Academic-area hierarchy, selected scope breadcrumbs, sort order, program list and clear filters remain accessible in the same view.
- **Design** retains Program map, Learning outcomes and Student pathway as three perspectives on one working curriculum. The selected curriculum, source/baseline basis, and browser save status appear near the heading while full download/open controls remain at the bottom. The teaching examples and the editable outcome matrix preserve faculty authorship and source distinctions.
- **Collaborate** uses one source-backed college/division/unit/program organization and an exact course-reference comparison matrix. The panel explains what a number does and does not establish. Potential connections from similar catalog wording remain separate from documented course references and formal shared-credit or dual-degree programs.
- **Review** retains its three-part proposal preparation workflow and adds a compact readiness summary that distinguishes the recorded working draft, baseline, learning outcomes, consultation and unresolved source conditions. Kuali and official reviewers remain authoritative.

The five views use native navigation and existing validated project data. Project status and source caveats are displayed where they matter without introducing an unrelated dashboard. **Academic-unit profiles**, curriculum history and other supporting tools remain available through Explore and related links, with the documented Arts & Sciences division hierarchy cross-referenced rather than duplicated as an independent attribution system.

About and help remains the supporting footer destination. The approved acknowledgments remain unchanged. The official catalog, faculty-authored scenario, recorded evidence and proposal preparation drafts retain distinct statuses. For detailed architecture and source boundaries, see [Atlas project integration](ATLAS_INTEGRATION.md) and [CEDAR compatibility](CEDAR_COMPATIBILITY.md).

## Safe text editing preview

For faculty-owner editorial work, open the published Atlas homepage with the explicit query `?copyEdit=1#view=home`. This activates **Text editing preview**, highlights a strict list of approved text-only headings and introductions, and provides a small accessible text editor for the selected passage. Visitors to the usual site URL do not see the editor. This is a convenience feature, **not an authenticated administrator account**: anyone who knows the special URL can open their own local editor, but cannot change the public GitHub Pages site or another person's work.

- Only listed text passages can be edited. Navigation, link targets, academic catalog identities, HTML elements, visual data, program requirements, JavaScript behavior, official guidance and citations are intentionally excluded.
- Select highlighted text (or use keyboard focus and Enter/Space), revise the wording in the panel and save. A preview appears in the current browser and is stored locally under `unm-atlas-site-copy-edits-v1`, separately from the curriculum-project save key.
- **Download text edits** exports a portable `atlas-text-edits.json` file containing approved field keys, baseline wording, and proposed replacements. **Import edits** restores one of these files to another local preview. **Restore all** clears the local editorial draft without touching the curriculum project.
- The public site does **not** update when someone edits text in this preview. Publishing requires comparing the exported edits against the current source, validating that the field keys and source text still match, then committing the approved text changes through GitHub and completing the normal site checks and deployment.
- Clearing browser data may remove the private preview. Download the JSON file before moving to another computer. Do not include student information or restricted proposal content in public copy.

The preview is intentionally separate from the curriculum Design/Review authoring system. It does not authenticate users or authorize changes to the GitHub repository.

## One project, browser saving and portable files

At the bottom of Design and Review, one shared project panel identifies the active curriculum and reports its save status. Download project, Open saved project, and Published curriculum are available there. Project details holds the title and new-project action. The panel moves between the two pages without duplicating controls or saved state. Existing program-selection and blank-map actions remain beside the Design visuals. Other pages remain connected to the same saved project. Validated edits save automatically to this site's `localStorage` in the current browser profile. Moving between native views does not require separate file handoffs, and the saved project can resume after reload using that browser storage. A failed or conflicting save still displays an alert with a link directly to the project controls for resolution. Competing tabs require a deliberate choice of the saved or open version; Atlas does not silently merge concurrent work.

This is a project shared across views, not a cloud-synced account or multiuser editing service. Browser profiles, devices and site origins have separate local storage, and clearing site data removes that local saved copy. **Download project** creates one restorable JSON file containing the baseline, degree draft, editable program sections, outcome mapping, rotation/resources, workbench and evidence records, connection context, source provenance, review notes and separate proposal drafts for each proposal type. Use **Open saved project** to reopen it or move work to another browser. A malformed or unsupported import is rejected before replacement.

The selected program and concentration's original published records travel with the project as well: full public fields and structured rows are retained with the snapshot date and catalog edition. Design's **Saved published requirements** disclosure reads that captured source separately from the converted baseline and the faculty's draft. The project therefore carries the source wording needed to revisit unresolved conditions after a file round trip.

Earlier supported degree, comparison, mapping, rotation, workbench, evidence and planning-summary JSON files remain importable. Legacy freeform notes inside supported project records remain visible and editable. Imported worksheet content is not automatically assigned a published catalog identity. Optional worksheet JSON, CSV, Markdown and text downloads remain available for specific uses; the complete project file is the continuing record across all views. See [project architecture and compatibility](ATLAS_INTEGRATION.md).

## Data scope and curricular hierarchy

- The common current source is the **2026–2027 public catalog snapshot captured December 9, 2026**. This is a captured source, not a live catalog feed. Primary history covers **2023–2024 through 2026–2027**; browsing an earlier edition does not replace the active current baseline.
- Current 2026–2027 public catalog inventory: 598 parent program, credential and pathway records (163 undergraduate degrees, 143 graduate/professional and education specialist records, 125 minors, 122 certificates, 45 shared-credit/dual-degree pathways), two university-wide requirement frameworks, and 378 nested concentration records.
- Concentrations, tracks, specializations and emphases are child records, not independently awarded credentials. The public hierarchy associates every concentration with its unique published parent using campus, title and catalog identity. All 978 underlying identities are retained. Parent-only composition, counts, filters and profiles must never add concentrations or university-wide requirement frameworks to credential totals.
- Five published campus catalogs are represented. The historic 439-source-listing compilation in catalog-data.js is preserved for legacy evidence and attribution; it is not the current directory. The public catalog includes linked published program requirement fields; no restricted institutional exports, student records, unpublished proposals or personal working records are included.
- The official University Catalog and Degree Roadmaps retain authority. Published identity counts do not establish active status, enrollment, admission availability or institutional program totals. Course inventories and historical requirement pilots retain their stated source and coverage limits.

## Development

Serve `index.html` through a static local server or GitHub Pages. `catalog-app.js` supplies the directory and main view behavior; `atlas-integration.js` mounts supporting native views and connects their project state. `atlas-project-model.js` validates the version 2 record and migrates complete version 1 projects without changing existing records; `atlas-project-store.js` owns browser persistence and conflict handling. `atlas-tool-project.js` binds worksheet controls without rebuilding a focused field on each edit. `atlas-catalog-model.js` and `atlas-catalog.js` connect current requirements to Design, while `atlas-planning-model.js` refreshes the full curriculum into learning mapping and the selected student pathway into rotation without discarding authored learning evidence or resource assumptions. Public catalog sources are read-only.

The native `degree-workspace` in `index.html` and the explicit standalone `degree-design.html` share control IDs, the degree controller and compatible saved-record schemas. Their presentation differs deliberately: the native view groups settings, duplicate tables and worksheet files in optional disclosures. Preserve control identity and functionality when changing either surface. `atlas-native-copy.js` applies saved-project wording to native tools while retaining standalone compatibility wording.

Run `node tests/verify.cjs` for the model/data/compatibility suite and existing browser journey, and `node tests/verify-integration-browser.cjs` for the native project journey. The required CI workflow sets `ATLAS_REQUIRE_BROWSER=1`; a local browser skip is not browser verification. The focused project/store, current-catalog and planning synchronization checks can also be run independently. See [the integration checklist](ATLAS_INTEGRATION.md) for exact release checkpoints and verified acceptance evidence.

### Compatible routes

The legacy `#view=navigator` route resolves to Review; `#view=workspace` resolves to Explore. Bare `/workspace/` and `/workspace/index.html` now enter Explore at the repository root, without creating an iframe. Previously shared worksheet filenames route into the corresponding native view; older `workspace/index.html#program=...` links open the matching native requirements record. Section anchors retain section context. `?standalone=1` explicitly opens the earlier worksheet surface for compatibility, where its original explicit-save behavior still applies. Official catalog and institutional-system links remain external. Navigation, related-program exploration and historical filtering preserve the active project's source baseline unless the user explicitly starts another baseline.

## Attribution

The design and implementation strategy of Fred Gibbs and the CEDAR project contributors informed this complementary independent resource. Acknowledgments and the applicable CEDAR MIT license notice are retained on the Sources & Methods page. Original project licensing is pending.

## Historical curriculum

See [historical methodology](HISTORY.md) and [Curriculum over time](index.html#view=history). The reconciled public program and concentration inventories cover 2023–2024 through 2026–2027. Course totals are reconstructed and provisional; an unavailable observation is not zero. The earlier central-summary pilot (2021–2022 and 2022–2023) remains separately available with its narrower scope. Historical browsing provides context without changing the current Design baseline.

## Curriculum landscape

Home opens with the proportional credential treemap; its Academic area control opens the complete academic portfolio. The closed additional-landscape section retains campus composition with count/percentage modes and a shared-credit/dual-degree pathway explorer. Four-year parent-record trends appear at the bottom of Home; the named-course reference matrix opens Collaborate. Concentrations remain nested within parent records. The course-reference projection is generated exclusively from the checked-in public structured requirement shards; regenerate with `node scripts/build-visual-connections.cjs`, and use `--check` for exact source parity. Shared codes are named references, not a mandatory-course or curricular-equivalence determination.

See [visualization methodology and standards](VISUALIZATION.md) and `landscape.html` for interactive portfolio counts, mapped academic-unit profiles, title-based topic matrix and evidence-based unit comparisons. Current listing counts and historical summary counts have different scopes.

## Course relationships

The [Curricular connections explorer](index.html#view=collaboration) applies one documented method to every parent program, concentration and recorded unit. Exact course references retain required, specified-choice, elective, General Education, supporting-course and unresolved context. Program descriptions supply a separate TF-IDF/cosine text comparison with source excerpts. Eight distinct external units appear initially when supported; users can expand all results and inspect the programs responsible. The combined ordering alternates size-normalized course overlap with qualified language matches. No Geography-specific authored links influence ranking. See [connection coverage and methodology](PROGRAM_CONNECTIONS.md).

`connection-evidence-data.js` is derived exclusively from the current structured and full published requirement shards. Regenerate with `node scripts/build-connection-evidence.cjs`; `--check` verifies exact parity. `connection-evidence-model.js` conservatively classifies source rules; `connection-analysis-model.js` implements scope, role-aware comparison, normalized overlap and text analysis. Unknown roles remain visible. Catalog descriptions represent published intended curricula; these discovery measures are not academic equivalence, student progression or faculty-validation findings.

The native [current course-reference comparison](index.html#view=comparison) uses the 2026–2027 source layer. References can be required, optional, part of a choice, or specific to a concentration; a shared code alone does not establish a compulsory shared requirement, equivalence or applicable student credit. Open the linked published requirements to inspect the source rule. See [requirement comparison methodology](REQUIREMENTS.md). The earlier catalog pilot remains separately scoped to its historical editions, and [department affiliation reconciliation](AFFILIATIONS.md) records source-backed mappings.

### Cross-unit course use
The earlier historical pilot contains 23 program versions across ten academic departments. Its course-use index counts distinct units and program versions requiring each captured code, with source-linked evidence. Those historical counts are not current curriculum totals, enrollment or course ownership, and they do not supply the native current comparison.

## Course-change consultation and historical evidence

The native academic-unit profile and course-impact lookup use current captured course references, including optional and concentration-specific mentions. Their evidence points faculty to the applicable published requirements and potentially affected units; it does not infer enrollment, ownership or formal approval. Temporary checklist marks are discussion prompts. Record consultation and decisions in Review to retain them with the project. The earlier historical pilot, selected dated Geography prerequisite rules and separately dated General Education evidence remain scoped compatibility material. See [UNIT_PROFILES.md](UNIT_PROFILES.md) for the underlying methods and limitations.

## Guide Your Department Through Curricular Redesign

The native [redesign workbench](index.html#view=workbench) includes ten planning stages, discussion prompts, suggested deliverables, evidence links, self-reported status and a focused faculty-session record. Its notes are part of the active saved project; a Markdown brief is an optional readable export. It is informed by faculty curricular redesign experience, including Escalera discussions, but remains independent guidance rather than an official template. The earlier standalone worksheet remains available for compatible working files. See [DESIGN_WORKBENCH.md](DESIGN_WORKBENCH.md) for its prompts and methods.

## Task-oriented resources

The four approved areas remain the primary navigation. Individual resource titles identify the academic work users can accomplish; filenames and view routes remain stable.

- [Use CEDAR to Inform Curricular Planning & Review](evidence-guide.html)
- [Document the Evidence and Rationale for Curricular Change](evidence-note.html)
- [Guide Your Department Through Curricular Redesign](design-workbench.html)
- [Explore Your Department's Curriculum & Academic Offerings](unit-profiles.html)
- [Identify Programs & Courses Affected by Curricular Changes](unit-profiles.html#courseImpact)
- [Explore Shared Course Requirements Across Academic Programs](requirements.html)
- [Examine How UNM's Curriculum Has Evolved](history.html)
- [Identify the Appropriate Curricular Approval Process](index.html#view=navigator)
- [Develop Effective Curricular Proposals in Kuali](index.html#view=examples)

The native evidence worksheet includes seven sections, from identifying the curricular question through planning evaluation and continuous improvement. Eight core evidence-context fields are checked for completeness, not for evidence quality. Its record is saved with the project. Current relationship views and separately labeled historical pilots retain different scopes. Confirm requirement interpretation and official approval procedures with institutional sources.

## Map Courses to Program Learning Outcomes

The native [learning alignment view](index.html#view=mapping) supports course-to-outcome alignment, distinguishes required and elective coverage, and records candidate assessment artifacts. It refreshes every named course from the active Design inventory, including unselected electives, while preserving authored learning outcomes and mapping evidence. Required and optional coverage remain distinct from sample student placements. Course roles start from working requirement groups or matched catalog evidence; conditional and unresolved roles require faculty review. These records save with the project. Optional worksheet JSON and CSV matrix exports remain available. See [methods and limitations](CURRICULUM_MAPPING.md). Faculty must review course roles, source conditions and assessment judgments; named candidates are not automatically universal requirements.

## Evaluate Course Rotation & Instructional Feasibility

The native [rotation and resources view](index.html#view=rotation) checks an authored pathway against course rotation, prerequisite timing, student credit loads, section/seat assumptions and aggregate resource pools in up to 16 ordered planning slots. Slots may use regular terms or explicit custom labels. Degree course projections refresh without discarding authored resource assumptions; unsafe horizon or identity changes are flagged for review. Known conflicts remain distinct from unresolved information. The scenario saves with the project, with optional JSON and rotation/findings CSV exports. See [methods and limitations](ROTATION_FEASIBILITY.md). The planner does not estimate institutional demand or certify degree feasibility.

## Design Degree Requirements & Evaluate Student Pathways

The native [Design workspace](index.html#view=plan) opens a starting draft from the selected current requirements and retains its baseline separately from faculty edits. It supports prospective requirement groups, unique credit accounting, prior-credit and planned-term scenarios, upper-division review and baseline comparison. Design opens to Program map, with visible Learning outcomes and Student pathway tabs. The adaptable map has editable sections, plain-language requirement rules and one shared course editor. Learning outcomes uses the full named inventory; Student pathway and rotation use the selected courses. No starter-file handoff is required inside Atlas. See [program structure mapping](PROGRAM_MAP.md). Existing starter files remain optional compatibility exports. Source wording and unresolved conditions remain available when a requirement cannot be represented by the supported model; optional, concentration-specific and prerequisite references are not flattened into universal requirements. See [methods and limitations](DEGREE_DESIGN.md). Neither the converted starting draft nor authored changes constitute an institutional degree audit.

## Prepare a Planning Summary

The native [Review area](index.html#view=reviewers) begins with the proposal type and relevant process guidance. Three preparation groups provide a question selector and previous/next question controls. One response, its concise guidance and one example are visible at a time; extended help stays closed. Published field guidance, suggested detail and illustrative examples remain available beside the draft response. Proposal-type drafts persist independently. Preview, copy and download prepare text for Kuali; Atlas does not submit proposals. Planning notes and baseline comparison remain in a secondary disclosure. See [proposal guidance and source scope](REVIEW_GUIDANCE.md). The same project already carries the workbench, evidence, mapping and rotation records; no separate files are required to connect them. Download a readable planning summary when useful and use Download project for the full editable record. Earlier planning-summary projects remain importable. This is a planning aid, not a submitted proposal or approval determination. See [methods and legacy file compatibility](PROJECT_REVIEW.md).

## Faculty usability pilot

The [faculty pilot](faculty-pilot.html) is a 35-minute guided exercise using two clearly fictional, restorable project bundles. The [facilitation guide](FACULTY_PILOT.md) documents expected findings and a proposed feedback process. No participant feedback or institutional data is collected by the site; no participant testing has yet occurred.

## Public program requirements (2026–2027)

The native published-requirements view displays the complete available catalog-facing fields from the December 9, 2026 matched snapshot: 978 program and concentration records, 3,695 field occurrences, 3,884 field values and 30,715 line references. Descriptions are present in 969 records; 23 records lack course-selection rule text. All thirteen catalog-facing field types are retained, including admissions, descriptions, graduation, credits, concentration flags and selection rules. Source wording and nested groups are preserved; course titles and readable credit labels are rendered, and all 378 concentrations are indexed to their parent program identities. Catalog markup is parsed inertly and recreated using a restricted element allowlist. Only the maintained public projection is used by this application. The snapshot has not been independently verified against every live catalog entry, and source availability does not imply that every narrative rule is machine-evaluated. The earlier filtered projection remains available for cached clients and compatible public links.
