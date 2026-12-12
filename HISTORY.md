# Historical inventory update

The main `history.html` page now covers the reconciled published program and embedded concentration listings for 2023–2024 through 2026–2027, across the five published campus catalogs. The course counts are provisional aggregates of the reconstructed course inventory; the exact published course indexes have not been reconciled. Full reconstructed course record browsing remains in the editable workspace. The earlier central-summary comparison is retained at `history-summary.html`. Missing coverage is not zero. The projection is generated with `scripts/build-history-inventory.py` using the maintained source archive and validated by `tests/verify-historical-inventory.cjs`.

# Curriculum Over Time: pilot methodology

## Source scope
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

## Comparison semantics
Exact comparison keys use the four reported fields. "Only in later catalog" and "Only in earlier catalog" describe observed differences; no approvals, discontinuations, renames, transfers or institutional identifiers are inferred. This first-pass comparison found 12 later-only and 4 earlier-only observations. It must not be mixed into the current public directory's count because the sources and scope differ.

The 2023–2024, 2024–2025, 2025–2026 and 2026–2027 catalogs are linked by the Registrar, but their summary inventories could not be retrieved as readable structured text in this session. They are marked not extracted, never zero. For subsequent extraction, use the same central summary scope, retain source locators and catalog edition, reconcile label variants and track manual review. Do not infer missing entries from a different directory.

## Extend the model
Maintain catalog-specific observations and source registry separately from future stable program and academic-unit identities. Add confirmed identity links, event dates and supporting evidence in a separate mapping table before labeling changes as revisions, reorganizations or discontinuations. Store course versions and requirement rules separately; no restricted exports in the public repository. Add branch catalogs as explicit scope strata and track their coverage independently.

## Visualization
Paired bars share a zero baseline and common count scale; exact numbers and textual year labels remain visible. Tables, filters and downloadable comparison data are provided. No fabricated annual series, interpolated values, rankings or overlap scores. Test mobile and keyboard use before wider release.
