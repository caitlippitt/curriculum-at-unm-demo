# Curriculum Atlas and CEDAR: complementary responsibilities

This is a development scope decision for Curriculum Atlas, not an agreement with the CEDAR team or an announcement of technical integration.

## Product boundary

CEDAR is an existing analytical and catalog-interpretation resource. Atlas is a prospective curricular planning workspace. Faculty, academic staff and administrators should be able to move from an evidenced curricular question to a proposed change, examine its educational and operational implications, consult affected units, document their decisions, and prepare for official curricular review. Atlas should not recreate a CEDAR report, mapping-maintenance interface, catalog scanner, catalog-interpretation review queue, existing-degree pathway explorer, or official degree audit.

The official published catalog, institutional reporting and governance processes retain their respective authority. Neither a reviewed CEDAR interpretation nor a successful Atlas scenario check is approval of a proposed curricular change.

| Work | Preferred resource | Atlas responsibility |
| --- | --- | --- |
| Historical and current student/course/program analytics, demand and projections | CEDAR, with source definitions and scope | Refer to the appropriate report; retain a permitted evidence reference and planning assumptions |
| Program, subject, college and course-code history maintenance | CEDAR mapping and code-history resources | Reuse suitable versioned identifiers and confirmed relationships where available; do not repair source data or infer academic equivalencies |
| Existing catalog capture, interpretation, evidence and pathway visualization | CEDAR catalog scanning, review and Degree Explorer; verify against official catalog | Preserve baseline reference, year, coverage and review status; link out; do not build a parallel scanner or approval queue |
| Prospective degree changes | Atlas | Compare explicitly selected proposed requirements, alternatives, credits, exceptions and student entry scenarios against a recorded baseline |
| Educational alignment | Atlas | Relate program learning outcomes, courses, developmental stages and candidate assessment artifacts |
| Future instructional feasibility | Atlas | Test faculty-entered section, seat, workload and resource assumptions; use CEDAR reports as evidence, not independently generated forecasts |
| Cross-unit coordination | Atlas | Use verified published relationships as starting points for impact questions, consultation, responsibility and transition planning |
| Curricular review and implementation | Atlas plus official UNM resources | Prepare proposal rationale, identify official guidance, preserve decisions and evaluation plans; use Kuali and official bodies for submissions and approval |

## Evidence and identity contract

- Use the official catalog edition, stable program/course identifiers, source links, source retrieval dates, coverage and review status wherever available. Keep a proposed scenario distinct from its baseline. Do not assume a current hash URL identifies an older edition.
- Keep program, award, concentration, subject, academic unit and campus distinct. Follow suitable upstream mapping scope and effective dates. A proposed or unresolved mapping remains unresolved; a similarity in names, course-taking patterns or titles does not establish curricular ownership or equivalency.
- Treat analytical code-history succession, formal course equivalency, requirement-specific substitution, credit sharing, cross-listing and co-requisite relationships as different concepts. A confirmed analytical mapping alone does not approve a substitution for a student or a requirement.
- Use the relevant CEDAR report's population, dataset/term source-extract date, report/definition version, filters, counting unit, cross-list handling, exclusions and limitations when interpreting aggregate evidence. Missing extract dates are unknown. Do not imply a whole dashboard is current because one dataset was updated.
- CEDAR's UNM analytics use MyReports extracts and are not official institutional reporting. Atlas will not reproduce or recalculate headcount, enrollment, graduation, DFW, waitlists, projections, cross-list home-section assignments or mapping decision counts. Use official reporting channels for required reporting.
- Do not distribute student-level records, restricted institutional exports, small-cell counts, personnel information, internal review packets or unpublished proposals through the public repository. Use public, authorized catalog metadata and permitted aggregate evidence only. Keep faculty working scenarios local unless an appropriate institutional storage and access arrangement is established.

## Integration approach

1. Inventory and review upstream public interfaces and licenses. Pin any adopted data to a source revision and edition, with attribution; a public code license does not automatically authorize distribution of every linked institutional artifact.
2. Prefer supported CEDAR formats and maintained catalog/identity references. A local, reviewed import adapter may translate a published or authorized baseline into an Atlas planning scenario. Preserve hierarchical rules, unresolved conditions and source status even if the Atlas evaluator cannot execute them. Never convert omitted evidence into a satisfied requirement.
3. Test differences between the baseline and proposed design. Do not derive institution-wide analytics from private roadmap examples. Preserve the source baseline with downstream planning files; changes in a local planning file do not update CEDAR or the catalog.
4. Discuss a supported, read-only handoff and change/refresh process with CEDAR maintainers and relevant UNM data stewards before any authenticated integration. No scraping protected dashboards, credential sharing, live API dependency, or modification of upstream records is authorized by this scope.
5. Reassess existing Atlas discovery and history pages as CEDAR coverage evolves. Keep only navigation/context, historical source evidence and decision-oriented views that demonstrably add value. Avoid expanding independent catalog inventories or parallel mappings simply to increase coverage.

## Feature gate

Before adding functionality, name the actual faculty planning decision, identify CEDAR or official capabilities that already address its evidence needs, and describe the distinct decision artifact Atlas produces. If the primary function is analytical reporting or catalog interpretation, link to the upstream resource instead. Preserve unsupported rules and state the limits of every scenario check. Use diverse disciplinary cases to verify behavior, not to publish unapproved unit-specific rules.

## Public upstream references

- [CEDAR project](https://cedarplatform.org/) and [public source](https://github.com/cedar-collective/cedar)
- [Degree requirements and observed paths](https://cedarplatform.org/developers/degree-requirements.html)
- [Degree Explorer design rules](https://cedarplatform.org/developers/degree-explorer-rules.html)
- [Catalog scanning](https://cedarplatform.org/developers/catalog-scanning.html)
- [Catalog interpretation and review](https://cedarplatform.org/developers/catalog-normalization.html)
- [Mapping review guide](https://cedarplatform.org/developers/mapping-review-guide.html)
- [Understanding your data](https://cedarplatform.org/users/understanding-data)

The references describe existing capabilities, not a verified API or shared deployment. CEDAR maintainers have not reviewed this Atlas scope decision.
