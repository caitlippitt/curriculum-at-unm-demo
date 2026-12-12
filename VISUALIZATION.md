# Curriculum landscape and visualization standards

## Scope and identity
The public source directory is a partial compilation of 439 listings. The analytical unit is the listing, not an official credential identifier, a unique student, or a count of active programs. Academic group keys include campus; department/program keys include campus and academic group. Never merge homonymous units across campuses. 179 listings have a recorded department/program affiliation; 260 do not. Missing affiliations are excluded only at department resolution, and their count is always disclosed. Geography MS and PhD mappings were confirmed from the Graduate Studies program pages, recorded as affiliation sources without importing staff or personal information. The remaining department mappings require systematic catalog reconciliation.

## Topic classification
The auditable dictionary in landscape-model.js maps normalized whole title words and phrases to nonexclusive, project-defined topics. Lowercase, remove diacritics, standardize ampersands and punctuation, and match whole normalized phrases. Every positive topic result can be traced to a program listing, its matched terms, and its public source. This is a title-only discovery technique, not a validated disciplinary taxonomy, CIP classification, course similarity, student demand indicator, or evidence of duplication. Unmatched records remain visible. Do not treat a zero title match as absence of a discipline. Separate award variants contribute separate listings. Unit comparison uses shared topic presence and exact normalized title equality without composite scores or program rankings.

## Figure standards
- Use horizontal bars with a common zero baseline and direct count labels. Avoid 3D, distorted scales and area encodings for precise comparison.
- Use a sequential color scale with readable numeric counts for the matrix; color is redundant, not the sole encoding. Matrix cells lead to evidence. Use a compact topic-specific bar chart on small screens.
- Provide a consistent scope, units, source, coverage note, accessible table equivalents, and downloadable listing evidence. Use text links to actual sources.
- Preserve category meanings and comparison denominators. No artificial history or interpolation. History remains a separate comparable central catalog series.
- Use native buttons, selects, headings, keyboard focus indicators and responsive layouts. Manual mobile, screen reader and cross-browser usability checks remain necessary.
- Avoid labels of redundancy or viability without validated requirements, outcomes, service contribution and contextual review.

## Next data layers
Reconcile each campus and department against the actual catalog, attach verified persistent program IDs and version-specific requirements, use NCES CIP version and crosswalks, and calculate required-course intersections plus directional coverage with transparent denominators. Keep course choice groups and credit rules intact. Distinguish observed listing appearances from approved and implemented changes. Integrate authorized student participation only in appropriate hosting. Do not publish restricted institutional data.

See [department affiliation reconciliation](AFFILIATIONS.md) for added published source mappings and [course relationships methodology](REQUIREMENTS.md) for the separate historical exact-code pilot.

## Comparing differently sized units
The unit comparison can display absolute listing counts or the share of each unit's filtered published listings tagged with a topic. The share is the topic's matching listing count divided by every listing in that unit and current scope, including unmatched titles. Nonexclusive categories may sum above 100%. Shares use a fixed 0–100% scale; counts share a common zero baseline and maximum across displayed topics. The shared-topic view shows only topics observed in both units; the all-observed view includes topics observed in either. A zero is a lack of a title match, not evidence of disciplinary absence. Both views retain exact counts, denominators and source-linked title evidence, without inferring program duplication, curriculum quality or institutional demand.
