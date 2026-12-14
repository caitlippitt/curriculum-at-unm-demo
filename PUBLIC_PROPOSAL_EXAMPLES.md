# Public UNM proposal examples

Reviewed 14 December 2026. The eight brief adaptations in `proposal-record-examples.js` come from three publicly accessible UNM records. They supplement the studio’s original illustrative examples. They are read-only guidance and never populate a user’s draft or change the project schema.

## Selection and presentation

The records were selected for specific, visible drafting moves: explain a preparation gap, write an observable outcome, document a catalog comparison, distinguish common requirements from a pathway choice, or support a resource statement. Publication or a recorded approval is not evidence that a proposal is pedagogically exemplary. No approval claim is used to recommend these examples.

The displayed adaptations omit people, email addresses, proposal identifiers, course codes, program and department names, exact enrollment or budget figures, and distinctive disciplinary details. Wording is paraphrased and shortened. The course-outcome adaptation also changes a general learning verb to an observable action. These are adaptations, not quotations, official model answers, or evidence about a user’s own proposal.

The source links remain transparent and can lead to the original identifiable public record. Removing details from the examples does not make those original records anonymous. No private accounts, authenticated Kuali sessions, restricted archives, or nonpublic materials were used.

Examples from legacy Form B and Form C records explicitly say **“Adapted from a public UNM curriculum proposal (legacy form)”**. They are secondary guidance, not a representation of current Kuali fields or rules. The newer Kuali program examples say **“Adapted from a public UNM proposal”**. The library comment says **“Adapted from a public UNM proposal review”** because it was written during review rather than as a proposer’s response. Original Atlas examples remain labeled **“Illustrative example.”**

Current form guidance is maintained separately in `REVIEW_GUIDANCE.md` and the proposal guide’s official-source registry. A historical record cannot establish current credit thresholds, routing, required fields, deadlines, or text limits.

## Source register

Page numbers below are one-based PDF pages, suitable for a `#page=` URL. Printed packet page numbers are supplied where they differ. The downloaded source PDFs were inspected locally to confirm the locators; they are not redistributed in the repository.

| Source | Public document and date | Example field | Locator |
| --- | --- | --- | --- |
| `regents-2025-12` | [UNM Regents meeting packet](https://regents.unm.edu/meetings/documents/2025/dec_board_of_regents-_full_board_meeting__book-reduced.pdf), 16 December 2025 | Program outcomes | PDF 77 / printed 225 |
| Same packet | Public Kuali proposal | Program requirements | PDF 76 / printed 224; accompanying explanation PDF 81 / printed 229 |
| Same packet | Library review comment dated 15 May 2025 | Resources | PDF 67 / printed 215 |
| `regents-2015-04` | [UNM Regents meeting packet](https://regents.unm.edu/meetings/documents/2015/bor-ebook-2015-04-10.pdf), 10 April 2015 | New-course justification and course outcomes | PDF 325, legacy Form B supporting syllabus |
| Same packet | Legacy Form B supporting investigation | Duplication / related offerings | PDF 330 |
| `faculty-2016-revision` | [UNM Faculty Governance curriculum record](https://facgov.unm.edu/filestore/file:d3thQzOE), dated 31 August 2016 | Program-revision justification | PDF 1, legacy Form C |
| Same record | Supporting resource statement | Resources / consultation | PDF 6 |

The program-requirements adaptation summarizes requirement structure. It is not a published outcome-to-course matrix. The library adaptation preserves the review’s unresolved costs rather than suggesting a confirmed funding commitment. The catalog-comparison adaptation does not invent consultation or establish equivalence between courses.

## Data contract and maintenance

The module exposes `window.AtlasProposalRecordExamples` in the browser and exports the same value in Node. Its `fields` object groups examples by the existing proposal field ID. Each example has its adapted text, explanatory note, source ID, precise locator, page URL, applicable proposal types, and `adapted`, `legacy`, and `primary` flags. `primary: false` keeps historical adaptations secondary; newer program examples may be shown first. Neither flag is a quality rating. `scope.excludeOptions` filters examples against resolved proposal options: the whole-program requirement example is excluded when drafting a concentration or emphasis, where choosing a concentration would describe the wrong curricular scope.

The `sources` registry records document date, retrieval date, scope, form era, base URL, page range, and the SHA-256 of the inspected PDF. `sourceUrl` points directly to the relevant page without duplicating a source packet in the registry. Multiple examples from the same packet share one source attribution budget; all example text and explanatory notes remain brief. The module contains no source-document excerpts or personal contact data.

When adding or revising an example, verify the public primary record and its exact page, keep a clear distinction between a proposer’s response and a reviewer’s comment, minimize identifying details, and retain the source. Do not infer current institutional requirements from these records. Preserve the separation between read-only guidance and saved draft responses.
