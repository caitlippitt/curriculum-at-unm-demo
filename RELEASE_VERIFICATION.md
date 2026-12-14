# Curriculum Atlas at UNM: release verification

This record distinguishes verified evidence from open release questions. Atlas is an independent planning resource, not an official catalog, institutional analytics service, degree audit or proposal submission system.

## Institutional connections release: December 14, 2026

Release `20261214-connections-2` replaces the Geography-specific Collaborate recommendations with a uniform analysis of the current published directory: 598 parent program, credential and pathway records, 378 nested concentrations, and 96 recorded campus/unit/department groups across five campus groupings. The evidence projection retains all 978 catalog identities, including two university-wide frameworks that are not counted as independent programs.

The source projection was regenerated and checked against the December 9, 2026 public catalog snapshot. It retains 9,967 own-record named course references with required, specified-choice, elective and unresolved roles. Full qualifying contexts, including exclusions and waivers, remain accessible. General Education is excluded by default while explicitly required supporting courses remain eligible. Parent and selected-concentration scopes remain distinct.

Collaborate displays eight distinct external units when supported, permits expansion, and offers program, concentration and unit views. Exact-code counts, Jaccard overlap, directional coverage and required-only overlap are separate from TF-IDF/cosine comparisons of published program descriptions. Language thresholds are exploratory screening rules, not validated measures of academic equivalence or collaboration quality. See [PROGRAM_CONNECTIONS.md](PROGRAM_CONNECTIONS.md) for formulas, ordering, provenance and limitations.

The following local release gates passed using a real Chromium headless browser where applicable:

- The complete `tests/verify.cjs` gate, including source and model checks, 14-page desktop/phone browser checks, and import/export round trips for all 978 catalog identities.
- Evidence source parity; independent role, set-denominator, concentration, sparse-text, distinct-unit and matrix fixtures; institutional checks spanning all profiles and unit groups.
- The focused connections browser journey: eight-unit display and expansion, non-Geography programs, selected concentrations, unit aggregation, source passages, campus/credential/General Education filters, keyboard and touch selection, direct links, reload, Back, contributor-pair restoration and phone reflow.
- The integrated project browser journey, including saved degree, baseline, source, mapping, rotation and consultation records; complete export; reload; a real browser-process restart; and fresh-profile portable import.
- The visual-experience browser gate, including all eight matrix areas, role filters, scope controls, scrolling, source evidence and project preservation. Supporting history, landscape, requirement, project-visual, learning-visual and rotation-visual model gates also passed.

Desktop and phone screenshots were inspected. Source correspondence and software behavior were checked; these tests do not constitute faculty validation of every suggested relationship, a live recrawl of every catalog entry, or accessibility certification. Repository checks must pass before merging this release.

## Public-source sample reviewed December 11, 2026

### Published directory

Compared all six records attributed to the [ASCAS Geography & Environmental Studies page](https://ascas.unm.edu/about-us/academics/department/geography-environmental-studies.html), source key `geog` in `catalog-data.js`.

| Listing ID | Offering |
| --- | --- |
| public-listing-156 | Economics BA / Geography MS shared-credit pathway |
| public-listing-225 | Geographic Information Science minor |
| public-listing-226 | Geography BA |
| public-listing-227 | Geography BS |
| public-listing-228 | Geography minor |
| public-listing-272 | Law, Environment, and Geography minor |

All six match the published offerings on that page. This is verification of source listings, not independent confirmation of current catalog eligibility, admission or active status. Other directory records (433 of 439) are outside this spot check.

### Historical curriculum pilot

Compared compulsory course-code sets, reported credit ranges and summarized choice rules for six records in `requirements-data.js` with the identified editions. The summaries agree with the published requirements within their stated scope; they do not reproduce every elective list, exception or college requirement.

| Record | Edition | Published credits |
| --- | --- | --- |
| geog-ba-21 | 2021–2022 | 34–36 |
| geog-bs-21 | 2021–2022 | 34–37 |
| geog-ba-22 | 2022–2023 | 34–36 |
| geog-bs-22 | 2022–2023 | 34–37 |
| gis-minor-22 | 2022–2023 | 20–23 |
| geog-minor-22 | 2022–2023 | 20–22 |

Sources: [2021–2022 undergraduate program](https://catalog.unm.edu/catalogs/2021-2022/colleges/arts-sciences/geography-environmental-studies/undergraduate-program.html), [2022–2023 undergraduate program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/geography-environmental-studies/undergraduate-program.html). The 2022–2023 course entry identifies GEOG 419 as formerly GEOG 471; the raw-code change is distinguished from documented renumbering. The 2022–2023 Geography minor correctly retains three alternative requirements as choice rules rather than courses required of every student.

This covers six of the 23 historical pilot records. The historical pilot and published directory have different scopes. No missing record indicates inactivation; no unpublished proposals or restricted institutional records were used.

### Extended historical audit (December 11, 2026)

Rechecked the remaining 17 historical pilot records against their linked 2022–2023 catalog sections. All 23 pilot records now have a documented source comparison. Within each record's stated scope, the stored compulsory codes, credit descriptions and summarized choice rules are consistent with the published sections. No data edits were required.

| Record(s) | Source | Review notes |
| --- | --- | --- |
| eps-ba-22, eps-bs-22, envs-bs-22 | [Earth and Planetary Sciences](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/earth-planetary-sciences/undergraduate-program.html) | Required major/supporting science courses and reported credit subtotals match; introductory pairs and other choices remain alternatives. |
| epd-ba-22, crp-minor-22 | [Community and Regional Planning](https://catalog.unm.edu/catalogs/2022-2023/colleges/architecture-planning/community-regional-planning/undergraduate-program.html) | Common core and standard minor match; GIS course choice, separate admission prerequisites, and concentrations remain outside compulsory codes. |
| biol-ba-22, biol-bs-22 | [Biology](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/biology/undergraduate-program.html) | Biology core, shared chemistry labs and credit minima match; alternative lectures and supporting sequences remain choices. |
| chem-ba-22, chem-bs-22 | [Chemistry and Chemical Biology](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/chemistry-chemical-biology/undergraduate-program.html) | Fixed chemistry and physics codes match; approved substitutions, equivalent mathematics preparation and separate ACS certification are not treated as universal codes. |
| math-bs-22, stat-bs-22 | [Mathematics and Statistics](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/mathematics-statistics/undergraduate-program.html) | Conservative common mathematics subset retained: general and concentration-specific linear algebra language differs, and MATH 401 has a stated exception. Statistics codes and elective/equivalency distinctions match. |
| psyc-ba-22, psyc-bs-22 | [Psychology](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/psychology/undergraduate-program.html) | Three fixed codes and differing credit/lab requirements match; choices and additional-field requirements remain separately described. |
| soci-ba-22, crim-ba-22 | [Sociology](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/sociology/undergraduate-program.html) | Fixed core codes, 34-credit major totals, and elective selection distinctions match. |
| econ-ba-22 | [Economics](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/economics/undergraduate-program.html) | Five fixed codes and the 33-credit minimum match; suggested minors and shared-credit paths are not compulsory. |
| cs-bs-22 | [Computer Science](https://catalog.unm.edu/catalogs/2022-2023/colleges/engineering/computer-science/undergraduate-program.html) | Fixed course list and standard 51-credit CS/120-credit degree totals match; approved CS 259L substitution means the alternative entry sequence is not universally required. |

The audit does not certify catalog completeness, advising eligibility, current offerings or the other 433 directory listings outside the Geography directory spot check. Historical requirement scopes differ; interpret shared-course counts accordingly.

## License and provenance

The CEDAR MIT notice in [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) matches upstream LICENSE (Git blob fc8a083180aafedb08a8ff180bf5a2ccfe4373b3). This is not a complete code-provenance audit. Atlas's original project license remains a separate owner decision; a software license does not authorize distribution of protected data.

## Validation history

- [Run 144](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48866798291): integrated model and browser tests passed, covering 12 pages at 1280 and 390 CSS pixels.
- [Run 146](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48866881756): passed after project-review documentation updates.
- [Run 148](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48867395162) and [run 150](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48867651815): expanded file/keyboard test timed out during map attachment; all model tests passed. The second run reported the preceding removal message and no focused element.
- [Run 151](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48868646644): expanded test failed at explicit Chromium focus; all model tests passed.
- [Run 152](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48870494110): confirmed real file reads and restore/cancel but failed the accessibility-tree check; diagnostics showed the attachment button was not visibly rendered.
- [Run 156](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48876004342): passed at commit `7a8e13fe5f1bd6e82c3f3467f9848b04d41f7b07`. The hub-only fallback CSS was scoped to the hub, restoring standalone main content. The new browser regression requires visible main content on all 12 pages at 1280 and 390 CSS pixels. Actual local file reads, invalid-file preservation, restoration cancellation, accessible attachment names, keyboard activation/focus, skip-link navigation and 320 CSS-pixel project-review reflow passed. No runtime exceptions, missing local resources, external page requests or initial whole-page overflow were reported at the tested widths.

- [Run 168](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48877399327): passed on commit `bc1a1fe897fb1365ac3d4857552563926549606d`. The 35-minute faculty pilot and its two fictional bundles are linked from the design area. Automated checks validate the facilitator key against the models and exercise download and restoration of both example files. All 13 pages render at desktop and 390 CSS pixels; the prior file-input, keyboard, accessibility-tree and 320-pixel project-reflow checks also passed. No runtime exceptions, missing local resources, unexpected page requests or initial whole-page overflow were reported at the tested widths. This confirms technical pilot readiness, not completed participant testing.

- [Run 198](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48883392563): passed at commit `ec104563570ddfe11a65c9dfc40d478e2622e16e`. All five source tools now support editable local JSON records. The test covers legacy text-note compatibility, saving and reopening faculty workbench and evidence records, invalid-record preservation, attaching the records to a version 2 project bundle, restoring that bundle, retrieving both records and reopening them in their originating tools. All 14 pages passed visible rendering at 1280 and 390 CSS pixels, and the previous file-input, keyboard and 320-pixel project reflow checks passed. No runtime exceptions, missing local resources, external page requests or initial whole-page overflow were reported. This is an automated technical validation, not certification of accessibility or institutional requirements.

## Faculty pilot preparation

The [participant exercise](faculty-pilot.html), [facilitator guide](FACULTY_PILOT.md), two fictional JSON bundles, and optional [feedback worksheet](examples/pilot-feedback.txt) are prepared. Conduct a small, varied faculty/staff pilot using the reviewed build, including keyboard-only and assistive-technology participation where possible. Do not collect real student records, confidential proposals or restricted institutional information. Record usability and interpretation problems separately from enhancements. No pilot participants have been recruited and no feedback has been collected.

## Open release checks

- Retain the passing expanded browser suite as a release gate; rerun after interface changes.
- Complete manual keyboard and assistive-technology review. Accessibility-tree and focus tests do not constitute WCAG conformance or real screen-reader testing. DevTools file selection tests the browser file input, not the operating-system chooser.
- Continue checking the remaining published directory records and dated prerequisite/General Education pilot data. All 23 historical requirement records have been source-compared; retain retrieval dates, editions, scope and incomplete coverage.
- Resolve Atlas's original license and any file-level reuse attribution.
- Verify the deployed preview, relative navigation and privacy boundaries before broad sharing.

Do not publish a build with failing required regression checks. Record the reviewed commit and deployment URL when verification is complete.
