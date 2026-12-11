# Design Degree Requirements & Evaluate Student Pathways

## Purpose

This prospective design worksheet helps academic units construct and discuss proposed degree requirements and student pathways before submission. It complements CEDAR's Degree Explorer and Student Pathways analyses. Atlas models user-entered proposals; it does not reconstruct catalog requirements or analyze actual student records.

## Working method

1. Define the credential, catalog or working version, entry route and four-, six- or eight-term horizon. Enter verified credit thresholds explicitly. No institutional thresholds are preloaded.
2. Create a unique inventory of named courses and any provisional credit blocks. Identify each entry's principal educational function, credit level, credit value and placement: a planned term, prior credit, unplaced or not selected.
3. Create requirement groups that include all listed entries or specify minimum selection counts and/or credits. Choose the eligible entries from the inventory. Each selected entry can satisfy multiple modeled group memberships, but contributes credits only once to the degree total. Flag overlap for institutional review. A minimum entry count counts entries, not the number of individual courses represented by a provisional credit block.
4. Examine known unique credit totals, prior-credit assumptions, planned and unplaced credits, upper-division totals, educational functions, term loads, requirement group shortfalls and unresolved information. A conflict is a contradiction within the entered scenario; a review item is missing or uncertain information. No modeled shortfall does not establish official satisfaction.
5. Capture a baseline and revise the current scenario to compare known totals and flags. Save separate JSON files to retain each alternative. Comparisons are descriptive, not rankings or predictions.
6. Export the complete degree-design JSON, or a course-inventory CSV for spreadsheet discussion. Export selected named courses as starter JSON for the course-to-outcome mapping and rotation planners. Starter files transfer course identities and modeled roles; rotation also receives named-course credits and placements. The mapping starter does not infer learning outcomes, and the rotation starter does not infer prerequisites, instructional resources or course offerings. Provisional credit blocks and unselected alternatives are omitted from starters. Export limits are enforced explicitly. Resolve duplicate or missing selected course codes before transferring. The starter files do not replace the degree-design record.

## Interpretation and limitations

The tool does not determine institutional approval, equivalencies, actual transfer or residency credit, cross-degree restrictions, maximum permitted overlap, repeatability, GPA, grades, nested or conditional choice rules, or actual course availability. It does not optimize sequencing or find all possible degree paths. Verify every relevant requirement with the current catalog, advisors and responsible institutional offices. Enter each course once and avoid counting named courses again inside provisional credit blocks; the model cannot detect hidden duplication in aggregated blocks. Duplicate exact course codes are excluded from the credit and group counts until reconciled. Unknown credits and levels remain visible. The entered total includes selected but unplaced entries, not only planned or completed credits.

Use the rotation planner for prerequisite, availability, section capacity and workload checks; use the learning map for learning progression and candidate assessment artifacts. Use CEDAR and institutional sources for actual evidence. Record decisions and source definitions with the evidence documentation worksheet.

## Local working files

No records are uploaded or automatically persisted. Save editable JSON files before leaving and store them in appropriate institutional locations. Restore by pasting the contents of a saved JSON file into the relevant tool. Avoid student-level and confidential information. CSV is an inventory rather than a complete restorable record, and formula-like values are neutralized for spreadsheet safety. Printed tables may truncate long fields. The illustrative example is fictional and not an institutional curriculum.

Original planning guidance is informed by faculty experience and Escalera discussions. See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md). This is not official UNM or Escalera guidance. Regression tests cover credit accounting, group rules, selection, prior credit, missing information, baseline comparison, schema-compatible starter exports and navigation. Browser, accessibility and deployment verification remain release requirements.
