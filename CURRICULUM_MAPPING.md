# Map Courses to Program Learning Outcomes

The Learning outcomes view in Design supports faculty-authored learning alignment. Use it to discuss what students should learn, which courses develop that learning, and where assessment evidence could be collected. Relevant CEDAR reports can inform that discussion; Atlas does not fetch authenticated CEDAR data. See [the compatibility and evidence boundaries](CEDAR_COMPATIBILITY.md).

## Visual workspace

The visual is the default view. Select a program outcome, compare all entered courses with courses marked required, and review the recorded Introduce, Reinforce and Demonstrate relationships. Unmapped courses are available in a separate disclosure. Selecting a course, outcome or artifact opens its exact existing control in a focused editor. **Done editing** returns to the visual; **Full matrix** provides the complete editing table when needed. Coverage counts and worksheet files remain available as secondary tools.

The focused editor reuses the existing mapping controls, validation and project binding. It changes visibility and keyboard focus, not the mapping schema or the content of an exported matrix. Outcome guidance shows a brief principle, an illustrative statement and a self-check, with research available on demand. See [PEDAGOGY.md](PEDAGOGY.md) for source scope and the distinction between learning opportunities and measured attainment.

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

The integrated Design view saves the learning map with the active project in this browser. Check its save status and use Download project for a portable copy; optional worksheet JSON and CSV exports remain available. Standalone legacy worksheet behavior is separate from project autosave. This tool does not submit curriculum proposals or student records. Map validation allows 200 course entries and 12 outcomes; pasted worksheet JSON has a one-million-character input limit. CSV cells that could be interpreted as spreadsheet formulas are prefixed with an apostrophe. Printed views may truncate long text or wide tables; CSV and JSON retain the full exported content.

This original planning resource is informed by faculty curricular redesign experience, including Escalera discussions. It is not an official UNM or Escalera template. See [project acknowledgments](ACKNOWLEDGMENTS.md) and [evidence and design practice](EVIDENCE_AND_DESIGN.md).

## Tests

The mapping model checks cover required/elective counts, stage/artifact behavior, lossless JSON round trips, invalid records, row removal, CSV quoting and spreadsheet formula mitigation. Browser gates exercise the focused controls, exact card-to-editor keyboard focus, mobile layout, source preservation, project reload and complete exports. Automated checks do not substitute for faculty usability testing or a full assistive-technology audit.

The complete project and legacy source context are preserved during synchronization. Courses removed from the curriculum inventory remain as outside-scope map rows with their outcome evidence, until faculty explicitly remove them. Removing a course from the sample pathway alone does not remove or demote its curricular learning role.
