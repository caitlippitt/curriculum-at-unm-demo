# Curriculum Atlas at UNM

*Mapping pathways, connections, and possibilities.*

Independent faculty-facing workspace for prospective curricular planning, learning alignment, cross-unit coordination and review. CEDAR remains the preferred resource for existing curriculum interpretation, institutional analytics, mapping maintenance and observed pathways. Atlas supports the decisions and working artifacts that follow those inquiries. See [CEDAR compatibility and product boundaries](CEDAR_COMPATIBILITY.md) for the development scope and evidence contract. Official institutional processes retain their authority. No restricted institutional exports are included.

## Four faculty work areas

The main navigation is Home, Explore, Design, Collaborate and Review. Design opens the degree workspace directly inside Atlas, retaining the draft while moving between these areas. Review opens the approval-process navigator directly. Resources and About are available from the footer. Earlier worksheets remain under Resources for saved-file compatibility; they are optional and are not additional steps for faculty to complete.

1. **Explore UNM's Curricular Landscape**

   Understand the breadth, structure, relationships and evolution of our collective curriculum.

   Academic offerings · Historical changes · Disciplinary relationships · Shared requirements

2. **Design & Strengthen Your Unit's Curriculum**

   Work on degree requirements and pathways in one workspace, with compact course and requirement summaries and additional settings available when needed.

   Curricular mapping · Learning outcomes · Program design · Degree sequencing

3. **Build Cross-Unit Partnerships & Coordinate Curricular Change**

   Translate curricular connections into opportunities for collaboration, identify affected academic units and engage colleagues in curricular development.

   Interdisciplinary opportunities · Impact assessment · Cross-unit consultation · Shared pathways

4. **Navigate UNM's Curricular Review Process**

   Use the approval-process navigator and official Kuali and Registrar guidance.

   Proposal development · Review expectations · Approval pathways · Shared governance

Resources & Evidence and About & Acknowledgments connect these pathways to CEDAR and institutional sources. Historical and incomplete coverage is explicitly labeled. See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for credit, citation and license notes.

## Data scope and curricular hierarchy

- Current 2026–2027 public catalog inventory: 598 parent program, credential and pathway records (163 undergraduate degrees, 143 graduate/professional and education specialist records, 125 minors, 122 certificates, 45 shared-credit/dual-degree pathways), two university-wide requirement frameworks, and 378 nested concentration records.
- Concentrations, tracks, specializations and emphases are child records, not independently awarded credentials. The public hierarchy associates every concentration with its unique published parent using campus, title and catalog identity. All 978 underlying identities are retained. Parent-only composition, counts, filters and profiles must never add concentrations or university-wide requirement frameworks to credential totals.
- Five published campus catalogs are represented. The historic 439-source-listing compilation in catalog-data.js is preserved for legacy evidence and attribution; it is not the current directory. The public catalog includes linked published program requirement fields; no restricted institutional exports, student records, unpublished proposals or personal working records are included.
- The official University Catalog and Degree Roadmaps retain authority. Published identity counts do not establish active status, enrollment, admission availability or institutional program totals. Course inventories and historical requirement pilots retain their stated source and coverage limits.

## Development

Open index.html via a static local server or GitHub Pages. catalog-data.js stores the versioned source listings; catalog-app.js implements navigation, search, filtering, grouping and comparison; styles.css supplies responsive styling. Run node --check catalog-app.js and node tests/verify.cjs. Public releases are separate from the private development application and do not modify institutional datasets.

The `degree-workspace` fragment is shared between `degree-design.html` and the Design hub in `index.html`; keep these copies identical when changing its markup. Both use the same degree controller and unchanged saved-record schema. The legacy `#view=navigator` route resolves to Review, so existing approval-process links continue to work without a second page.

## Attribution

The design and implementation strategy of Fred Gibbs and the CEDAR project contributors informed this complementary independent resource. Acknowledgments and the applicable CEDAR MIT license notice are retained on the Sources & Methods page. Original project licensing is pending.

## Historical curriculum

See [historical methodology](HISTORY.md) and `history.html`. The reconciled public program and concentration inventories cover 2023–2024 through 2026–2027. Course totals are reconstructed and provisional. The earlier central-summary pilot (2021–2022 and 2022–2023) remains separately available with its narrower scope.

## Curriculum landscape

The homepage interactive visual atlas includes a proportional credential/academic-area treemap, campus composition with count/percentage modes, four-year parent-record trends, a shared-credit/dual-degree pathway explorer and a named-course reference matrix. Concentrations remain nested within parent records. The course-reference projection is generated exclusively from the checked-in public structured requirement shards; regenerate with `node scripts/build-visual-connections.cjs`, and use `--check` for exact source parity. Shared codes are named references, not a mandatory-course or curricular-equivalence determination. 

See [visualization methodology and standards](VISUALIZATION.md) and `landscape.html` for interactive portfolio counts, mapped academic-unit profiles, title-based topic matrix and evidence-based unit comparisons. Current listing counts and historical summary counts have different scopes.

## Course relationships

The [Curricular connections map](index.html#view=collaboration) shows a selected program and a small set of related programs. Geography includes five sourced disciplinary connections plus the B.A./B.S. relationship; other programs can be explored through captured named-course references. Selecting a connection reveals its basis, curriculum comparison questions and sources. See [connection coverage and methodology](PROGRAM_CONNECTIONS.md).

See [requirement comparison methodology](REQUIREMENTS.md) and `requirements.html`. The historical catalog pilot compares exact compulsory course codes and distinguishes elective choice rules and scope. It is not current advising or a whole-degree comparison. [Department affiliation reconciliation](AFFILIATIONS.md) records additional source-backed mappings.

### Cross-unit course use
The expanded historical pilot contains 23 program versions across ten academic departments. The new course-use view counts distinct units and program versions requiring each captured code, with source-linked evidence. Counts are not enrollment or course ownership.

## Course-change consultation pilot

The academic-unit profile's course-change evidence lookup now connects the historical required-course index with selected, explicitly dated Geography prerequisite rules and a separately dated General Education list. Its checklist supports cross-unit consultation rather than approval decisions. See [UNIT_PROFILES.md](UNIT_PROFILES.md) for scope and limitations.

## Guide Your Department Through Curricular Redesign

Area 02 includes a ten-stage interactive faculty planning worksheet with discussion prompts, suggested deliverables, evidence links, self-reported status and a locally generated Markdown working brief. It is informed by faculty curricular redesign experience, including Escalera discussions, but is independent guidance, not an official Escalera or UNM template. Entries are held only in the page and cleared on refresh. See [DESIGN_WORKBENCH.md](DESIGN_WORKBENCH.md).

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

The evidence worksheet includes seven sections, from identifying the curricular question through planning evaluation and continuous improvement. Eight core evidence-context fields are checked for completeness, not for evidence quality. The course impact tool remains a partial historical pilot. Confirm current requirements and official approval procedures with institutional sources.

## Map Courses to Program Learning Outcomes

The [faculty curriculum mapping tool](curriculum-map.html) supports course-to-outcome alignment, separates required and elective coverage, records candidate assessment artifacts, and exports an editable JSON working copy or a CSV matrix. See [methods and limitations](CURRICULUM_MAPPING.md). All entries are locally authored and unsaved until exported; this tool complements CEDAR rather than duplicating its degree or student pathway analyses.

## Evaluate Course Rotation & Instructional Feasibility

The [rotation and feasibility planner](rotation-feasibility.html) checks a faculty-authored pathway against an explicitly entered course rotation, prerequisite timing, student credit loads, section and seat assumptions, and aggregate instructional resource pools over four, six or eight regular terms. Known conflicts are distinguished from unresolved information. Users can save editable JSON scenarios and export rotation and findings CSVs. See [methods and limitations](ROTATION_FEASIBILITY.md). The planner does not estimate institutional course demand or certify degree feasibility; consult CEDAR and official institutional sources for underlying evidence.

## Design Degree Requirements & Evaluate Student Pathways

The [degree-design worksheet](degree-design.html) supports prospective requirement groups, unique credit accounting, prior-credit and planned-term scenarios, upper-division review and baseline comparison. It exports selected named courses as validated starter files for the rotation and learning alignment tools. See [methods and limitations](DEGREE_DESIGN.md). User-entered requirements are not an institutional degree audit; consult CEDAR and official catalog and advising sources for existing pathways and evidence.

## Prepare a Planning Summary

The [Planning summary](project-review.html) starts with the change faculty are considering, its rationale, the decisions needed and the next steps. No files are required. Saved work from the faculty workbench, evidence note, degree design, curriculum mapping and rotation tools can be included when useful. Download a concise discussion summary, a separate detailed record, or an editable project that preserves the notes and optional source records. Earlier saved projects remain compatible. Checks on included records retain their source context and model limitations; this is a local planning aid, not an official proposal or approval determination. See [methods and file compatibility](PROJECT_REVIEW.md).

## Faculty usability pilot

The [faculty pilot](faculty-pilot.html) is a 35-minute guided exercise using two clearly fictional, restorable project bundles. The [facilitation guide](FACULTY_PILOT.md) documents expected findings and a proposed feedback process. No participant feedback or institutional data is collected by the site; no participant testing has yet occurred.

## Public program requirements (2026–2027)

The public workspace displays the complete available catalog-facing fields from the December 9, 2026 matched catalog snapshot: 978 program and concentration records, 3,695 field occurrences, 3,884 field values and 30,715 line references. Descriptions are present in 969 records; 23 records lack course-selection rule text. All thirteen catalog-facing field types are retained, including admissions, descriptions, graduation, credits, concentration flags, and selection rules. Source wording and nested groups are preserved; course titles and readable credit labels are rendered, and all 378 concentrations are indexed to their parent program identities. Catalog markup is parsed inertly and recreated using a restricted element allowlist. Workflow fields, private exports and unpublished proposal records are excluded. The source was redacted before transfer. This snapshot has not been independently verified against every live catalog entry. The earlier filtered projection remains available for cached clients; the private v4 archive and encrypted workspace persistence are unchanged.
