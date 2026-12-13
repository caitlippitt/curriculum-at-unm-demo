# Program requirements and curricular relationships

## Current baseline, 2026–2027

Atlas's common current baseline is the 2026–2027 catalog. The current program directory and the full published requirement fields in `workspace/public-requirements-full/`, including the concentration index, are separate from the older course-relationships pilot. Current requirements retain their program identity, edition, source fields, narrative rules, nested choices, and concentration associations. The [project integration plan](ATLAS_INTEGRATION.md) joins this current baseline to native requirements, Design, Collaborate, and Review; implementation and acceptance status are recorded there.

Primary current relationship views must use declared 2026–2027 evidence. Preserve whether a course reference is required, optional or part of a choice, specific to a concentration, or a prerequisite. Do not classify every reference as a universally compulsory degree requirement. Importing a program into Design must preserve the source baseline and any unresolved rules separately from faculty-authored changes. Shared references, cross-listing, substitutions, formal equivalencies, and student credit applicability remain different claims.

The primary history series covers 2023–2024 through 2026–2027 as documented in [HISTORY.md](HISTORY.md). Historical availability does not establish a fully normalized requirement-rule model for every edition. A current view must not silently fall back to the legacy 2021–2022/2022–2023 pilot when an individual source field is unresolved.

## Legacy course-relationships pilot

The remaining sections document the historical dataset in `requirements-data.js` and its compatibility views. They are preserved as evidence of that pilot's scope, not as the current catalog coverage statement for Atlas.

### Coverage

Twenty-three captured program versions from the public UNM catalogs: 21 in 2022–2023 and two in 2021–2022, across ten academic departments. The original Geography, Earth and Planetary Sciences and Community and Regional Planning pilot is retained. Twelve additional 2022–2023 records cover Biology BA/BS, Chemistry BA/BS, Mathematics BS, Statistics BS, Psychology BA/BS, Sociology BA, Criminology BA, Economics BA and Computer Science BSCS. These are historical catalog observations and not current requirements.

Sources:
- [2021–2022 UNM Catalog · Geography and Environmental Studies · Undergraduate Program](https://catalog.unm.edu/catalogs/2021-2022/colleges/arts-sciences/geography-environmental-studies/undergraduate-program.html)
- [2022–2023 UNM Catalog · Geography and Environmental Studies · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/geography-environmental-studies/undergraduate-program.html)
- [2022–2023 UNM Catalog · Earth and Planetary Sciences · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/earth-planetary-sciences/undergraduate-program.html)
- [2022–2023 UNM Catalog · Community and Regional Planning · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/architecture-planning/community-regional-planning/undergraduate-program.html)

- [2022–2023 UNM Catalog · Biology · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/biology/undergraduate-program.html)
- [2022–2023 UNM Catalog · Chemistry and Chemical Biology · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/chemistry-chemical-biology/undergraduate-program.html)
- [2022–2023 UNM Catalog · Mathematics and Statistics · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/mathematics-statistics/undergraduate-program.html)
- [2022–2023 UNM Catalog · Psychology · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/psychology/undergraduate-program.html)
- [2022–2023 UNM Catalog · Sociology · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/sociology/undergraduate-program.html)
- [2022–2023 UNM Catalog · Economics · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/arts-sciences/economics/undergraduate-program.html)
- [2022–2023 UNM Catalog · Computer Science · Undergraduate Program](https://catalog.unm.edu/catalogs/2022-2023/colleges/engineering/computer-science/undergraduate-program.html)

### Representation

Each version has a catalog edition, label, award, department, source locator, explicitly named compulsory course codes, other requirements and a scope note. Other requirements are summarized as text in this pilot; elective choice rules and credit logic have not yet been normalized. A code with a star marker is stored without the marker. The original catalog remains the authority.

No course is treated as universally required merely because it is one alternative, appears in a range, is an admission prerequisite, or is required by one concentration. Geography comparisons cover major/minor requirements. EPS/ENVS comparisons also include explicit supporting math and science courses. BAEPD covers only the common core, not concentration-specific requirements. General Education requirements are not expanded into course codes. These heterogeneous scopes are explicit in each record; do not compare the ratios as whole-degree equivalence.

### Metrics

Exact shared course codes, directional fractions of each captured compulsory set, and Jaccard intersection/union are transparent calculations. Course codes are not persistent identities: renumbering, cross-listed equivalents and substitutions need a reviewed mapping. The catalog course entry documents GEOG 419 [471]; the raw code change is visible rather than automatically counted as a new course. Do not interpret zero as absence of disciplinary overlap. No composite redundancy score, closure recommendation or inference from enrollment is included.

Remaining work for this historical pilot includes normalizing choice-group logic and credit constraints, adding verified cross-listings and stable course identities, and extending verified historical requirement versions. The later current requirements layer is maintained separately; do not treat this old pilot's extraction backlog as a statement that current catalog sources are unavailable. Pilot figures retain their source, edition, scope, direct values, keyboard controls, accessible tables or labeled text, and CSV exports. Current integration testing is tracked in `ATLAS_INTEGRATION.md`.


### Cross-unit course use and conservative choice handling

The course-use index is calculated separately within each catalog edition. For each captured compulsory code it counts distinct program version IDs and distinct reported academic departments. A program version contributes at most once per code. Bars encode distinct academic units on a shared zero-based scale and have numeric labels; exact tables and program evidence are available. These counts measure observed requirement references, not sections, student registrations, instructional workload, exclusive offering-unit ownership, demand or redundancy. Multiple awards in one department contribute one unit to the department count.

The additional extraction excludes general chemistry lecture alternatives, a CS programming substitution, an explicit mathematics concentration exception and the ambiguous common linear algebra requirement. Biology's two general chemistry labs are retained because both lecture alternatives require the same labs. Supporting choices and credit constraints are summarized rather than expanded into invented compulsory codes. The older records have not been comprehensively re-audited against every choice and substitution. All records retain the applicable historical source and scope. Full annual extraction and program/course identity reconciliation remain outstanding.
