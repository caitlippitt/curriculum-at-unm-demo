# Curriculum history: coverage and methodology

## Primary history, 2023–2024 through 2026–2027

The primary `history.html` page covers the reconciled published program and embedded concentration listings for 2023–2024 through 2026–2027, across the five published campus catalogs. Its source is `history-inventory-data.js`, generated with `scripts/build-history-inventory.py` and validated by `tests/verify-historical-inventory.cjs`. The current catalog baseline used elsewhere in Atlas is 2026–2027. The [project integration plan](ATLAS_INTEGRATION.md) requires these scopes to remain consistent across the native views; browsing a historical edition must not silently replace the current project baseline.

The course counts are provisional aggregates of the reconstructed course inventory; the exact published course indexes have not been reconciled. Full reconstructed course record browsing remains in the editable workspace. Missing coverage is not zero. Current program/concentration inventories, reconstructed courses, and older central-summary observations have different counting units and must not be combined as one annual series.

The earlier central-summary comparison remains at `history-summary.html`, backed by `history-data.js`. The methodology below applies only to that retained legacy pilot. It does not describe the coverage of the primary four-edition inventory.

## Legacy central-summary pilot, 2021–2022 and 2022–2023

### Source scope
Two complete central catalog **Degrees and Certificates Offered** summary sections were inspected and transcribed on December 10, 2026. See the [2021–2022 summary](https://catalog.unm.edu/catalogs/2021-2022/degrees-certificates-offered.html) and [2022–2023 summary](https://catalog.unm.edu/catalogs/2022-2023/degrees-certificates-offered.html).

The published baccalaureate lists were identical across the two editions. Master’s, doctoral and certificate lists were compared line by line. The 2021 snapshot was reconstructed from the common labels and the independently observed differences; both snapshots are explicit in history-data.js. Whitespace is normalized; award abbreviations and reported group names are retained.

Count one observation per title × award × academic group × catalog category. A title with two awards is two observations; the same title and award reported under two groups is also two observations. These are not unique credentials. Certificate sections without group headings are deliberately unassigned. Separate branch catalogs, minors, concentrations, dual degree sections, courses and detailed requirements are excluded. Catalog presence is not an active status or evidence of admissions availability.

| Category | 2021–2022 | 2022–2023 |
|---|---:|---:|
| Baccalaureate | 97 | 97 |
| Master's | 87 | 87 |
| Doctoral (research) | 44 | 46 |
| Doctoral (professional practice) | 5 | 6 |
| Undergraduate certificate | 11 | 13 |
| Graduate and post-graduate certificate | 16 | 19 |
| Education specialist | 4 | 4 |
| Total | 264 | 272 |

### Comparison semantics
Exact comparison keys use the four reported fields. "Only in later catalog" and "Only in earlier catalog" describe observed differences; no approvals, discontinuations, renames, transfers or institutional identifiers are inferred. This first-pass comparison found 12 later-only and 4 earlier-only observations. It must not be mixed into the current public directory's count because the sources and scope differ.

During this older pilot's original session, the 2023–2024 through 2026–2027 central summary sections were not extracted into `history-data.js`. That limitation belongs to the legacy summary dataset; the later primary inventory does contain those four editions. An unextracted legacy summary is not zero and must not be filled with a different inventory's counts. Any extension of this specific pilot must use its original central-summary scope, retain source locators and catalog edition, reconcile label variants, and track manual review.

### Extend the legacy model
Maintain catalog-specific observations and source registry separately from future stable program and academic-unit identities. Add confirmed identity links, event dates and supporting evidence in a separate mapping table before labeling changes as revisions, reorganizations or discontinuations. Store course versions and requirement rules separately; no restricted exports in the public repository. Add branch catalogs as explicit scope strata and track their coverage independently.

### Visualization
Paired bars share a zero baseline and common count scale; exact numbers and textual year labels remain visible. Tables, filters and downloadable comparison data are provided. No fabricated annual series, interpolated values, rankings or overlap scores. Test mobile and keyboard use before wider release.
