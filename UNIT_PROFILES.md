# Academic-unit profile pilot

The public profile joins the existing published directory and historical requirement records by exact reported department name; this is a view, not a new source dataset. It defaults to Geography & Environmental Studies, and offers any mapped unit from the two source layers. Academic-unit names are not permanent institutional IDs. Unmapped records are retained in the source inventory, not assigned here.

For each unit the page displays source-linked listings, versioned captured compulsory course codes and other rule notes, and exact shared code references to other academic units in the selected historical edition. The course-impact lookup searches all captured program versions in that edition. Absence of a reference is not evidence of no dependency. No ownership, demand, causation, redundancy or program viability score is inferred.

Current published directory listings are not an authoritative active-program inventory. Historical requirement observations do not represent current degree requirements. The Registrar's 2026–2027 catalog is identified, but the detailed current GES requirements were not retrievable as readable text in this development pass. Future requirements, unpublished proposals, and institutional data are not imported.

## Development milestones

- Public directory and unit affiliation mapping: established, partial coverage.
- Historical inventory: 2021–2022 and 2022–2023 pilot; later editions require source extraction.
- Requirement comparison and cross-unit code lookup: pilot established; expand editions, normalize elective/prerequisite logic and resolve code identity.
- Integrated public unit profile: implemented in this branch using existing data.
- Review resources: evidence questions and links established; verify process guidance with institutional authorities.
- Restricted data: separate local-only pilot; no exports, derived counts, student records or credentials in this repository.
- Release gate: verify browser interaction, mobile layout, source accuracy, accessibility and Pages deployment before merging changes.

Next priority: authoritative versioned current requirements and course prerequisite/corequisite rules; then broader coverage of A&S and other academic units. Keep explicit unresolved mappings, evidence scopes and data freshness for every dataset.

## Course-change evidence lookup

The interactive lookup uses exact code matches and preserves three independent evidence layers: captured compulsory program requirements for the selected historical edition; selected Geography prerequisite/pre-or-corequisite rules from 2022–2023; and selected General Education observations dated 2026–2027. Prerequisite data for 2022–2023 are not silently carried backward or forward to other editions. Alternative (OR) options and separate permission restrictions are visible in the full rule. The lookup does not expand elective ranges, infer current program ownership, traverse indirect dependencies, calculate curricular complexity, or identify every program affected by a change. No match is not evidence of no impact. See dependency-data.js for source locators.

The consultation checklist is a local, unsaved planning aid; CEDAR and Kuali remain authoritative for their respective institutional processes and data. Review current catalog sources and discuss potential effects with affected units.
