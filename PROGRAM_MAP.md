# Program structure map

The default Design view organizes the shared degree inventory into editable program sections. Learning outcomes and Student pathway use the same project. The map deliberately keeps three decisions separate: where a course belongs in the program’s structure, what requirement rule it satisfies, and whether a particular student pathway selects it.

## Faculty workflow

Start from a published program or a blank draft. The six initial headings are a planning template: foundations, gateway/methods, common requirements, advanced study, electives, and culminating work. Graduate programs use graduate-appropriate headings; minors and undergraduate certificates use credential-appropriate headings. Faculty can rename, add or remove every heading. These labels are not claims about UNM’s requirements.

All course and credit entries remain visible, including entries marked **Not selected** in the student pathway. No course is automatically assigned to a section from its number, imported `stage`, title or selection status. The **Courses to place** list makes this initial work explicit. Each course’s **Move** button opens one section selector; other selectors stay closed. A course can appear in one structure section, while its requirement groups may span several sections.

Opening a course name or requirement rule uses the existing shared degree editor. The map has no second course, credit, requirement or term editor. Its actions call `AtlasDesignWorkspace.editCourse(id)`, `editGroup(id)`, `addCourse(kind)`, `addGroup()` or `startBlank()`. Removing a program section returns its entries to Courses to place; it does not delete courses, change rules or change term selections.

## Required courses, choices and source evidence

The displayed role first reflects explicit draft requirement membership: an **All listed** group means Required in draft, and a **Minimum selection** group means Choice in draft. These are working rules; they do not silently become official requirements. Catalog context remains visible when it differs from the draft.

For other named courses, the map reads classified catalog references from the existing connection analysis. Required, specified choice, elective, concentration-specific and unresolved references remain distinct. A concentration-only requirement is not presented as required of every student in the parent program. Unknown roles stay visible as work to review. Provisional credit blocks are clearly labeled.

Catalog role evidence is linked only when the source basis matches the program, concentration and catalog edition, and the draft scope still matches its baseline. A source row whose code was renamed does not inherit a catalog role for its new code. These conditions also make `view()` a conservative source for any Learning outcomes role fallback. This display uses the captured catalog evidence; it does not establish substitutions, transfer equivalence or a complete degree audit.

Requirement summaries read the current degree groups directly. They show all-listed rules, minimum counts, minimum credits, linked selections, exclusions and notes in plain language. A cross-section rule retains its full member list. Empty rules or rules without a minimum remain flagged for review. Available elective credits are never summed and labeled as a required degree total. The only degree minimum displayed is the value explicitly entered in the degree record.

## Data contract

The project stores a nullable `programMap` record. Merely viewing the template does not create or save a map. The first structure edit writes the following versioned record through `AtlasProject.setRecord('programMap', value)`:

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

The other template values are `graduate` and `credential`. The validator accepts up to 24 sections and 2,000 assignments, requires unique section and course identities, rejects unknown fields, and rejects assignments to missing sections. Titles allow 160 characters; section descriptions allow 600. Removing every section is allowed; courses then remain in Courses to place.

Assignments use a course’s persistent `creationId`. Legacy rows without that field use their row ID, kind and normalized code (or title for a credit block). Reusing a deleted row’s `c1` identifier cannot inherit its assignment. New course identity survives code/title edits. Renaming a legacy identity safely returns that entry to the unassigned list instead of guessing a match. Orphan assignments may remain in the saved map for recovery, but they are never displayed as a different course.

The pure model exports `empty`, `validate`, `courseKey`, `templateFor`, `assign`, `renameSection`, `addSection`, `removeSection`, `view` and `toText`. Mutations return validated copies. `view(project, {directory, analysis, evidence})` returns sections, all inventory entries, the unassigned tray, requirement summaries and source review notes. Each entry includes `role` (working display role), `catalog` (qualified source context) and `ruleIds`; no source record is mutated. Callers that derive a learning role may use only `required`, `choice` and `elective`, leaving `concentration`, `unresolved` and `block` undecided.

`AtlasProgramMapApp.summary()` produces a plain-text working map from the active project. The Review guide can offer an explicit **Use program map** action. Nothing automatically overwrites authored proposal text.

## Accessible controls and integration

The app mounts at `#program-map`. Core integration owns the three Design tabs and their panes. Course rows use `[data-pm-row]`; `[data-pm-edit-course]` opens the shared editor; `[data-pm-move-course]` opens a native selector with `[data-pm-course]` and the accessible name “Program section for CODE.” The selected section saves on change, works by keyboard, and retains focus. Roles use `[data-pm-role]` with a `data-role` value.

Section controls use `[data-pm-edit-section]` and `#pm-add-section`. One inline section editor at a time exposes `#pm-section-title`, `#pm-section-description`, `#pm-save-section` and, for an existing section, `#pm-remove-section`. Removal explains the safe reassignment before the button. The layout has two columns on larger screens and one column on phones. Main course and requirement content stays visible; only supporting source conditions use a disclosure.

## Verification

Run `node tests/verify-program-map.cjs`. Its semantic fixtures check full inventory retention, source roles and conditional concentration requirements, template adaptation, section/rule/pathway independence, safe removal, persistent identity, duplicate code visibility, source edition/scope changes, complete cross-section rules, empty rules, import validation and plain-text summaries. Browser integration separately checks accessible controls, shared editor synchronization, project export/import and reload, navigation and mobile layout.
