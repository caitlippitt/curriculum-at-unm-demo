# Curriculum landscape and visualization standards

## Purpose and visual refresh

Atlas uses visuals to help faculty move from an overview of the curriculum to a specific program, a connection worth investigating, and a working proposal. A chart should make a curricular question easier to answer and lead to the records supporting it.

The current five-view layout opens Home with the compact credential treemap and one program search. Academic-area portfolios remain available through the chart's Academic area control. The additional course-reference explorer, campus comparison, four-year history, pathways and matrix remain inside the initially closed “More of the curricular landscape” section. Repeated workflow cards and resource promotions have been removed from Home; the same five primary navigation items stay visible across the application, including on phones. Explore opens the program directory directly.

The refresh also adds read-only project visuals to Design and Review. Further visual development adds academic-portfolio composition, course-reference evidence, learning alignment, and rotation/resource summaries. These are presentations of the same published records and saved project used by the surrounding tools. They must not create a separate scenario, change the published baseline or alter authored work when opened.

**Earlier feature verification:** the portfolio, course-reference, learning and rotation visuals in [PR 22](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/22) passed the required hosted checks, and their desktop and phone screenshots were reviewed. The first refresh was released in [PR 21](https://github.com/caitlippitt/curriculum-at-unm-demo/pull/21). Both rounds of [verification evidence](#verification-and-publication) remain recorded below as historical, feature-specific evidence. They do not establish acceptance of the overall faculty experience; the five-view simplification requires its own visible user journey and clean-entry verification. The underlying integration is documented separately in [ATLAS_INTEGRATION.md](ATLAS_INTEGRATION.md).

## Current source, scope and counting units

The common current source is the **2026–2027 public catalog snapshot captured December 9, 2026**. It is a captured edition, not a live catalog feed. Current directory and landscape views use `program-directory-data.js` with the hierarchy in `program-hierarchy.js`.

The inventory contains **598 parent program, credential and pathway records**, **378 nested concentration records**, and **two university-wide requirement frameworks**, for 978 underlying catalog identities. Homepage composition charts count only the 598 parent offerings before filters. Concentrations, tracks, specializations and emphases stay attached to their parents; neither they nor the two requirement frameworks increase the parent-offering totals.

| Parent category | All-campus records |
| --- | ---: |
| Undergraduate degrees | 163 |
| Graduate, professional and education specialist records | 143 |
| Minors | 125 |
| Certificates | 122 |
| Shared-credit and dual-degree pathways | 45 |
| **Total parent offerings** | **598** |

Albuquerque is the homepage's default scope. Gallup, Los Alamos, Taos and Valencia remain available as explicit campus selections. Campus-comparison charts show the five published campus catalogs together and identify their scope. Selecting a campus or academic area changes the relevant display and directory filters; it does not change the active project's catalog baseline.

These are counts of published catalog records, not institutional active-program totals, student headcounts, admissions availability or instructional demand. Keep campus in academic-group identity and campus plus academic group in department identity. Do not merge units merely because they have the same name. Department-level views disclose their actual mapped and missing counts for the selected filters; records lacking a department label remain available at the broader academic-group resolution.

The older 439-listing compilation in `catalog-data.js` remains legacy evidence and attribution. Its former affiliation totals do not describe the current directory. See [README.md](README.md) for the current hierarchy and [AFFILIATIONS.md](AFFILIATIONS.md) for the separately documented affiliation work.

## Homepage visual evidence

| Visual | What it shows | Interpretation and interaction |
| --- | --- | --- |
| Academic-portfolio composition, the Academic area view | Each academic area's parent offerings split into the five credential categories | Aligned bars use one count scale and a common credential legend. All portfolios in scope remain available; their segments sum to the displayed portfolio totals. Profile links retain campus and academic-area identity and lead to recorded departments and programs. |
| Academic-offerings treemap, the opening view | Parent offerings by credential category | Rectangle area represents the share of records in the selected scope. Direct counts, percentages and an exact-count list support precise comparison. Selecting a tile opens the underlying offerings. |
| Campus composition | Counts or within-campus percentages by credential category | Count mode uses a common zero-based scale; percentage mode uses each campus's own total. Keep the denominator and category colors clear. Segments lead to matching records. |
| Curriculum over time | Comparable parent-record observations in four catalog editions | Preserve edition labels and direct counts. A change in recorded listings does not establish an approved creation, closure or reorganization. |
| Shared-credit and dual-degree pathways | Published pathway records grouped by their recorded award type | Counts and linked records describe catalog pathways. They do not measure actual student transitions or establish eligibility for a particular student. |
| Cross-unit course-reference matrix | Distinct named course codes appearing in the records of two academic areas | Selecting a pair or code exposes the supporting programs. Shared references can be required, optional or concentration-specific; they are not a measure of curricular equivalence. |

Inside Home’s additional-landscape disclosure, the course-reference explorer connects a selected program to a named course and the other parent programs that reference it. Its all-reference mode shows the union of programs sharing at least one captured named code. Each program appears once, concentrations remain identified in its evidence, and credential colors retain their legend. A visible expansion control exposes the full result set. Program cards open their exact native published requirements; the separate Collaborate action retains the focus program.

Academic-area profiles expose recorded departments as native navigation controls. A department can return to its exact parent academic area. Programs without a department label remain explicit at the parent scope; a visual must not infer or silently assign the missing affiliation.

These connections establish neither course ownership nor a direction of curricular support. Current public data contains named references, not a verified course-owner mapping. Required, optional and concentration-specific references remain distinct from curricular equivalence. In Collaborate, connections are presented as source-linked cards for distinct external units. Each card identifies the related program or concentration and the available course or catalog-language evidence; authored disciplinary links do not determine the results. See [PROGRAM_CONNECTIONS.md](PROGRAM_CONNECTIONS.md) for that view's coverage and ordering rules.

## Phone presentation

The credential treemap adapts its rectangle arrangement to a narrow screen while retaining proportional areas, exact counts, category colors and the native program-directory links. Full words should remain readable inside the tiles; a phone layout must not split “Certificates” simply to preserve the desktop arrangement.

The cross-unit matrix retains up to eight displayed academic areas. A visible horizontal-scroll cue explains how to reach columns beyond the phone viewport, and the numbered area labels stay visible during scrolling. A full-name key identifies every column, and full names are also available to assistive technology. Scrolling or selecting a pair only explores published references and must preserve the active project.

## Historical comparisons

The primary series comprises **2023–2024, 2024–2025, 2025–2026 and 2026–2027**. It uses the reconciled inventory in `history-inventory-data.js`. Homepage trends count parent offerings using the same broad credential categories as current composition; embedded concentrations remain separate from those totals.

Keep the campus, category and counting unit consistent across a comparison. Do not combine parent offerings, concentration records, reconstructed course totals or the older central-summary observations into one annual series. Missing coverage is not zero. Historical course totals retain their provisional status, and observed record differences do not establish formal institutional actions.

The earlier 2021–2022/2022–2023 central-summary pilot is a separate compatibility view. It does not supply the current homepage trend or the active project's source baseline. Browsing a historical edition must preserve the current project's published source and draft. See [HISTORY.md](HISTORY.md).

## Course references and disciplinary topics

The current named-course projection is generated from checked-in public structured requirement fields in `workspace/public-requirements/`. Regenerate it with `node scripts/build-visual-connections.cjs`; `--check` verifies exact parity with those source files. Program-level comparisons combine a parent's captured codes with its nested concentrations while retaining concentration-specific evidence. An exact code intersection does not expand elective ranges, interpret every choice rule, substitute equivalent courses or establish compulsory degree overlap. Requirements that remain unresolved must stay visible as unresolved. See [REQUIREMENTS.md](REQUIREMENTS.md).

Title-topic exploration is a different evidence layer. The dictionary in `landscape-model.js` matches normalized whole title words and phrases to nonexclusive, project-defined topics. Each positive match can be traced to the listing, matched terms and public source. This is a discovery aid, not a validated disciplinary taxonomy, CIP classification, course-similarity measure or demand indicator. Unmatched records remain visible; zero matches do not establish the absence of a discipline. Unit comparisons use shared topic presence and exact normalized title equality without composite rankings or claims of duplication.

## Project visuals in Design, learning, rotation and Review

The Design pathway uses the active draft's recorded courses, credits and term placements. Prior credit, unplaced entries and unused options must remain distinguishable from courses assigned to a term. Unknown credit values remain unknown. Course order, prerequisite edges and offering schedules must not be inferred where the project has no supporting rule. Opening the visual does not automatically sequence courses or convert optional catalog references into requirements. Exact editable records and tabular findings remain available beside the visual.

A published starting draft containing only unselected candidates first shows those candidates and the separately labeled degree-credit minimum. It does not display a fabricated pathway. The actual Geography B.S. starter was checked with all ten named candidates immediately available, the 120-credit minimum clearly distinguished from selected credits, and no assumed term placements. Selecting an entry opens its existing editor.

The Review comparison presents the retained baseline and current draft with their source labels and the changes supported by the existing comparison model. If no baseline is available, show that absence rather than fabricate a before state. The recorded-work journey indicates which project records contain work and where to continue. It does not indicate institutional approval, proposal submission or academic readiness, and it must not imply that filling a field completes a review stage.

Learning alignment presents the entered Introduce, Reinforce and Demonstrate relationships for a selected outcome. Required-course filtering must exclude choice/elective and undecided roles without changing the map. Unmapped courses and outcomes remain explicit. Demonstration artifacts are faculty-entered candidate evidence; missing artifacts stay visible, and recorded artifacts do not establish student achievement. Visual actions focus the exact existing stage or artifact editor.

The rotation map separates unknown offering counts, explicit zero sections, and positive planned sections. Student placements are marked separately from offerings. Resource summaries retain unknown budgets and unknown allocated workload alongside any known overload. These are the scenario's entered assumptions, not verified schedules, instructional assignments or a feasibility certification. Course-term and resource-term actions focus their exact existing numeric editors. The original matrices and findings tables remain available.

These visual summaries complement the existing approval-process navigator. Official Kuali and committee procedures retain their authority. Project persistence, imports and source separation continue to follow [ATLAS_INTEGRATION.md](ATLAS_INTEGRATION.md), [DEGREE_DESIGN.md](DEGREE_DESIGN.md) and [PROJECT_REVIEW.md](PROJECT_REVIEW.md).

## Presentation and accessibility

- Show the scope, edition, counting unit and source near the visual or in a clearly labeled adjacent disclosure. Direct values and text must remain understandable without color.
- Use common zero baselines for count bars. Treemap area is appropriate for composition, with exact counts available for precise comparisons. If a line chart uses an adjusted vertical scale, label that scale clearly; do not fill missing observations or create interpolated annual records.
- Use stable category colors and readable labels. Keep course-reference evidence, title-topic evidence and editorial disciplinary relationships distinguishable.
- Use native buttons, links and selects, visible keyboard focus and meaningful accessible names. Provide text or table equivalents for quantitative displays. Decorative SVG connectors must not duplicate the spoken content.
- Reflow controls and labels on phones. A dense matrix may use a labeled, keyboard-accessible scroll region, but it must not cause the whole page to overflow. Do not make essential evidence available only on hover.
- Keep visual selections within the native Atlas workflow. Exploration must preserve the active project's source, edits and save state. Empty or incomplete evidence receives an explicit message, not fabricated relationships or a zero-valued claim.

## Verification and publication

### Portfolio, course evidence, learning and rotation visuals (PR 22)

Feature head `0230c4a35bf2ab120d92a1b4a3fff2ec94c46b67` passed [CI run 49164148660](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49164148660), including all existing gates, the integrated project journey, three new pure visual checks, and the extended visual browser journey. [Screenshot artifact 16697695045](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49164148660/artifacts/16697695045) contains 18 desktop/phone captures and layout observations.

- [x] All 459 Albuquerque parent offerings appear in their 29 exact academic-area affiliations. The five credential segments reconcile to every displayed total, and native portfolio → department → parent navigation preserves the project.
- [x] Actual portfolio bars appear in the opening viewport at 1280 × 900 and 390 × 844. The first phone pass exposed a below-the-fold chart; the corrected layout retains the scope, scale, legend and counts while moving repeated prose below the bars. Desktop totals no longer wrap.
- [x] The Geography B.S. course-reference explorer shows all nine matching parent offerings across credential types. Selecting GEOG 381L shows six other offerings. Native links open the exact published requirements, retain concentration provenance and open the uniform institutional Collaborate analysis.
- [x] Faculty-authored learning stages, role filters, unmapped relationships and missing/recorded assessment artifacts remain distinct. Keyboard actions focus the exact stage and artifact editors while retaining their native tab order.
- [x] Unknown, zero and positive offering counts, student placements, unknown budgets, known overload and unknown assigned workload remain distinct in rotation visuals. Course-term and pool-term actions focus their exact native editors. A visible horizontal-scroll cue supplements the offering table's accessible region label.
- [x] A deliberate single first-load `503` exposes Retry, preserves the project, loads successfully on retry and clears the stale failure notice. Other failed resources still fail the gate.
- [x] The earlier Design/Review, source preservation, reload, actual Geography starter and complete portable-backup checks remain active and pass. Checked views have no whole-page horizontal overflow, runtime exceptions, unexpected missing resources or external data requests.

Screenshots were reviewed for source labels, complete numeric totals, course-reference evidence, learning roles and artifacts, and rotation states on desktop and phone. Authored learning and rotation examples are confined to the temporary CI browser profile; no example data is written into the live user's project. These are not a full screen-reader or cross-browser audit.

### First visual refresh (PR 21)

Feature head `7e957b056b636699336d8e216f59138cecd77b9b` passed [CI run 49155763541](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49155763541). The run includes the existing model, source, legacy and browser gates, the integrated project journey, the new visual semantic checks, and `tests/verify-visual-experience-browser.cjs`. [Screenshot artifact 16693433312](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/49155763541/artifacts/16693433312) contains the reviewed desktop/phone views and layout observations.

- [x] The opening Home viewport shows the curricular map at 1280 × 900 and 390 × 844, and all five data modules load.
- [x] Native Enter activation opens a map tile's filtered directory and the program preview's connected view. Supporting visual links retain the same document and project.
- [x] Design and Review reflect actual authored field edits, unknown credits, prior credit, unplaced selections and unused candidates. Opening a course card focuses its existing editor without changing the project.
- [x] The retained baseline remains unchanged through visual navigation and reload. Review's labels reflect recorded notes, without implying approval.
- [x] Starting the actual Geography B.S. project preserves the preceding project in a complete downloaded backup, shows all ten source candidates, labels the 120-credit minimum, and invents no term placements.
- [x] Desktop and phone captures include Home, Design, Review and the actual Geography starter. The checked views have no whole-page horizontal overflow, runtime exceptions, missing local resources or unexpected external requests.

These are hosted real-browser results. A local browser skip is not browser verification, and the checks are not a full screen-reader or cross-browser audit. Do not infer student participation, degree equivalency, redundancy, viability or institutional approval from these visuals.

## Targeted history and connections restoration (December 13, 2026)

The five-view layout accepted after PR24 is unchanged outside the two requested visuals. Home restores **Curriculum over time** as its final visual, outside the optional landscape disclosure, with a university-wide default (all five campus catalogs), campus filters, and one selectable chart for each of the 14 recorded colleges and schools. University totals are 585, 594, 593 and 598 parent offerings across the four reconciled editions. College series use the current college affiliations and exact unique direct catalog IDs; they are retrospective cohorts, not independently verified historical college inventories. Joint current affiliations can appear in more than one college. No closed program or earlier affiliation is inferred. The chart retains credential filters and its existing visual grammar.

Collaborate now begins with the existing shared named-course heatmap, followed by the unchanged program relationship map and consultation notes. The default between-area comparison retains the Albuquerque evidence and original grouping semantics. Selecting a college/school instead compares its distinct recorded departments; joint affiliations, compound department labels and missing department assignments are excluded rather than inferred. The same current 2026–2027 reference projection, exact course evidence, native requirements links, mobile scrolling and saved project are retained. The matrix is moved, not duplicated. No catalog data or other primary view changes.


## Universal curricular connections (December 14, 2026)

The matrix uses the same classified course evidence as the institutional connections explorer. Its controls distinguish required-in-both, required-versus-choice/elective, optional-in-both, concentration-dependent and unresolved references. General Education is excluded by default; explicitly required supporting courses remain eligible. Campus and within-college controls expose recorded areas, with up to eight rows/columns and selectors for all covered areas. Counts deduplicate exact codes; unit required status means at least one contributing program, never every program. The pair panel includes captured set sizes and Jaccard overlap. Color encodes the relative count in the displayed matrix.

The program/concentration/unit explorer applies one set of rules to the full directory, groups results into distinct external units, starts with eight supported connections and permits expansion. Published catalog-language similarity and exact course overlaps retain separate evidence and measures. Routes preserve comparison scope and selected evidence, including concentration and program-pair drilldowns. See PROGRAM_CONNECTIONS.md for sources, formulas, language filters, ranking and limits.
