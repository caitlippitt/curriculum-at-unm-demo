# Curricular connections

## Purpose and coverage

Collaborate helps faculty identify existing course connections and possible relationships suggested by published catalog language. The same analysis applies to every parent offering, its nested concentrations, and every recorded academic unit. Geography has no special candidate list, ranking preference, or guaranteed neighbors.

The source is the **2026–2027 public catalog snapshot captured December 9, 2026**. The directory contains 598 parent program, credential, and pathway records, 378 nested concentrations, and two university requirement frameworks. Concentrations remain attached to their published parents and are not counted as separately awarded credentials. The two university frameworks are source context rather than comparable credentials.

The analysis uses structured requirements in `workspace/public-requirements/` and full catalog-facing fields in `workspace/public-requirements-full/`. Full fields supply program/concentration descriptions, restored requirement wording, and course titles. The public data does not contain a complete institution-wide collection of individual course descriptions. A course title or program description is not presented as a course-content description.

`scripts/build-connection-evidence.cjs` creates `connection-evidence-data.js` deterministically; `--check` verifies exact parity with the checked-in sources. Regeneration does not amend the catalog, infer active status, or import unpublished proposals. Proposed Fall 2027 changes remain separate from this baseline.

## Course roles and scope

The evidence retains each code, source field, requirement context, and the role supported by the captured rule.

| Role | Interpretation |
| --- | --- |
| Required | The supported rule establishes this individual course as required within the selected program or concentration context. |
| Choice | The course is an alternative in a required selection, such as completing three of five options. The individual course is not automatically required. |
| Elective | The source explicitly places the course in an elective group or option. The group itself may have a credit requirement. |
| Unresolved | A condition, narrative rule, prerequisite/admission context, incomplete source, or unsupported structure prevents reliable role assignment. |

Concentration scope is recorded alongside role. A course required within one concentration is not promoted to a requirement for every student in the parent program. The overall program view distinguishes common requirements from concentration-dependent references. Selecting a concentration compares that context together with its parent.

Supported all-of rules combine required children. Supported count-choice rules establish a course as required only when every allowed selection entails it. Lecture and laboratory courses remain distinct codes. Unsupported rules remain unresolved. Excluded-only references are omitted from candidate coursework; a valid occurrence of the same code elsewhere remains usable with its own context.

Broad General Education references are identified by their requirement context and omitted from the primary comparison by default. A control includes them when needed. Explicit major-supporting requirements remain in the primary analysis even when a supporting mathematics, science, or writing course can also satisfy General Education. Course prefix alone does not determine its role.

Exact matching does not expand elective ranges, resolve substitutions or waivers, merge cross-listed or renumbered codes, infer course ownership, or determine applicability to an individual student's degree.

## Course measures

For eligible captured named-reference sets A and B:

| Measure | Calculation | Interpretation |
| --- | --- | --- |
| Shared count | Number of codes in both A and B | Distinct shared named references. |
| Share of A | Shared count divided by the size of A | Fraction of A's captured reference set also present in B. |
| Share of B | Shared count divided by the size of B | Fraction of B's captured reference set also present in A. |
| Jaccard similarity | Shared count divided by the number of distinct codes across A and B | Overlap relative to the combined captured reference set. |

The denominators are reference sets in the declared scope, not degree credits, enrollment, or complete curricula. Repeated mentions count once per code. An unavailable denominator is distinguished from a substantive zero. General Education inclusion and concentration selection change the scope explicitly.

Shared-course evidence distinguishes required on both sides, required on one side and a choice/elective on the other, choices/electives on both sides, concentration-dependent matches, and unresolved roles. The detail also shows each side's required-course set size, the shared-required count, and required-only Jaccard. This uses the same intersection-over-union calculation restricted to supported required courses, so an extensive elective menu does not enlarge that comparison. An empty combined required set produces an unavailable value, rather than an inferred zero overlap.

At unit level, reference sets combine the unit's recorded offerings. Evidence identifies the specific programs, credential levels, concentrations, and source contexts producing each match. Required courses in identified programs on each side are not requirements for every student or program in those units. Large portfolios and long elective menus can still create more candidate matches; counts and denominators remain visible.

Collaborate separates organizational navigation from course comparisons. The complete hierarchy follows campus, college or school, division where a published mapping exists, department or program unit, and parent offering. Arts & Sciences uses Humanities, Social Sciences and Natural Sciences, with published sources and dated project-owner confirmations for its unit placements. Any future unresolved placements remain visible separately. Other colleges retain their recorded structure. See [organizational mapping and sources](ORGANIZATION_MAPPING.md). No eight-result limit applies to the organizational roster or its comparison matrix. The initial eight suggestions in the separate program connection explorer remain expandable.

The matrix uses the same role-aware course profiles as the program explorer. Within-division comparisons aggregate units; across-division comparisons retain the selected division alongside its peers. Selecting a unit allows comparisons of its programs or other units in the college. Matrix shading reflects distinct shared-code counts in the selected scope. The selected pair exposes the count, role breakdown, denominators and source programs. Groups without eligible captured references remain visible and display unavailable evidence instead of a misleading numeric zero. Joint affiliation labels remain intact, preserving program identity and preventing a program from creating a connection to itself through duplicate organizational membership.

## Catalog-language comparison

Relevant program and concentration descriptions are compared after consistent removal of routine administrative wording and common non-subject terms. Course titles may provide context when a description is missing, but title-only material is insufficient to establish a language-based candidate.

Text matching ignores case and accent marks, retains word tokens of at least three characters, and removes the same published stop-word list throughout the corpus. It does not combine singular and plural forms, infer synonyms, or infer meaning from word order. These simple rules make the calculation reproducible while leaving terminology differences as a source of missed connections.

The model uses term-frequency/inverse-document-frequency vectors and cosine similarity. Its sublinear term frequency is `1 + ln(count)`; smoothed inverse document frequency is `ln((N + 1) / (df + 1)) + 1`. Here, `N` is the number of program/concentration descriptions with retained terms, and `df` counts descriptions containing the particular term. Cosine normalizes the vectors for length. The same corpus and preprocessing rules apply throughout Atlas.

Results expose shared subject terms and source excerpts. The method does not invent synonyms, infer learning outcomes, or establish equivalence between different course codes. Sparse descriptions and missing text are coverage limitations.

The initial language discovery filter requires at least 12 retained tokens and eight distinct retained terms on each side, at least three shared retained terms, and cosine similarity of at least 0.05. At unit level, a language candidate must also have a qualifying comparison between identified contributing programs or concentrations; aggregate unit wording alone cannot establish a candidate. All of these thresholds are explicit exploratory screening choices. They are not validated academic cutoffs or probabilities of successful collaboration. Faculty review of the shared terms and source passages is necessary to assess the academic connection. Method constants are exported by `connection-analysis-model.js` and checked in tests.

Established definitions are available in [Stanford's TF-IDF explanation](https://nlp.stanford.edu/IR-book/html/htmledition/tf-idf-weighting-1.html), [Stanford's cosine-similarity explanation](https://nlp.stanford.edu/IR-book/html/htmledition/dot-products-1.html), and [SciPy's Jaccard documentation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.jaccard.html). The chosen smoothed IDF and sublinear term-frequency formulas are also documented in [scikit-learn's TF-IDF reference](https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfTransformer.html). These sources support the mathematical methods; they do not validate Atlas's curricular interpretations.

## Candidate selection and eight-unit display

The initial display shows up to eight **distinct external academic units**, grouping the relevant programs within each connection. An expansion control reveals additional supported units. Results are not padded with zero-evidence relationships to reach eight.

Unit identity follows the recorded campus, college/school, and department. Combined or joint affiliations retain their recorded labels; the application does not guess an organizational split. Where a department is absent, the available academic-area identity is retained and its limited granularity is visible. Several programs from one unit occupy one unit card.

Program comparisons default to the same campus and broad credential category. Controls support cross-campus and cross-level exploration. Unit comparisons identify the contributing programs and levels. Concentrations have selectable contexts within their parent programs.

Course mode orders candidates using exact references and normalized overlap. Language mode orders qualified matches by text similarity. Combined mode interleaves the course and language rankings and deduplicates units. There is no blended overall quality score or hidden academic weighting. Each result identifies whether coursework, language, or both supply its evidence.

The initial results are suggestions under declared scope and display rules. Faculty can inspect courses, source passages, denominators, and concentration qualifications before interpreting their curricular significance.

## Interface, routes, and project context

Native controls and buttons support keyboard and phone use. Related-unit cards identify representative programs, and their detail panels expose supporting programs. Selection and expansion do not change the active Design baseline or faculty draft.

Program routes retain public identities in `connectionsFor` and `connection`, with `#view=collaboration`; concentration and scope selections remain explicit. Requirements open in the same workspace. Saved-project connection context retains parent program identities for compatibility.

The broader named-reference explorer and historical pilot keep their stated scopes. Historical data is not a silent fallback for missing current evidence.

## Verification and interpretation

Tests check source parity, public identities, conservative roles, nested choices, exclusions, General Education/supporting distinctions, concentration scope, counts and denominators, language thresholds, distinct-unit grouping, scope filters, and deterministic results. Non-Geography examples and small boundary fixtures supplement Geography examples. Browser checks exercise program/concentration/unit views, expansion, source links, keyboard and phone controls, direct routes, reload, history, and project preservation.

These checks establish that the software implements its documented rules and exposes supporting evidence. They do not establish complete catalog capture, academic usefulness of every candidate, or predicted collaboration success. Faculty review of representative results across disciplines is the next source of academic validation. No participant study or faculty-rated accuracy result is claimed by this release.
