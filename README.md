# Curriculum Atlas at UNM

*Mapping connections, pathways and possibilities.*

Independent faculty-facing workspace for prospective curricular planning, learning alignment, cross-unit coordination and review. CEDAR remains the preferred resource for existing curriculum interpretation, institutional analytics, mapping maintenance and observed pathways. Atlas supports the decisions and working artifacts that follow those inquiries. See [CEDAR compatibility and product boundaries](CEDAR_COMPATIBILITY.md) for the development scope and evidence contract. Official institutional processes retain their authority. No restricted institutional exports are included.

## Four pathways through the resource

1. **Explore UNM's Curricular Landscape**

   Understand the breadth, structure, relationships and evolution of our collective curriculum.

   Academic offerings · Historical changes · Disciplinary relationships · Shared requirements

2. **Design & Strengthen Your Unit's Curriculum**

   Develop intentional, evidence-informed curricula that support disciplinary learning, meaningful degree pathways and student success.

   Curricular mapping · Learning outcomes · Program design · Degree sequencing

3. **Build Cross-Unit Partnerships & Coordinate Curricular Change**

   Translate curricular connections into opportunities for collaboration, identify affected academic units and engage colleagues in curricular development.

   Interdisciplinary opportunities · Impact assessment · Cross-unit consultation · Shared pathways

4. **Navigate UNM's Curricular Review Process**

   Understand institutional expectations, develop effective proposals and participate in an informed and transparent curricular review process.

   Proposal development · Review expectations · Approval pathways · Shared governance

Resources & Evidence and About & Acknowledgments connect these pathways to CEDAR and institutional sources. Historical and incomplete coverage is explicitly labeled. See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for credit, citation and license notes.

## Data scope

- The current public program directory uses the 2026–2027 catalog inventory (source date December 9, 2026): 600 published program/credential records and 378 embedded concentration records, or 978 directory entries in total. The 600 include 163 undergraduate degrees, 143 graduate/professional degrees and education specialist records, 125 minors, 122 certificates, 45 shared-credit/dual-degree pathways and two university-wide requirement records. These are catalog observations, not an institutional count of active credentials or admissions availability.
- All five published campus catalogs are included by default. Main + North Campus has 461 program records and 369 concentrations; Gallup has 40 and zero, Los Alamos 27 and five, Taos 32 and four, and Valencia 40 and zero, respectively. Campus filters narrow the directory. The 2026–2027 directory and historical inventory agree on all 978 campus, title and parent identities, including the Main + North Campus catalog identifiers.
- `program-directory-data.js` supplies the current directory; `catalog-data.js` retains the earlier 439 source-listing pilot for legacy source-linked tools. These are different datasets and must not be combined or treated as equivalent counts. Course-level inventories remain reconstructed and provisional; see [historical methodology](HISTORY.md).
- The public directory includes published titles, awards, recorded academic affiliations and source links. Main + North Campus entries link to their published program or parent catalog pages; branch records link to their campus catalogs. The full editable workspace requires the user's existing local archive or saved workspace. No private requirement text, raw institutional exports, unpublished proposals or personal working records are included in the public release.
- The official UNM Catalog and Degree Roadmaps remain authoritative. Planning examples are illustrative. Local planning records may be imported or exported by supported tools; they do not submit proposals or change institutional records.

## Development

Open index.html via a static local server or GitHub Pages. catalog-data.js stores the versioned source listings; catalog-app.js implements navigation, search, filtering, grouping and comparison; styles.css supplies responsive styling. Run node --check catalog-app.js and node tests/verify.cjs. Public releases are separate from the private development application and do not modify institutional datasets.

## Attribution

The design and implementation strategy of Fred Gibbs and the CEDAR project contributors informed this complementary independent resource. Acknowledgments and the applicable CEDAR MIT license notice are retained on the Sources & Methods page. Original project licensing is pending.

## Historical curriculum

See [historical methodology](HISTORY.md) and `history.html` for the reconciled program and concentration inventories for 2023–2024 through 2026–2027 across five campus catalogs. Course counts are provisional. The earlier central-summary comparison (2021–2022 and 2022–2023) remains at `history-summary.html`; its narrower counts must not be mixed with the later inventory.

## Curriculum landscape

See [visualization methodology and standards](VISUALIZATION.md) and `landscape.html` for interactive portfolio counts, mapped academic-unit profiles, title-based topic matrix and evidence-based unit comparisons. Current listing counts and historical summary counts have different scopes.

## Course relationships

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

## Assemble a Curricular Design & Review Brief

The [integrated project-review workspace](project-review.html) accepts saved faculty and evidence notes, degree scenarios or baseline/proposal comparisons, learning maps and rotation scenarios. It uses the originating model validators to preserve typed records, distinguishes missing evidence from modeled conflicts, and flags differences in source degree context, course roles, selected identities and rotation assumptions. Download a consolidated text brief or a restorable JSON project bundle, and retrieve individual records to continue working in the source tools. All records remain local; this workspace is not a readiness score, institutional report or submission system. See [methods and boundaries](PROJECT_REVIEW.md).

## Faculty usability pilot

The [faculty pilot](faculty-pilot.html) is a 35-minute guided exercise using two clearly fictional, restorable project bundles. The [facilitation guide](FACULTY_PILOT.md) documents expected findings and a proposed feedback process. No participant feedback or institutional data is collected by the site; no participant testing has yet occurred.
