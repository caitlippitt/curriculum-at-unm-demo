# Curriculum Atlas at UNM: release verification

This record distinguishes verified evidence from open release questions. Atlas is an independent planning resource, not an official catalog, institutional analytics service, degree audit or proposal submission system.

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

## License and provenance

The CEDAR MIT notice in [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) matches upstream LICENSE (Git blob fc8a083180aafedb08a8ff180bf5a2ccfe4373b3). This is not a complete code-provenance audit. Atlas's original project license remains a separate owner decision; a software license does not authorize distribution of protected data.

## Validation history

- [Run 144](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48866798291): integrated model and browser tests passed, covering 12 pages at 1280 and 390 CSS pixels.
- [Run 146](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48866881756): passed after project-review documentation updates.
- [Run 148](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48867395162) and [run 150](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48867651815): expanded file/keyboard test timed out during map attachment; all model tests passed. The second run reported the preceding removal message and no focused element.
- [Run 151](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48868646644): expanded test failed at explicit Chromium focus; all model tests passed.
- [Run 152](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48870494110): confirmed real file reads and restore/cancel but failed the accessibility-tree check; diagnostics showed the attachment button was not visibly rendered.
- [Run 156](https://github.com/caitlippitt/curriculum-at-unm-demo/actions/runs/48876004342): passed at commit `7a8e13fe5f1bd6e82c3f3467f9848b04d41f7b07`. The hub-only fallback CSS was scoped to the hub, restoring standalone main content. The new browser regression requires visible main content on all 12 pages at 1280 and 390 CSS pixels. Actual local file reads, invalid-file preservation, restoration cancellation, accessible attachment names, keyboard activation/focus, skip-link navigation and 320 CSS-pixel project-review reflow passed. No runtime exceptions, missing local resources, external page requests or initial whole-page overflow were reported at the tested widths.

## Open release checks

- Retain the passing expanded browser suite as a release gate; rerun after interface changes.
- Complete manual keyboard and assistive-technology review. Accessibility-tree and focus tests do not constitute WCAG conformance or real screen-reader testing. DevTools file selection tests the browser file input, not the operating-system chooser.
- Continue checking published source records and retain retrieval dates, editions, scope and incomplete coverage.
- Resolve Atlas's original license and any file-level reuse attribution.
- Verify the deployed preview, relative navigation and privacy boundaries before broad sharing.

Do not publish a build with failing required regression checks. Record the reviewed commit and deployment URL when verification is complete.
