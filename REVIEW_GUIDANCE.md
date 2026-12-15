# Guided proposal preparation in Review

Review is a **Kuali-aligned proposal preparation workspace**. Faculty first select the type of curricular action, then see an indicative approval pathway, proposal-specific form choices, and all of the applicable fields organized in their published sequence. The active section's fields appear together, while a compact, live proposal outline stays visible alongside the editor. The full working draft can be copied or downloaded.

This workspace bridges the Design and Collaborate work in Curriculum Atlas with preparation for UNM's institutional review. It does not access, submit to, or certify a Kuali form, and it cannot determine current approval routing or deadlines. Faculty must verify the live Kuali fields, conditional questions, document attachments, rules, and approvals with the responsible offices.

## How the visual workspace works

- **Choose a proposal type:** All twelve supported types remain available. The selected type determines the actual source-ordered Kuali-related sections; a concentration uses its distinct form structure rather than a degree form.
- **Set relevant conditions:** Any proposal-specific options, such as course arrangement, new versus revised concentration, or preparation stage, appear under "Choices that shape this proposal." Unrelated controls remain hidden; campus/level context stays in an optional panel.
- **Review the process:** The published route outline appears as numbered, readable steps above the editor. It is a *guide*, not a live Kuali workflow; route qualifications, exceptions and original sources are adjacent in a disclosure.
- **Draft in visible sections:** Selecting a section displays every relevant field for that section, including proposal identifiers where applicable. The question-by-question dropdown has been removed. Academic guidance, practical self-checks and optional examples remain with each field; full source-linked explanations are expandable.
- **Watch the live outline:** The proposal preview lists all source-ordered fields for the selected proposal, with drafted responses and explicit "Not drafted yet" placeholders. A field count indicates how many responses contain text, not whether they are accurate or submission-ready. The plain-text export, including saved responses outside a conditional selection and separate project notes, remains available.
- **Bring forward existing work:** The existing explicit actions to append a faculty-authored program map, program outcomes or consultation notes remain available and never replace existing response text. Browsing examples never writes sample content into a faculty draft.
- **Work on smaller screens:** At desktop widths, section navigation, editor and live outline have independent bounded scrolling. At narrower widths the preview moves below; on phones the sections, editor and preview stack vertically.

Section selection, focus and preview state remain ephemeral. Authored answers and proposal-specific options continue to use the unchanged `project.review.proposal` schema, with separate drafts for each proposal type. Export and autosave behavior remain the same. Reloading starts in the initial relevant section while preserving every saved response.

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

Original examples are labeled illustrative. Verified adaptations from public UNM records are labeled and attributed separately, with identifying details omitted. Current public Kuali packet examples may appear as the short default example where applicable; historical Form B/C examples remain secondary and are explicitly identified as legacy forms. A proposal-review comment is identified as such rather than attributed to a proposer. Sources open the relevant public PDF page when available. See [PUBLIC_PROPOSAL_EXAMPLES.md](PUBLIC_PROPOSAL_EXAMPLES.md) for selection and anonymization decisions.

Each editable narrative field includes a short academic principle and a self-check; fuller examples and original sources are available on demand. Browsing examples does not write sample prose to a response, change the source record, or alter the project. No example establishes approval of the faculty member's proposal.

`pedagogy-guidance.js` supplies concise principles and self-checks for outcomes, assessment, requirements, pathways, preparation, and related topics. Research and institutional sources retain distinct scope labels. The studio does not treat an outcome verb alone as evidence of complexity or pedagogical quality. See [PEDAGOGY.md](PEDAGOGY.md) for the research basis and qualifications. If the optional registry is unavailable, the existing field guidance remains usable.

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

**Use saved program outcomes** appends nonempty faculty-authored program outcome statements from Design only to the program-outcomes response. It does not copy program outcomes into a course outcome or insert illustrative examples. **Use consultation notes** explicitly appends the shared consultation notes to the applicable course or program relationship response. Both actions retain existing prose and avoid adding the identical text again. These are editable snapshots; later Design or consultation changes do not silently rewrite an existing proposal response.

The model allows 20,000 characters per response and 2,000,000 characters in the proposal record. These are Atlas storage safeguards, not Kuali field limits. An invalid update does not replace the previous valid draft. Text is rendered through DOM text/value properties rather than evaluated as HTML. This module has no external submission or message-sending action.

## Code and integration

`proposal-guide-data.js` holds sources, original guidance, examples, options, source-ordered form templates, and fallback self-checks. `proposal-guide-model.js` validates drafts, applies conditional templates, creates concise guidance, and serializes the complete preview. `proposal-guide-app.js` renders every field in the selected source-ordered section, the indicative route, and the live outline, and saves through `AtlasProject`. `proposal-guide.css` scopes the responsive layout to Review.

Data/model load before the project model; the app loads after project integration. The root is `#proposal-guide`. Existing approval control IDs and project saving are reused. Missing retirement choices are appended before restoring a saved retirement selection. The app replaces the old illustrative route renderer and follows existing process change events without a separate state store.

Model API: `blank`, `validate`, `setField`, `setOption`, `template`, `studio`, `microGuide`, `recordExamples`, `preview`. The full template retains its source-oriented sections; `studio(template)` separates administrative fields and returns compact section descriptors without mutating that template. `microGuide(field, registry, optionalExample)` returns a principle, self-check, bounded short example, and relevant research source IDs without touching any draft. `recordExamples(fieldId, typeId, resolvedOptions, registry)` applies both proposal-type and option-specific source scope. A whole-program example about selecting a concentration is excluded from concentration and emphasis requirements.

Browser API: `AtlasProposalGuideApp.render`, `activeTemplate`, `activeSection`, `activeField`, `selectSection`, `selectField`, `sectionForField`, `previewText`, `state`. `sectionForField(id)` identifies the source-ordered section containing a field; all fields for that section are rendered together. The app reads optional `AtlasProposalPedagogy` and `AtlasProposalRecordExamples` globals loaded before it. Public example scope is matched to the current proposal type; `primary:false` legacy records stay secondary.

Stable hooks: `[data-pg-section]`, `#pg-active-section`, `[data-pg-field]`, `[data-pg-option]`, `[data-pg-help]`, `[data-pg-self-check]`, `[data-pg-micro-example]`, `[data-pg-help-details]`, `[data-pg-source]`, `[data-pg-example-next]`, `#pg-preview-toggle`, `#pg-preview`, `#pg-preview-outline`, `#pg-preview-text`, `#pg-copy`, `#pg-download`, and `#pg-use-program-map`. Every response/option has a label and linked help. Section buttons move keyboard focus without changing the site route or saved project.

## Verification and maintenance

Run `node tests/verify-proposal-guide.cjs` for model regressions. The checks cover all proposal types, source-linked guidance and examples, type isolation, immutable updates, conditional answer retention, concentration fields, form versus executive-summary scope, hidden-context isolation, program resource examples, exports, invalid inputs, lossless studio organization, concise pedagogical guidance, and source-preserving public adaptations.

The independent browser gate in `tests/verify-design-review-browser.cjs` exercises the real page, responsive layout, labels, focus, examples, type and option switching, text download, reload, and explicit map use. The integration gate checks populated project exports/imports and browser restart persistence. Shared project tests cover migration and saving.

When forms change, update source references and applicable descriptors together. Recheck concentration/program distinctions, credential-specific questions, source dates, limits, and branch/graduate differences. Keep new suggestions distinguishable from published form fields. Do not claim live-schema verification without reviewing the live form and documenting that review's scope.
