# Curricular connections

The Collaborate view (`index.html#view=collaboration`) opens a selected-program map. Select a surrounding program to see the basis of the relationship, considerations for comparing the curricula, named courses in common when captured, and source links. Program directory and requirement pages link directly to the same map with the selected public program identity.

## Coverage

The Geography B.S. (`868266ab8d980aa6`) and Geography B.A. (`0b8a8b54b09b795d`) each have five explicitly sourced external disciplinary connections: Environmental Science, Environmental Planning and Design, Statistics, Anthropology, and Computer Science. The B.A./B.S. relationship is an additional same-field connection and is not counted as a separate discipline.

These disciplinary relationships are editorial interpretations of official UNM program descriptions. They are not approved transfer arrangements, shared-credit agreements, recommendations for a particular student, or institutional classifications. The source register is `program-connections-data.js`, including URLs and the December 13, 2026 review date. Disciplinary links are available in either direction; this does not establish equivalent requirements.

Other parent offerings can be selected from the same directory. Additional candidates use exact named-course intersections within the selected program's campus and credential category. The view shows up to six related programs. Explicit disciplinary connections appear first; remaining spaces use the largest named-code intersections, with program title as a deterministic tie-break. This ordering is a navigation aid, not an academic similarity score. Programs without captured connections receive an explicit coverage message and a link to their requirements.

## Course evidence

The course source is the existing 2026–2027 `AtlasVisualCourseReferences` projection, generated from public structured requirement fields. Its provenance and regeneration checks remain unchanged. The map unions named references from a parent and its nested concentrations, then compares exact codes. It does not expand course ranges, substitute equivalent courses, interpret every choice rule, or compare a student's transcript.

The selected-connection panel labels shared references as including required and optional courses. It identifies when at least one shared code depends on a concentration record. Absence of a shared code is not displayed as proof of no curricular overlap: elective ranges, substitutions, permissions and incomplete source fields can affect applicability.

In the initial Geography example, ten named codes occur in both parent records. The B.S. record has ten captured codes and the B.A. has thirteen. The courses in common do not imply identical curricula or ten automatically transferable degree requirements. The published 2026–2027 snapshot is separate from proposed Fall 2027 revisions.

Solid lines indicate captured courses in common. Dashed lines indicate a sourced disciplinary connection with no exact overlap established by this projection. Line length and position have no quantitative meaning. Line emphasis indicates selection only.

## Interface and routes

The map uses native HTML buttons and a program selector; SVG connectors are decorative. Program labels and details remain available without relying on a canvas chart or hover. The layout uses the component's width for both responsive layout and connector geometry. The hidden Collaborate view redraws after it becomes visible. Keyboard activation and phone touch targets use the same selection behavior.

Shareable routes use `?connectionsFor=PROGRAM_ID&connection=RELATED_ID#view=collaboration`. They contain public catalog identities only. Selection, reload and browser history retain the context. A concentration ID resolves to its parent program; no concentration is presented as a separately awarded credential. The requirements page opens at the top-level workspace and offers a link back to the relevant map.

Detailed collaboration resources remain under “More collaboration tools.” Formal review guidance and the Approval process view retain their separate purpose. The connection map does not establish an official Kuali workflow or approval decision.

## Validation

`tests/verify-program-connections.cjs` checks catalog identity integrity, five distinct external disciplines, exact shared-course evidence and concentration handling. `tests/verify-browser.cjs` exercises selection, program-specific requirements links, responsive connectors, touch and keyboard use, direct routes, reload and browser Back. The existing public release gate includes these checks.
