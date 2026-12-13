# Curriculum Atlas at UNM

*Mapping pathways, connections, and possibilities.*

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

- Reviewed December 10, 2026. Source names and URLs are stored with the data in catalog-data.js and displayed for each listing.
- 439 source listings across 5 campus groups. These are listings, not an authoritative count of distinct credentials or active programs. They include published award variants, concentration options, minors, certificates and directory listings with an unspecified award.
- The 2026–2027 admissions application provides undergraduate major names, not all exact degree variants. The A&S program directory and Fine Arts and Geography pages supply additional details. The Graduate Studies directory supplies graduate awards, and campus websites provide branch program listings. Los Alamos coverage is partial and derived from individual program pages; its full program finder was not available as readable text. Not all campus, college, certificate, minor or concentration options have been reconciled against the current catalog.
- The official UNM Catalog and Degree Roadmaps remain authoritative. Unknown information is not invented; no live or inferred Kuali proposal status, headcount, comprehensive current course-level requirements, historical activation dates, CIP code or redundancy classification is supplied.
- All source material reproduced in the dataset is factual identifiers and labels rather than institutional program descriptions. No original institutional exports, student records, unpublished proposals or confidential working-group materials are included.
- The planning and field-example pages retain explicitly illustrative educational examples; dates and workflow information link to official sources. File imports have been removed from this public version.

## Development

Open index.html via a static local server or GitHub Pages. catalog-data.js stores the versioned source listings; catalog-app.js implements navigation, search, filtering, grouping and comparison; styles.css supplies responsive styling. Run node --check catalog-app.js and node tests/verify.cjs. Public releases are separate from the private development application and do not modify institutional datasets.

## Attribution

The design and implementation strategy of Fred Gibbs and the CEDAR project contributors informed this complementary independent resource. Acknowledgments and the applicable CEDAR MIT license notice are retained on the Sources & Methods page. Original project licensing is pending.

## Historical curriculum

See [historical methodology](HISTORY.md) and `history.html`. The central catalog summary pilot compares 2021–2022 and 2022–2023; later snapshots are explicitly not extracted. Its counts must not be mixed with the current directory's different scope.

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

## Public program requirements (2026–2027)

The program directory opens a public structured requirements summary directly in the workspace. It uses a filtered projection of the December 9, 2026 catalog-facing records matched to published program and concentration identities. The projection includes 978 records (600 programs and 378 concentrations), 11,550 named-course lines and 7,613 recognized selection-rule or group lines. Only factual credit values, course identifiers, recognized rule and group labels, and parent links are published; free-text descriptions, admissions text, unrecognized conditions, internal workflow fields and raw exports are excluded. Unrecognized conditions are explicitly signposted; 54 records have no displayable structured rules in this filtered projection. Course references are not necessarily compulsory. Use the official catalog for complete requirements, including exceptions and admission criteria. The private v4 archive, its full local viewer, and encrypted workspace persistence remain unchanged. The source is a matched snapshot, not an independent verification of every course or requirement.
