# Program blueprint

The default Design view presents a compact visual program structure. The blueprint shows the program’s sections and opens one focused detail panel when a faculty member selects a section, the course inventory, or the requirement rules. Learning outcomes and Student pathway use the same project.

The interface keeps three decisions separate: a course’s place in the program’s structure, its requirement role, and its selection or term in a student pathway. Tile position is organizational; the diagram does not assert prerequisites, a verified sequence, or evidence that students achieved an outcome.

## Blueprint and focused work

The six initial headings are a planning template: foundations, gateway/methods, common requirements, advanced study, electives, and culminating work. Graduate programs use graduate-appropriate headings; minors and undergraduate certificates use credential-appropriate headings. Every heading can be renamed or removed, and faculty may add sections. These headings are not claims about UNM’s requirements.

Each real section tile shows its assigned entry count, qualified role counts, and a few actual course labels. Selecting it opens that section’s courses and the requirement rules that use them. The full curriculum and all rules are not repeated beneath the diagram. **Courses to place** opens the unassigned inventory; the inventory count opens every entry; **Requirement rules** opens the complete rule list. A course search appears for larger lists, and the list has a bounded scroll area.

Every course and credit entry remains available, including entries marked **Not selected** in the student pathway. No section is assigned from a course number, imported `stage`, title, or selection status. In a section, **Choose courses for this section** opens the unassigned entries with a direct **Place here** action. In the general inventory, **Move** opens one native section selector at a time. A course belongs to one structure section, while its requirement groups may span sections.

Course names and requirement titles open the existing shared editor. The blueprint has no duplicate course, credit, requirement or term state. Removing a section returns its entries to Courses to place without deleting courses, changing requirements or changing pathway selections.

## Read-only illustration

An untouched starter without authored section assignments initially shows **Illustrative example**. **Your map** switches to its actual structure. Authored maps open in Your map, and either view can be revisited without changing saved work. A project without a degree inventory offers the illustration alongside actions to choose a published program or start a blank map.

The illustration has a distinct warm color, dashed tile outlines, an **Illustrative · read-only** badge, and abstract labels such as “Methods option A.” It presents possible course-group patterns and design questions. It has no course codes, course IDs, credits, prerequisites, or term assignments. Opening an illustrative tile gives an example rule and a question for faculty discussion; **Organize your courses** returns to the real inventory. The illustration cannot be edited, imported as a map, or copied into a proposal summary.

`AtlasProgramMap.illustration(template)` returns separate `illustrative-program-structure` data. Its sections contain `patterns`, not inventory `entries`. Illustration state is transient and never enters the project record. This distinction is tested explicitly.

## Requirements and source evidence

Role counts summarize inventory entries with each displayed role. They are not minimum course counts, minimum credit requirements, or counts of students’ selected courses. Credit blocks and duplicate codes remain visible; available elective credits are never summed into a degree minimum. The only degree minimum displayed is the value entered in the degree record.

Explicit draft requirements take precedence: membership in an **All listed** group means Required in draft, and membership in a **Minimum selection** group means Choice in draft. Source context remains visible when it differs. Other named courses use the existing classified catalog references, distinguishing required, specified choice, elective, concentration-specific, and unresolved roles. A concentration-only requirement is not promoted to a universal parent-program requirement.

Catalog roles require matching source program, concentration and catalog edition, together with a draft scope that still matches its baseline. A renamed source row does not inherit a catalog role for its new code. Catalog evidence does not establish substitution, transfer equivalence, or a complete degree audit. Detailed source conditions remain in one supporting disclosure.

Plain-language rule summaries read the existing degree groups. They preserve all-listed rules, minimum counts, minimum credits, linked selections, exclusions, and notes. Cross-section rules retain their full member lists. Incomplete rules remain flagged for review.

## Persisted data contract

The nullable `project.programMap` record is unchanged. Viewing a template or illustration does not save a map. The first structure edit writes a validated record through `AtlasProject.setRecord('programMap', value)`:

```json
{
  "version": 1,
  "template": "undergraduate",
  "sections": [
    {
      "id": "section-1",
      "title": "Lower division foundations",
      "description": "Faculty-editable section purpose."
    }
  ],
  "assignments": [
    { "courseKey": "creation:course:example", "sectionId": "section-1" }
  ]
}
```

Other template values are `graduate` and `credential`. The validator accepts up to 24 sections and 2,000 assignments, requires unique identities, rejects unknown fields, and rejects assignments to missing sections. Titles allow 160 characters and descriptions 600. All sections may be removed; the inventory remains in Courses to place.

Assignments use a course’s persistent `creationId`. Legacy rows use the row ID, kind, and normalized code, or the title for a credit block. A recycled `c1` cannot inherit a deleted row’s assignment. A persistent identity survives title/code edits. A renamed legacy identity returns safely to the unassigned inventory. Orphan assignments may remain for recovery but are never shown as another course.

The pure model exports `empty`, `validate`, `courseKey`, `templateFor`, `assign`, `renameSection`, `addSection`, `removeSection`, `view`, `toText`, `roleCounts`, and `illustration`. Mutation functions return validated copies. `view(project, {directory, analysis, evidence})` returns the full real inventory, sections with role counts, rules and source notes. No catalog record is changed.

`AtlasProgramMapApp.summary()` and `toText()` contain only the actual project. The Review guide may add that text through its explicit **Use program map** action. Viewing an illustration never changes proposal text.

## UI and integration contract

The app mounts at `#program-map`; root integration owns the three Design views and the shared editor. The blueprint is `#pm-blueprint`, with real `[data-pm-tile]` buttons and separate illustrative `[data-pm-illustration]` buttons. `#pm-mode-map` and `#pm-mode-example` switch views. Only one `#pm-detail` panel is rendered. Selecting a tile or inventory control focuses its heading; native buttons and selectors support keyboard use without dragging.

The inventory controls are `#pm-browse-courses`, `#pm-show-unassigned`, and `#pm-show-requirements`. Existing course selectors remain within the focused panel: `[data-pm-row]`, `[data-pm-edit-course]`, `[data-pm-move-course]`, and the active `[data-pm-course]` selector. A targeted tray uses `[data-pm-assign-course]` for **Place here**. Role labels retain `[data-pm-role]` and `data-role`/`data-basis` qualifiers.

Section details expose `[data-pm-edit-section]`; `#pm-add-section` opens a new section form. The form uses `#pm-section-title`, `#pm-section-description`, `#pm-save-section`, and `#pm-remove-section`. Removal explains the safe reassignment. Course and requirement edit launchers use stable IDs `pm-course-<id>` and `pm-requirement-<id>` for returning focus after shared edits.

Root may open the relevant context before restoring editor focus with:

```js
AtlasProgramMapApp.showSection(sectionId, {focus: false});
AtlasProgramMapApp.showInventory('all', {focus: false});
AtlasProgramMapApp.showInventory('unassigned', {targetSection: sectionId});
AtlasProgramMapApp.showRequirements({focus: false});
```

`AtlasProgramMapApp.state()` returns the transient mode and active panel for UI verification. Optional pedagogical copy is read from `AtlasProposalPedagogy.programMap.principle` and `.selfCheck`. It adds no persisted state.

## Verification

Run `node tests/verify-program-map.cjs`. Semantic fixtures cover full inventory retention, source roles, conditional concentration references, template adaptation, independent structure/rule/pathway choices, safe removal, persistent identity, duplicate visibility, source scope changes, cross-section rules, incomplete rules, import validation and text summaries. The visual additions test qualified role counts and prove that read-only illustrations cannot mutate, import into, or appear in summaries of the real project. Browser checks cover focused panels, placement actions, keyboard use, shared editing, project round-trips and responsive layout.
