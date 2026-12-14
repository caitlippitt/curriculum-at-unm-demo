# Organizational navigation in Collaborate

## Purpose and scope

Collaborate separates organizational browsing from curricular comparison. The organization supplies the path from campus to college or school, then to a division where a documented division layer exists, a department or program unit, and a program. Shared courses and catalog-language similarity do not determine where a unit belongs.

`atlas-organization-data.js` supplies the additional division metadata. `atlas-organization-model.js` joins it to the public program directory by the exact campus, college, and department labels. Concentrations retain the parent relationships documented in `program-hierarchy.js`; they do not become independent departments or credentials.

The first published crosswalk covers the College of Arts & Sciences at Main + North Campus. Other colleges and campuses retain their recorded catalog structure without an invented division tier. Organizational browsing includes records with no captured course references, so missing curricular evidence does not make a unit disappear. Joint affiliations retain their original labels.

## Sources and dates

The college's [May 2024 bylaws](https://artsci.unm.edu/assets/docs/as_bylaws_2024-05-07.pdf) explicitly identify Humanities, Social Sciences, and Natural Sciences as its main divisions. The [published dean titles](https://artsci.unm.edu/college/index.html) corroborate those short labels.

Department assignments use the college's [Area Associate Dean Portfolios](https://asinternal.unm.edu/assets/docs/area-associate-dean-portfolios.pdf), excluding its expressly marked exceptions. This is still the roster linked from the college's [public RPT guidance](https://asinternal.unm.edu/faculty/promotion-tenure.html) when checked on December 14, 2026. Its PDF creation and modification metadata date the content to **July 25, 2024**. The later web-server modification timestamp reflects publication, not a verified update to the assignments. This release preserves that distinction and does not claim institutional confirmation of a current division roster.

The crosswalk contains 26 assignments from the ordinary rows of that roster, three assignments whose captured catalog unit labels explicitly name a division, and five placements confirmed by the project owner on December 14, 2026. Representative catalog records for the latter are [English-Philosophy B.A.](https://catalog.unm.edu/#/programs/rJloXemcjq), [Biochemistry B.A.](https://catalog.unm.edu/#/programs/ry2QgQ9o9), and the [Sustainability Studies minor](https://catalog.unm.edu/#/programs/BkWDXx75o5). Their metadata comes from the project's **2026–2027 catalog snapshot captured December 9, 2026**. An explicit interdisciplinary-unit label assigns only that unit; it is not a division roster for the rest of the college.

The published roster places Psychology in its Natural Sciences & Math column. Research-project themes, course subjects, and conventional disciplinary assumptions do not override that source. Source labels are preserved alongside Atlas labels when punctuation or wording differs, including Public Policy / Master of Public Policy and Sociology & Criminology / Sociology.

## Project owner confirmation

On December 14, 2026, the project owner explicitly confirmed these placements for Atlas:

| Recorded label | Confirmed division |
| --- | --- |
| Anthropology | Humanities |
| Spanish & Portuguese | Humanities |
| Public Administration; Economics; Public Administration | Social Sciences |
| Public Administration; Sociology & Criminology; Public Administration | Social Sciences |
| Earth & Planetary Sciences | Natural Sciences |

The Public Administration placements incorporate the project owner's subsequent correction to Social Sciences on the same date. These five placements carry the `owner-confirmed` status and their own dated confirmation source. The public portfolio roster retains its original provenance; the confirmed placements are not attributed to the roster's dean-oversight exceptions. Combined affiliations remain intact as recorded catalog units.

All 34 current A&S unit labels now have placements: 13 in Humanities, 13 in Social Sciences, and eight in Natural Sciences. The current A&S view therefore has no **Division not yet confirmed** group. The model retains that group for any future record without an explicit assignment, so new or unresolved records remain visible.

## CEDAR relationship

CEDAR's public [mapping documentation](https://cedarplatform.org/developers/adr-002-explicit-mapping-files.html) and [UNM unit file](https://github.com/cedar-collective/cedar/blob/main/institution/unm/units.csv) describe program-to-unit and unit-to-college relationships. The published unit schema checked for this release does not supply an A&S division field. Analytic population groups and General Education categories are not administrative divisions.

This file is a small, source-backed Atlas navigation crosswalk. It does not change CEDAR, the catalog, curricular ownership, or program requirements, and it does not establish a live or authenticated CEDAR integration. Suitable confirmed CEDAR identities or organizational relationships can replace the local crosswalk when a versioned, authorized source becomes available.

## Maintenance

The next data review should obtain an updated college division roster and reconcile it with the recorded project-owner confirmations. Each change should retain the source URL, source content date, review date, exact matching label, and the basis for the assignment. Unknown, published, and project-owner-confirmed relationships retain their separate provenance; an access date alone does not make an old source current.

The data exports `version`, `reviewedOn`, a concise `note`, source records, and college mappings. Every assignment carries `sourceIds`, `sourceDate`, and `basis`; any explanatory text used by the interface is in `note`. The current version is `20261214-public-administration-8`, reviewed December 14, 2026.
