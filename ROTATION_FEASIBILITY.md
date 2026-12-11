# Evaluate Course Rotation & Instructional Feasibility

## Purpose

This Area 02 resource helps faculty, advisors, schedulers, chairs and other academic administrators test a proposed curriculum against an explicitly entered regular-term rotation and instructional resource assumptions. It complements CEDAR's enrollment, registration, projections, Course Dynamics, Student Pathways and Degree Explorer analyses. It does not estimate course demand or reconstruct institutional records; use those sources to inform the scenario.

## Build one scenario

1. Define a credential or pathway, starting term, catalog or working version and assumptions. Choose four, six or eight consecutive regular fall/spring terms. Use a separate scenario for a different entry route, transfer assumption or elective selection.
2. Enter up to 40 courses, using unique exact course codes. A required or selected elective course needs a placement in a term or before entry. Other offerings can consume resources without contributing to the student pathway. Credits before entry are not included in term credit loads. Prior completion is assumed, not a verification of transfer credit.
3. Enter prerequisite and corequisite rules from the appropriate catalog. Each line is a required AND group, with alternatives separated by | within a line. Prerequisites must occur earlier, pre-or-corequisites earlier or in the same term, and strict concurrent requirements in the same term. Mark rules reviewed only after checking them. Instructor permission, minimum grades, equivalencies, placement tests, restrictions and other conditions are not resolved automatically.
4. Create up to 12 generic expertise or support pools, enter a workload basis and available workload by term, and assign each planned offering to a primary teaching pool and (where applicable) a support pool. Keep units consistent within each pool. Per-section units are fixed for a course across terms; load is sections times units per section. Enter zero support units explicitly when none is needed. This is an aggregate scenario, not a faculty assignment system.
5. Enter sections, total seats, total projected demand and resource pool assignments for each course and term. A blank numerical value means unknown; zero is an explicit assumption. Total seats and demand must describe the same course population and term. The planner does not deduplicate cross-listed or split-level sections or infer demand from a single student pathway. Avoid double counting shared offerings.
6. Review the term-level student credit and section totals, resource allocations, known conflicts and unresolved assumptions. Save a labeled baseline and alternatives separately for discussion.

## Findings and interpretation

A **Conflict** means the entered assumptions contradict a modeled constraint, such as an unplaced required or selected course, a zero-section offering at its planned placement, an unsatisfied exact-code timing rule, positive demand without sections, seat demand greater than entered capacity, or known allocated workload exceeding an entered resource budget. A **Review** item indicates unresolved information, such as missing section counts, ambiguous prerequisites, missing credits, unconfirmed rules or unknown staffing assignments. Where a rule contains OR alternatives, one known satisfied alternative is sufficient for that encoded group; a remaining unknown alternative prevents a definitive conflict.

Known totals are not complete totals when values are missing. A workload budget is an entered planning assumption, not a workload policy or personnel record. No detected conflicts does not certify a feasible curriculum. Assess all degree requirements, credit totals, elective choice sets, transfer substitutions, actual faculty qualifications and availability, course times, overlapping resource pools, laboratory and facility constraints, funding and contingencies independently. The model does not resolve summer terms, repeat attempts, detailed staffing assignments or time clashes.

## Working files and data handling

The tool is a static, client-side worksheet. Entries are not automatically persisted or transmitted. Save a local versioned JSON file to restore later by pasting its contents into the restore box. The rotation CSV contains one row per course–term combination with course, placement, availability, seat demand, workload and source assumptions; the findings CSV records flagged items. The JSON is the complete record, including resource budgets. Blank CSV values represent unknown numeric assumptions. Formula-like CSV cells are prefixed with an apostrophe for spreadsheet safety. Print is supplemental; wide or lengthy content may be truncated. Do not enter student-level data, confidential personnel information or sensitive exports. Store and share files in accordance with institutional policy.

An explicitly fictional example is provided for learning the tool; no real UNM student, course rotation or faculty workload data are embedded. This original resource is informed by faculty curricular redesign experience and Escalera discussions, not an official UNM or Escalera template. See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) and [EVIDENCE_AND_DESIGN.md](EVIDENCE_AND_DESIGN.md).

## Tests and release boundary

Regression checks cover regular-term labels, known versus unknown offering availability, prerequisite AND/OR and concurrent rules, prior completion, seat demand, resource budget arithmetic, credit limits, other offerings, restore validation and CSV handling. Browser rendering, keyboard/screen-reader navigation, printing, local downloads, and deployment require separate verification before release.
