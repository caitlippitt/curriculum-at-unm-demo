/* Short, deidentified adaptations of public UNM records. See PUBLIC_PROPOSAL_EXAMPLES.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasProposalRecordExamples = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const regents2025 = 'https://regents.unm.edu/meetings/documents/2025/dec_board_of_regents-_full_board_meeting__book-reduced.pdf';
  const regents2015 = 'https://regents.unm.edu/meetings/documents/2015/bor-ebook-2015-04-10.pdf';
  const faculty2016 = 'https://facgov.unm.edu/filestore/file:d3thQzOE';
  const legacyLabel = 'Adapted from a public UNM curriculum proposal (legacy form)';
  const sources = {
    'regents-2025-12': {
      label: 'UNM Regents public meeting packet, December 2025',
      url: regents2025,
      kind: 'Public Kuali proposal packet',
      scope: 'Program proposal and its library review; the review comment is identified separately.',
      documentDate: '2025-12-16',
      accessed: '2026-12-14',
      locator: 'PDF pages 67, 76–77, and 81; printed pages 215, 224–225, and 229',
      sha256: '58b9fabbd79f9dcfa1df0412dd492129aa1f96b50e1aabe3b4ec091629c838ba'
    },
    'regents-2015-04': {
      label: 'UNM Regents public meeting packet, April 2015',
      url: regents2015,
      kind: 'Legacy Form B and supporting syllabus',
      scope: 'Historical course proposal; not a current Kuali form or current requirements guide.',
      documentDate: '2015-04-10',
      accessed: '2026-12-14',
      locator: 'PDF pages 325 and 330',
      sha256: 'fab821ef4b133416e9b1681a0ca1775dd0046e3f594efe4a3ba2b581e07ffddb'
    },
    'faculty-2016-revision': {
      label: 'UNM Faculty Governance public curriculum record, August 2016',
      url: faculty2016,
      kind: 'Legacy Form C and supporting resource statement',
      scope: 'Historical program revision; not a current Kuali form or current requirements guide.',
      documentDate: '2016-08-31',
      accessed: '2026-12-14',
      locator: 'PDF pages 1 and 6',
      sha256: 'ca0887e4537a9eae8f33a3fced4d1f2bb1d49b4418b3f255c1ad988269a132fb'
    }
  };
  const fields = {
    justification: [
      {
        label: legacyLabel,
        text: 'The course gives entering students the foundational concepts and methods needed for advanced coursework. It introduces the field’s central sources and analytical approaches before students join existing upper-level courses.',
        why: 'Names the preparation gap and the connection to later coursework.',
        sourceId: 'regents-2015-04',
        sourceLocator: 'PDF page 325, course description in the supporting syllabus',
        sourceUrl: regents2015 + '#page=325',
        adapted: true, legacy: true, primary: false,
        scope: {types: ['newcourse']}
      },
      {
        label: legacyLabel,
        text: 'Review of the concentration identified a shortfall in upper-division credits. Replace one lower-division requirement with an upper-division course so the curriculum meets the degree-level requirement. The remaining requirements stay unchanged.',
        why: 'Identifies the requirement problem, precise change, and limited scope.',
        sourceId: 'faculty-2016-revision',
        sourceLocator: 'PDF page 1, reasons for the revision',
        sourceUrl: faculty2016 + '#page=1',
        adapted: true, legacy: true, primary: false,
        scope: {types: ['programchange']}
      }
    ],
    'course-outcomes': [
      {
        label: legacyLabel,
        text: 'Analyze a case in the field. Interpret an authoritative text. Explain the field’s foundational principles.',
        why: 'Shows observable student actions; disciplinary wording and one verb have been adapted.',
        sourceId: 'regents-2015-04',
        sourceLocator: 'PDF page 325, student learning outcomes in the supporting syllabus',
        sourceUrl: regents2015 + '#page=325',
        adapted: true, legacy: true, primary: false,
        scope: {types: ['newcourse', 'coursechange']}
      }
    ],
    duplication: [
      {
        label: legacyLabel,
        text: 'We searched the catalog using terms related to the proposed content, reviewed potentially overlapping courses, and compared their stated focus with this course’s purpose.',
        why: 'Describes the comparison method without claiming that a catalog search replaces consultation.',
        sourceId: 'regents-2015-04',
        sourceLocator: 'PDF page 330, investigation of course duplication',
        sourceUrl: regents2015 + '#page=330',
        adapted: true, legacy: true, primary: false,
        scope: {types: ['newcourse', 'coursechange']}
      }
    ],
    'program-outcomes': [
      {
        label: 'Adapted from a public UNM proposal',
        text: 'Apply theory and research to practice. Evaluate your performance and identify areas for improvement. Incorporate new evidence into professional decisions.',
        why: 'Connects application, reflective evaluation, and the use of evidence.',
        sourceId: 'regents-2025-12',
        sourceLocator: 'PDF page 77 (printed 225), program learning outcomes',
        sourceUrl: regents2025 + '#page=77',
        adapted: true, legacy: false, primary: true,
        scope: {types: ['newug', 'newgrad', 'cert', 'newminor', 'programchange', 'shared']}
      }
    ],
    'program-requirements': [
      {
        label: 'Adapted from a public UNM proposal',
        text: 'Complete the common core, choose one concentration, and complete its full course sequence. Both pathways also retain shared advanced requirements.',
        why: 'Distinguishes shared requirements from a choice between complete sequences.',
        sourceId: 'regents-2025-12',
        sourceLocator: 'PDF page 76 (printed 224); structure explained on PDF page 81 (printed 229)',
        sourceUrl: regents2025 + '#page=76',
        adapted: true, legacy: false, primary: true,
        scope: {
          types: ['newug', 'newgrad', 'cert', 'newminor', 'programchange', 'shared'],
          excludeOptions: {'program-change-kind': ['concentration'], 'program-kind': ['concentration', 'emphasis']}
        }
      }
    ],
    resources: [
      {
        label: 'Adapted from a public UNM proposal review',
        text: 'Review of proposed readings identified gaps in existing journal and book access. The library review records estimated additional costs and identifies items still awaiting prices.',
        why: 'Makes available evidence and unresolved resource needs visible.',
        sourceId: 'regents-2025-12',
        sourceLocator: 'PDF page 67 (printed 215), library review comment dated 2025-05-15',
        sourceUrl: regents2025 + '#page=67',
        adapted: true, legacy: false, primary: true,
        scope: {types: ['newug', 'newgrad', 'cert', 'newminor', 'programchange', 'shared']}
      },
      {
        label: legacyLabel,
        text: 'Faculty responsible for the replacement course suggested the change. Existing sections of that course are cited as the basis for the proposal’s no-additional-cost claim.',
        why: 'Connects consultation and a resource claim to a stated basis.',
        sourceId: 'faculty-2016-revision',
        sourceLocator: 'PDF page 6, supporting budget and workload statement',
        sourceUrl: faculty2016 + '#page=6',
        adapted: true, legacy: true, primary: false,
        scope: {types: ['programchange']}
      }
    ]
  };
  return {version: 1, reviewed: '2026-12-14', fields, sources};
});
