# Guided proposal preparation in Review

Review starts with **Approval process and Kuali**, followed by one continuous proposal worksheet. The proposal selector determines the guidance shown. Course, program, campus, and preparation options appear where relevant. Faculty can go directly to a section, draft responses beside illustrative examples, preview the resulting proposal, and copy or download the draft.

The worksheet prepares content for the official process. It does not connect to Kuali, submit a proposal, attach a file, determine approval, or certify compliance with the current form. Mandatory fields, field limits, conditional questions, routing, and deadlines must be checked in the live institutional form and with the responsible offices.

## Source basis and scope

Public materials were reviewed on December 14, 2026. The principal form references are the Registrar's July 2023 guides. The route overview uses the August 2022 flowcharts. Source dates and scope are visible in the worksheet.

| Source | What it supports |
| --- | --- |
| [Registrar course proposal guide, July 2023](https://registrar.unm.edu/faculty--staff-resources/courses_kuali_guide.pdf) | Course field sequence, catalog identity, syllabus, credits, repeatability, grading, curricular use, AOA, prerequisites, restrictions, goals, outcomes, duplication, resources, and final checks; revision and retirement actions. |
| [Registrar program proposal guide, July 2023](https://registrar.unm.edu/faculty--staff-resources/programs-kuali-guide-rev-july23.pdf) | Program identity and classification, course composition, executive-summary preparation, related proposals, shared-credit identities, catalog wording, admission and completion rules, licensure, degree requirements, options, pathways, outcomes, revision, and retirement. |
| [Registrar concentration proposal guide, July 2023](https://registrar.unm.edu/faculty--staff-resources/concentrations-kuali-guide-rev-july23.pdf) | The separate concentration form: proposal information, effective term, justification, associated forms, linked degree, concentration name and level, and requirements. |
| [Registrar curriculum and catalog tips](https://registrar.unm.edu/faculty--staff-resources/curriculum-and-catalog.html) | Practical preparation, syllabus consistency, approval-unit selection, and AOA versus section-level scheduling. |
| [Approval flowcharts, August 2022](https://registrar.unm.edu/faculty--staff-resources/curriculum-approval-flowcharts.pdf) | Condensed published route outlines, including branch technical curricula and adoption. They are not live routing results. |
| [Arts & Sciences submission guidance, June 2024](https://artsci.unm.edu/college/assessment/kuali-submission-guide_june2024.docx) | Additional narrative-writing guidance, labeled college-specific rather than imposed as a university requirement. |
| [Arts & Sciences curriculum-map template](https://artsci.unm.edu/college/assessment/curriculum-map-template_academic-programs.docx) | Supporting curriculum-map guidance, identified as college-specific. |
| [Graduate Studies proposal resources](https://grad.unm.edu/resources/faculty-and-staff/senate/curriculum-forms-submission.html) | Graduate preparation and advanced or paired-course expectations. |
| [Common course numbering](https://registrar.unm.edu/faculty--staff-resources/ccn.html) and [Registrar resources](https://registrar.unm.edu/faculty--staff-resources/index.html) | Current institutional forms and related processes. |

Headings use published names where available or group related published fields into a drafting area. An Atlas text area does not replicate a Kuali rule builder, linked-record field, checkbox, or file upload. Faculty must use the correct structured field and attach actual documents in Kuali. No unverified official word or character limit is enforced; conflicting public descriptions of the description limit are not turned into an application requirement.

All examples are original, fictional drafting examples from varied disciplines, not approved proposals. Narrative areas generally have two or three examples, with one visible at a time. Each explains why its detail is useful. Cycling examples never writes sample prose into a response or changes the project.

## Conditional guidance

The selector supports new courses, course revisions, new undergraduate degrees, new graduate degrees, program or concentration revisions, shared-credit pathways, certificates, non-curricular catalog edits, minors/concentrations/emphases, branch adoption, course retirement, and program retirement.

| Selection | Behavior |
| --- | --- |
| Course | Course level appears; program level is hidden. General Education context appears for lower division or unspecified level. CCN documentation appears for lower division. |
| Double-numbered or starred course | Additional graduate-work guidance appears. Standalone graduate courses receive separately worded graduate learning and assessment guidance. |
| Variable/repeatable credit, non-standard grade mode, AOA, new subject | The relevant additional questions appear near their course sections. New-subject requests apply only to new-course preparation. |
| New degree or certificate | Defaults to **Kuali program form**, including classification, composition, requirements, and outcomes from the published guide. |
| Executive-summary planning before Kuali | A shorter Atlas preparation worksheet explicitly distinguished from the initial Kuali form. Full-form answers remain saved while this view is selected. |
| New or revised concentration | Uses the concentration guide's shorter set of fields. Program revision includes a **Which record are you changing?** choice. Ordinary program fields are not presented as concentration fields. |
| Minor or emphasis | Supplemental outcomes and pathway work is labeled optional Atlas planning. The published Learning Outcomes field is identified as applying to degrees and certificates. Emphasis preparation is coordinated with the parent program. |
| Licensure | Relevant documentation guidance appears when selected. The worksheet makes no regulatory determination. |
| Shared credit | Identifies the two degrees, admission stages, eligible credit, units, limits, and each degree's remaining requirements. It does not assume admission or approval. |
| Retirement | Covers rationale, dependencies, and documented completion arrangements; it does not invent a live retirement route. |
| Non-curricular catalog edit | Shows the short catalog worksheet and hides unrelated course, campus, and program controls. |

Hidden context remains saved but cannot affect another proposal family's route. A previously selected graduate program level cannot add graduate course review to an undergraduate course proposal. The old sample-catalog-cycle selector is hidden; an editable effective term and year is provided in the draft.

Supporting-proposal content and optional Atlas prompts are labeled in both the worksheet and the exported text. Executive-summary components are not presented as separate verified form fields. Program resource examples address recurring costs, instructional and advising capacity, course availability, library support, facilities, and effects on the existing curriculum.

## Saving, preview, and the program map

The existing Atlas project stores each proposal type's answers and options separately:

```json
{
  "version": 1,
  "drafts": {
    "newcourse": {
      "fields": {"justification": "Faculty-authored response"},
      "options": {"course-arrangement": "single"}
    },
    "programchange": {
      "fields": {"justification": "A separate program response"},
      "options": {"program-change-kind": "program"}
    }
  }
}
```

This object is at `project.review.proposal`. Existing review discussion notes and approval context remain separate; guide edits never replace them. The shared project model migrates version 1 projects by adding a blank proposal record. Normal project export/import includes every proposal draft.

A conditional selection hides irrelevant inputs without deleting their answers. Text exports include nonempty hidden answers under **Saved responses outside the current selection**, so faculty can decide which material belongs in the final proposal. The preview, clipboard text, and downloaded `.txt` use the same serialization. Examples are excluded. Clipboard failure shows and selects the readable preview for manual copying.

**Use program map** is an explicit action beside the requirements draft. It adds the current Design map, exact draft rule summaries, course roles, and unresolved source notes. It retains existing prose and avoids appending an identical map twice. It neither converts text to certified Kuali rule syntax nor marks source conditions resolved. Faculty choose whether to add a new version after editing the map.

The model allows 20,000 characters per response and 2,000,000 characters in the proposal record. These are Atlas storage safeguards, not Kuali field limits. An invalid update does not replace the previous valid draft. Text is rendered through DOM text/value properties rather than evaluated as HTML. This module has no external submission or message-sending action.

## Code and integration

`proposal-guide-data.js` holds sources, original guidance, examples, options, and base templates. `proposal-guide-model.js` validates drafts, applies conditional templates, creates qualified route outlines, and serializes a preview. `proposal-guide-app.js` renders the worksheet and saves through `AtlasProject`. `proposal-guide.css` scopes layout and responsive styling to Review.

Data/model load before the project model; the app loads after project integration. The root is `#proposal-guide`. Existing approval control IDs and project saving are reused. Missing retirement choices are appended before restoring a saved retirement selection. The app replaces the old illustrative route renderer and follows existing process change events without a separate state store.

Model API: `blank`, `validate`, `setField`, `setOption`, `template`, `preview`. Browser API: `AtlasProposalGuideApp.render`, `activeTemplate`, `previewText`, `state`. Templates expose their sections, fields, options, visible controls, and qualified route. Returned descriptors can be edited without mutating shared source guidance.

Stable hooks: `[data-pg-field]`, `[data-pg-option]`, `[data-pg-help]`, `[data-pg-source]`, `[data-pg-example-next]`, `#pg-preview-toggle`, `#pg-preview-text`, `#pg-copy`, `#pg-download`, and `#pg-use-program-map`. Every response/option has a label and linked help. Section buttons move focus within the worksheet without interfering with site routing.

## Verification and maintenance

Run `node tests/verify-proposal-guide.cjs` for model regressions. The checks cover all proposal types, source-linked guidance and examples, type isolation, immutable updates, conditional answer retention, concentration fields, form versus executive-summary scope, hidden-context isolation, program resource examples, exports, and invalid inputs.

The independent browser gate in `tests/verify-design-review-browser.cjs` exercises the real page, responsive layout, labels, focus, examples, type and option switching, text download, reload, and explicit map use. The integration gate checks populated project exports/imports and browser restart persistence. Shared project tests cover migration and saving.

When forms change, update source references and applicable descriptors together. Recheck concentration/program distinctions, credential-specific questions, source dates, limits, and branch/graduate differences. Keep new suggestions distinguishable from published form fields. Do not claim live-schema verification without reviewing the live form and documenting that review's scope.
