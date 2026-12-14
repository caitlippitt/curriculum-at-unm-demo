# Map Courses to Program Learning Outcomes

This Area 02 tool supports faculty-authored learning alignment, complementing rather than replicating CEDAR's analytical tools. Use CEDAR's Degree Explorer for published degree sequencing and Student Pathways for observed course-taking patterns. Use the Atlas mapping tool to discuss what students should learn, which courses develop that learning, and where assessment opportunities might be created.

## Workflow

1. Define one credential or pathway scope and its catalog edition or working version.
2. Enter faculty-agreed program learning outcomes and course codes/titles.
3. Mark courses required of every student in the specified scope, courses in choice sets or electives, or undecided courses. Use the pathway/context field to document choice sets or other qualifications.
4. Map each course–outcome pair as Introduce, Reinforce or Demonstrate (one principal role per pair). An unmapped cell is not a finding of absent learning.
5. Identify candidate assessment artifacts in demonstration cells, and review counts and questions for faculty discussion. Separate required-course mappings from elective and undecided-course mappings.
6. Save a versioned JSON working copy or export the matrix as a long-form CSV with one row per course–outcome pair. Retain the academic unit, scope, working version, outcome statements, role, stage and assessment artifact in each row. Keep the complete JSON for editing across sessions; restore by pasting its contents into the restore field. A valid restore replaces current entries after confirmation. Invalid records leave current entries unchanged.
7. Use the findings to inform faculty discussion, the design workbench, consultation, assessment planning and formal curricular proposals where applicable.

## Scope and interpretation

Learning stages, outcome statements and assessment artifacts are faculty-authored planning information. In the native Design view, all named curriculum courses are included regardless of sample student placement. Initial course roles use authored requirement groups or matched published catalog evidence; conditional concentration references and unresolved catalog language are not treated as universal requirements. Faculty can review classifications, and their authored classifications are retained when unrelated pathway placements change. Counts describe entered relationships, not student achievement, actual sequencing, curriculum quality, degree completion, or instructional capacity. Optional courses do not establish guaranteed coverage across every student's pathway. Even mapped required courses are not proof of achieved learning. Review different pathways separately; this version does not solve elective choice groups, prerequisite constraints or credit-hour feasibility.

No student-level information or restricted records should be entered. No automatic persistence, analytics, server submission or external requests are used by the tool. Save locally in appropriate institutional storage. Refreshing or leaving the page can discard unsaved work. JSON restore is validated and capped at 30 courses, 12 outcomes and one million input characters. CSV cells that could be interpreted as spreadsheet formulas are prefixed with an apostrophe. Printed views may truncate long text or wide tables; CSV and JSON are the reliable export formats.

This original planning resource is informed by faculty curricular redesign experience, including Escalera discussions. It is not an official UNM or Escalera template. See [project acknowledgments](ACKNOWLEDGMENTS.md) and [evidence and design practice](EVIDENCE_AND_DESIGN.md).

## Tests

The mapping model regression checks cover required/elective counts, stage/artifact behavior, lossless JSON round trips, invalid records, row removal, CSV quoting and spreadsheet formula mitigation. The site checks verify that scripts are linked in dependency order and the resource is reachable from Area 02. Full browser, keyboard, screen-reader, mobile, export and deployment verification remains required before a public release.

The complete project and legacy source context are preserved during synchronization. Courses removed from the curriculum inventory remain as outside-scope map rows with their outcome evidence, until faculty explicitly remove them. Removing a course from the sample pathway alone does not remove or demote its curricular learning role.
