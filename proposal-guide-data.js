/* Public-source proposal preparation guidance. Examples are original and illustrative. */
(function (root, factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.AtlasProposalGuideData = data;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const sample = (title, text, why) => ({title, text, why});
  const field = (id, label, help, detail, examples = [], extra = {}) => ({id, label, help, detail, examples, ...extra});
  const sources = {
    courses: {label: 'UNM Registrar: course proposal guide', date: 'July 2023', scope: 'University guidance', url: 'https://registrar.unm.edu/faculty--staff-resources/courses_kuali_guide.pdf'},
    programs: {label: 'UNM Registrar: program proposal guide', date: 'July 2023', scope: 'University guidance', url: 'https://registrar.unm.edu/faculty--staff-resources/programs-kuali-guide-rev-july23.pdf'},
    concentrations: {label: 'UNM Registrar: concentration proposal guide', date: 'July 2023', scope: 'University guidance', url: 'https://registrar.unm.edu/faculty--staff-resources/concentrations-kuali-guide-rev-july23.pdf'},
    tips: {label: 'UNM Registrar: curriculum and catalog tips', date: 'Public resource page', scope: 'University guidance', url: 'https://registrar.unm.edu/faculty--staff-resources/curriculum-and-catalog.html'},
    flow: {label: 'UNM Registrar: published approval flowcharts', date: 'August 2022', scope: 'Published route outline', url: 'https://registrar.unm.edu/faculty--staff-resources/curriculum-approval-flowcharts.pdf'},
    artsci: {label: 'Arts & Sciences: proposal writing guidance', date: 'June 2024', scope: 'College-specific guidance', url: 'https://artsci.unm.edu/college/assessment/kuali-submission-guide_june2024.docx'},
    mapping: {label: 'Arts & Sciences: curriculum-map template', date: 'Public template', scope: 'College-specific guidance', url: 'https://artsci.unm.edu/college/assessment/curriculum-map-template_academic-programs.docx'},
    graduate: {label: 'UNM Graduate Studies: proposal resources', date: 'Public resource page', scope: 'Graduate guidance', url: 'https://grad.unm.edu/resources/faculty-and-staff/senate/curriculum-forms-submission.html'},
    ccn: {label: 'UNM Registrar: common course numbering', date: 'Public resource page', scope: 'Lower division courses', url: 'https://registrar.unm.edu/faculty--staff-resources/ccn.html'},
    resources: {label: 'UNM Registrar: official forms and deadlines', date: 'Current resource page', scope: 'University guidance', url: 'https://registrar.unm.edu/faculty--staff-resources/index.html'}
  };
  const fields = {
    sponsor: field('sponsor', 'Sponsoring faculty/staff member and email', 'Identify the person who can answer questions about this proposal.', 'Enter a name and institutional email. This worksheet does not send a message.', [], {kind: 'short'}),
    affiliation: field('affiliation', 'College and Department', 'Record the sponsoring unit and the appropriate curriculum review selection.', 'Use the approval-unit names in the current form. An administrative college label may differ from the committee that routes the proposal.', [], {kind: 'short', source: 'tips'}),
    effective: field('effective', 'Proposed Effective Term and Year', 'State when you want the change to take effect.', 'Give a term and year. Check the official calendar and allow time for the relevant reviews; this is a requested date.', [], {kind: 'short'}),
    justification: field('justification', 'Justification', 'Explain the proposed action, the curricular need, who it serves, and the expected benefit.', 'Atlas writing suggestion: one focused paragraph for a limited revision; one or two developed paragraphs for a new course. A substantial program change may need a fuller explanation and supporting evidence.', [
      sample('A limited course revision', 'Revise the title from “Topics in Historical Inquiry” to “Interpreting Historical Sources” so students and advisors can recognize the course’s focus on primary-source analysis. The request is limited to the title.', 'Names the precise action and explains its practical purpose.'),
      sample('A new course', 'Create an upper division course in public communication of research to strengthen students’ ability to explain disciplinary findings to audiences outside their field. The current methods sequence emphasizes collecting and analyzing evidence; the proposed course would provide sustained practice translating that work into accessible written, visual, and oral communication.\n\nThe course would serve as an advanced elective supporting internships and capstone projects. Its contribution is the application of disciplinary knowledge to communication with community and professional audiences.', 'Connects a specific curricular need to the course’s role and intended learning.'),
      sample('A program revision', 'Move the required research methods course before the capstone. The current sample pathway places these courses in the same term, limiting students’ opportunity to apply research design skills before developing their culminating project. The revised map establishes a clearer progression from foundational preparation through methods to independent work.', 'Explains the sequencing problem and the reason for the proposed solution.')
    ], {source: 'artsci'}),
    linked: field('linked', 'Associated course and program forms', 'Identify related proposals that need to move together.', 'Record the proposal titles or identifiers and explain the dependency. Link the actual records in Kuali when available.', [
      sample('A new required course', 'Link the new methods course and the program revision that adds it to the required sequence. Both proposals request the same effective term.', 'Makes the relationship between course and program actions explicit.'),
      sample('Course retirement', 'Link the course retirement to program revisions replacing that course in required lists. Record any remaining student transition arrangements.', 'Shows how a course action affects dependent curricula.')
    ]),
    courseIdentity: field('course-identity', 'Subject Code and Course Number', 'Identify the course you are proposing, revising, or adopting.', 'For revisions, use the existing course record. For new courses, check the proposed number with the responsible unit and Registrar.', [], {kind: 'short', source: 'courses'}),
    newSubject: field('new-subject', 'Justification for a new subject code', 'Explain why the proposed course needs a new subject prefix.', 'Describe the disciplinary or administrative need and the intended course inventory. Confirm the additional review with the Registrar.', [
      sample('A distinct interdisciplinary curriculum', 'The proposed prefix would identify a coordinated interdisciplinary curriculum administered by the participating units. The proposal explains how the prefix will distinguish these offerings and which unit will maintain the inventory.', 'Identifies the purpose, scope, and responsibility for the proposed code.'),
      sample('A new professional area', 'The proposed prefix would group the new professional sequence under a consistent identifier. The supporting plan lists the initial courses and explains why the existing subject prefixes do not accurately describe the curriculum.', 'Gives a reason that can be examined against the existing inventory.')
    ], {when: 'newSubject', source: 'courses'}),
    longTitle: field('long-title', 'Long Title', 'Write the full course title as it should appear in the catalog.', 'Use clear disciplinary language and the current data-entry standards. Confirm the live field’s character limit.', [], {kind: 'short'}),
    shortTitle: field('short-title', 'Short Title', 'Provide a readable abbreviated title for the student record.', 'Keep the main meaning recognizable. Confirm the current field limit in Kuali.', [
      sample('A research course', 'Long title: Interpreting Historical Sources\nShort title: Historical Sources', 'Preserves the subject instead of abbreviating every word.'),
      sample('A laboratory course', 'Long title: Applied Molecular Methods Laboratory\nShort title: Molecular Methods Lab', 'Retains the course’s topic and laboratory identity.')
    ], {kind: 'short'}),
    courseDescription: field('course-description', 'Description', 'Describe the academic content students will encounter.', 'Write concise catalog copy. Put prerequisites and degree rules in their designated sections. Check the current description limit rather than relying on the length of an example.', [
      sample('Humanities', 'Examines how historians evaluate primary sources and construct interpretations. Students compare archival, visual, and oral evidence and develop an evidence-based interpretation of a historical question.', 'Describes content and disciplinary work in language students can understand.'),
      sample('Science', 'Introduces laboratory methods for characterizing environmental samples. Students evaluate measurement quality, interpret results, and communicate findings through laboratory reports.', 'Communicates the course’s subject and analytical focus.'),
      sample('Professional study', 'Applies project-planning methods to community organizations. Students develop project scopes, schedules, communication plans, and evaluation strategies using practice-based cases.', 'Makes the applied content visible without inserting administrative requirements.')
    ], {source: 'courses'}),
    syllabus: field('syllabus', 'Syllabus upload', 'Prepare the syllabus that supports this proposal and record the file you intend to attach.', 'Check course identity, credits, goals, outcomes, assignments, grading, schedule, and accommodation information. Notes here are saved with the draft; attach the actual file in Kuali.', [
      sample('New course', 'Attach the proposed syllabus. Verify that the title, credits, goals, and student learning outcomes agree with the proposal fields.', 'Identifies the supporting document and the consistency check.'),
      sample('Course revision', 'Attach the revised syllabus showing the proposed change. Check the description, prerequisites where listed, assignments, and grading for corresponding updates.', 'Connects the revised form to the teaching document.')
    ], {source: 'tips'}),
    credits: field('credits', 'Credits and Schedule Type', 'State the credit value and instructional format.', 'Describe lecture, laboratory, fieldwork, studio, seminar, or other components. Explain an unusual credit configuration and its workload basis.', [
      sample('Lecture and laboratory', 'A three-credit lecture is paired with a separate one-credit laboratory. The proposal identifies both course records and the approved enrollment relationship.', 'Clarifies the distinct components and avoids counting the laboratory twice.'),
      sample('Field course', 'The proposed field course carries two credits. The syllabus describes supervised field activities, preparation, and follow-up work supporting that credit value.', 'Connects the proposed credits with the actual work.')
    ], {source: 'courses'}),
    repeatability: field('repeatability', 'Variable credit and repeatability', 'Explain the permitted credit range and repeated enrollments.', 'Describe what changes between enrollments, the repeat limit, and the maximum cumulative credit. Confirm how Kuali counts the first enrollment and subsequent repeats.', [
      sample('Variable practicum', 'Students enroll for one to three credits according to the approved scope of supervised work. The proposal states the workload for each credit value and the maximum total that may apply to the program.', 'Explains the reason for a range and the degree-credit limit.'),
      sample('Repeatable seminar', 'Students may repeat the seminar when the topic changes. The proposed rule specifies the number of additional enrollments and the maximum cumulative credit.', 'Makes both the repeat condition and cumulative limit explicit.')
    ], {when: 'variableCredits', source: 'courses'}),
    gradeJustification: field('grade-justification', 'Justification for non-standard grading', 'Explain the educational reason for the proposed grading mode.', 'Identify how student work will be evaluated and why the requested mode fits the learning. Confirm that the mode is available for the course.', [
      sample('A supervised placement', 'The placement evaluates students against defined professional competencies through supervisor observations and a final portfolio. The proposal explains why Credit/No Credit grading is appropriate for this assessment structure.', 'Connects the requested grading mode to an explicit evaluation method.'),
      sample('A preparatory experience', 'The proposed grading approach recognizes completion of specified preparatory milestones. The syllabus lists those milestones and explains the evidence needed to meet each one.', 'Identifies a defensible evaluation basis without assuming automatic approval.')
    ], {when: 'nonstandardGrade', source: 'courses'}),
    use: field('course-use', 'Course Dependencies: required or elective use', 'Explain how the course fits into the curriculum.', 'Name the affected programs and whether the course will be required, a specified choice, or an elective. A new course will not yet have an approved dependency list.', [
      sample('Required gateway', 'The course would be required before the program’s advanced studio sequence. A linked program revision identifies the requirement and shows its place in the sample pathway.', 'States the course’s role and identifies the dependent program action.'),
      sample('A shared elective', 'The course would be an approved elective in two programs. The proposal identifies each elective rule and the units responsible for confirming access and capacity.', 'Distinguishes elective use from a requirement for every student.')
    ], {source: 'courses'}),
    topics: field('topics-history', 'Topics and Substitute Courses', 'Describe relevant prior topics offerings or the course being replaced.', 'If applicable, give the actual terms, enrollment evidence, and replacement relationship. Use documented information rather than projections presented as past enrollment.', [
      sample('An established topics offering', 'The course has been offered under a topics number. Add the verified terms and enrollments, summarize what was learned, and explain why a permanent course number is now appropriate.', 'Shows how prior offerings can support the request without inventing numbers.'),
      sample('A replacement course', 'Identify the course being replaced and explain the curricular relationship. Link any retirement and program revisions, and describe how students with the earlier course will be advised.', 'Connects the proposal with the existing curriculum and student transition.')
    ], {source: 'courses'}),
    aoa: field('also-offered', 'Also Offered As', 'Identify the participating subject codes and the agreement between the units.', 'Describe the shared course and record the supporting agreement to attach. The published guidance distinguishes Also Offered As arrangements from section-level cross-listing.', [
      sample('A shared course', 'The participating departments propose one course offered under both subject codes. Their agreement identifies the common content, prerequisites, scheduling responsibilities, and intended student access.', 'Describes the arrangement that the units need to confirm.'),
      sample('A revision to a shared course', 'Explain the proposed change across the existing Also Offered As versions and attach the participating units’ documented agreement.', 'Makes the effect on all versions and their reviewers explicit.')
    ], {when: 'aoa', source: 'tips'}),
    prerequisites: field('prerequisites', 'Prerequisites and Corequisites', 'State the preparation or concurrent work necessary for success.', 'Use actual course identifiers and unambiguous AND/OR logic. Distinguish concurrent enrollment from a course that may already have been completed; build the verified rule in Kuali.', [
      sample('An alternative preparation route', 'Complete Course A OR Course B before enrollment. Replace these illustrative names with the actual linked course records.', 'Expresses an alternative without accidentally requiring both courses.'),
      sample('A lecture/laboratory relationship', 'Complete the associated lecture before the laboratory OR enroll in both during the same term, if that is the intended approved rule.', 'Makes the completed-or-concurrent distinction clear.'),
      sample('No prior course', 'No prior course is proposed as an enrollment requirement. Foundational concepts needed for the course are included in its opening instructional sequence.', 'Explains how students will receive the necessary preparation.')
    ], {source: 'tips'}),
    restrictions: field('restrictions', 'Program, Class Standing, College, or Permission Restrictions', 'Explain any access restriction and its educational purpose.', 'Record only restrictions needed for the proposed course. Check whether each condition is an alternative or an additional requirement.', [
      sample('Standing', 'Open to students with junior OR senior standing. Explain the preparation or placement expectations that make this restriction necessary.', 'Avoids the impossible condition of requiring both standings at once.'),
      sample('Supervised work', 'Instructor permission is proposed because each placement requires an agreed supervisor and project scope. Describe how students request that permission.', 'Explains both the reason and the student-facing process.')
    ], {source: 'courses'}),
    courseGoals: field('course-goals', 'Course Goals', 'Describe the broad educational purposes of the course.', 'Atlas writing suggestion: a short set of focused statements. Use the learning-outcomes field for observable student performance.', [
      sample('Humanities', 'Develop students’ understanding of how historical evidence supports competing interpretations of the past.', 'States the broad educational purpose.'),
      sample('Science', 'Build a coherent understanding of the relationships among measurement, uncertainty, and scientific explanation.', 'Connects the course’s conceptual aims.'),
      sample('Professional study', 'Develop an ethical and collaborative approach to planning work with community partners.', 'Identifies a broad professional aim for the course.')
    ], {source: 'artsci'}),
    courseOutcomes: field('course-outcomes', 'Student Learning Outcomes', 'Describe what students will be able to demonstrate by the end of the course.', 'Use observable work appropriate to the course level. Connect each outcome to an assignment or assessment and use matching wording in the syllabus.', [
      sample('Introductory', 'Interpret a data visualization and explain the observed pattern using evidence from the figure.', 'Identifies a performance that can be assessed.'),
      sample('Upper division', 'Evaluate alternative research methods and justify an approach for a specified question.', 'Shows a higher level of judgment and application.'),
      sample('Graduate', 'Design and defend an original analytical approach in relation to the disciplinary literature, including its assumptions and limitations.', 'Identifies an advanced performance and its disciplinary basis.')
    ], {source: 'artsci'}),
    graduateWork: field('graduate-expectations', 'Graduate expectations for starred or double-numbered courses', 'Explain the additional graduate-level learning, work, and evaluation.', 'Identify the advanced work and distinct assessment expectations in the syllabus. Confirm the correct starred or double-numbered arrangement in the course form.', [
      sample('Research seminar', 'Graduate students develop a literature-based research argument and defend their methodological choices. The syllabus explains the additional work and how it contributes to the graduate grade.', 'Specifies the advanced intellectual work and its evaluation.'),
      sample('Applied course', 'Graduate students extend the applied project with an independently designed analysis, a critical discussion of limitations, and a research presentation. The syllabus provides separate graduate evaluation criteria.', 'Explains the difference in expectations through a concrete culminating task.')
    ], {when: 'graduateCourse', source: 'graduate'}),
    duplication: field('duplication', 'Duplication of Course Content Explanation', 'Compare related offerings and explain the proposed course’s contribution.', 'Identify the relevant courses, including those in other units. Describe similarities, differences in content or level, and consultation that has actually occurred.', [
      sample('Related content, distinct purpose', 'Both courses use public datasets. The existing course teaches statistical estimation; the proposed course focuses on explaining research findings to public audiences. The proposal compares the outcomes and identifies opportunities for coordination.', 'Explains the relationship with enough specificity for reviewers to assess it.'),
      sample('Potential shared offering', 'The proposal identifies substantial overlap with a course in another unit. Record the discussion with that unit and the resulting decision about a shared offering, revised scope, or another arrangement.', 'Treats overlap as a matter for documented academic discussion.')
    ], {source: 'artsci'}),
    resources: field('resources', 'Budgetary and Faculty Load', 'Explain the staffing, rotation, facilities, technology, and advising implications.', 'Identify who will teach the offering, how often it will run, and which work or offerings may be affected. Explain continuing support for any new costs or contingent instruction.', [
      sample('Within an elective rotation', 'The course would enter the department’s alternating elective rotation. The proposal names the offering it replaces in that cycle, identifies qualified instructors, and explains how required-course availability will be maintained.', 'Makes the scheduling and workload consequences visible.'),
      sample('A laboratory offering', 'The course requires scheduled laboratory space, consumables, and instructional support. The proposal records the verified costs, available capacity, responsible unit, and the continuing funding plan.', 'Distinguishes recurring support from a general statement that resources exist.'),
      sample('A limited revision', 'The proposal changes the course’s title to describe its established content. Its resource statement explains why that specific change does not require a different teaching assignment, offering pattern, or facility.', 'Matches the amount of explanation to the actual scope of the request.')
    ], {source: 'artsci'}),
    ccn: field('ccn', 'Common Course Numbering documentation', 'Identify the statewide course match or the requested lower division action.', 'Record the applicable form and supporting information. Use the current statewide course record and coordinate the submission with the Registrar.', [
      sample('An existing statewide course', 'Identify the matching statewide course and compare its title, description, and learning outcomes with the proposed offering. Record the completed Common Course Numbering documentation.', 'Grounds the proposed course in the relevant statewide record.'),
      sample('A distinct lower division course', 'Describe the proposed content and explain the requested statewide classification. Record the supporting documentation required for the intended Common Course Numbering action.', 'Makes the request and its evidence clear for the responsible reviewers.')
    ], {when: 'lowerCourse', source: 'ccn'}),
    gened: field('gened', 'General Education documentation', 'Explain the requested General Education designation and its supporting evidence.', 'Use the current General Education instructions and forms. Align outcomes, assignments, and assessment evidence with the requested area.', [
      sample('An area designation', 'Identify the requested area and show where the relevant learning is taught and assessed. The supporting materials connect the outcomes to representative assignments.', 'Links a designation request to concrete learning evidence.'),
      sample('A revision to an existing designation', 'Describe the proposed course change and explain how the General Education alignment will be maintained or revised. Include the current materials required for that action.', 'Connects the curriculum change with the designation it may affect.')
    ], {when: 'gened', source: 'resources'}),
    confirmations: field('syllabus-check', 'Course Schedule and Accommodations', 'Check that the supporting syllabus contains the requested schedule and accommodation information.', 'Record the final document check here. Make the applicable confirmations in Kuali after checking the actual syllabus.', [], {source: 'courses'}),
    programTitle: field('program-title', 'Degree, Minor, Certificate, or Concentration Name', 'Give the full proposed name or identify the existing program being revised.', 'Use the catalog name and the correct program or concentration record. Avoid unexplained abbreviations.', [], {kind: 'short', source: 'programs'}),
    parentProgram: field('parent-program', 'Parent program and concentration or emphasis relationship', 'Identify the degree that contains this concentration, emphasis, or track.', 'Explain whether the option is required, how students choose it, and which common requirements apply to all students.', [
      sample('An optional concentration', 'The concentration sits within the existing degree. Students complete the common core and then choose the concentration’s specified advanced requirements.', 'Distinguishes common requirements from the selected option.'),
      sample('An emphasis within the degree', 'The emphasis organizes an approved set of electives within the degree. The proposal explains its relationship to the common requirements and its catalog presentation.', 'Describes the curricular option without assuming a separate credential.')
    ], {when: 'nestedProgram', source: 'programs'}),
    programDescription: field('program-description', 'Program Description', 'Describe the program’s academic focus and purpose for catalog readers.', 'Write the description as intended for the catalog. Put course requirements and admission rules in their dedicated fields.', [
      sample('An undergraduate program', 'The program combines disciplinary foundations, research methods, and applied study to prepare students to examine social questions using multiple forms of evidence.', 'Communicates the program’s focus in student-facing language.'),
      sample('A graduate program', 'The program develops advanced expertise in the analysis and interpretation of complex systems through graduate coursework, independent research, and a culminating scholarly project.', 'Describes the academic purpose without inserting a rule list.'),
      sample('A focused certificate', 'The certificate develops practical skills in public communication of research, including visual, written, and oral approaches for professional and community audiences.', 'States a coherent and recognizable focus for the credential.')
    ], {source: 'programs'}),
    executive: field('executive-summary', 'Pre-proposal Executive Summary', 'Present the proposed program’s purpose, need, curriculum, assessment, and resource plan for preliminary review.', 'Summarize the case and record the supporting document. Use the current instructions for the intended credential and level. Preliminary review and the full proposal are separate stages.', [
      sample('A proposed bachelor’s degree', 'Introduce the academic purpose and students to be served. Summarize documented need, the curriculum’s progression, assessment, staffing, realistic enrollment assumptions, and recurring costs. Identify related offerings and the consultations supporting the plan.', 'Connects educational purpose with evidence and feasibility.'),
      sample('A proposed graduate certificate', 'Explain the focused advanced preparation, intended audience, existing and proposed coursework, and relationship to current degrees. Summarize the evidence of need, assessment approach, and capacity to offer the curriculum.', 'Matches the preliminary case to the scale of the credential.')
    ], {when: 'newProgram', source: 'programs'}),
    need: field('need', 'Evidence of need and expected student benefit', 'Explain why the proposed program or revision is needed.', 'Use documented student, disciplinary, community, or workforce evidence appropriate to the proposal. Distinguish observed demand from an enrollment projection.', [
      sample('A curricular gap', 'The program review identified a gap between the foundational methods sequence and the culminating project. The proposal uses the curriculum map and assessment findings to explain the change and intended learning benefit.', 'Connects the proposal to a documented educational problem.'),
      sample('A proposed credential', 'The proposal combines verified student-interest information, related-program review, and relevant employment or community evidence. It explains the limits of those sources and the assumptions behind the initial cohort estimate.', 'Builds a proportionate evidence base without treating projections as facts.')
    ], {when: 'newProgram', source: 'programs'}),
    composition: field('program-composition', 'Composition of New Program', 'Separate the credits supplied by existing, revised, and new courses.', 'Use a consistent course inventory and credit basis. Identify the course proposals needed to support the new program.', [
      sample('Mostly existing coursework', 'The proposed curriculum primarily draws on existing offerings. The supporting inventory separately identifies the courses that need revision and the new capstone, with credits reconciled to the program requirements.', 'Shows the actual course-development work behind the proposal.'),
      sample('A new professional sequence', 'The proposal identifies the foundational courses already available and the advanced courses that must be developed. Each new or revised course is connected to its associated proposal.', 'Makes dependencies and development needs visible.')
    ], {when: 'fullNewProgram', source: 'programs'}),
    programDuplication: field('program-duplication', 'Program Duplication', 'Explain the relationship to existing programs and the distinctive contribution.', 'Compare relevant curricula and intended audiences. Describe consultation that has occurred and identify remaining questions for the affected units.', [
      sample('A related minor and certificate', 'The certificate shares foundational courses with an existing minor but develops a distinct applied sequence for its intended audience. The proposal compares their requirements, outcomes, and advising implications.', 'Explains the relationship through specific curricular features.'),
      sample('A collaborative opportunity', 'The review identifies related programs in participating units. Record the agreed division of responsibility and shared-course arrangements, or clearly identify the consultation that remains to be completed.', 'Keeps documented agreements separate from proposed collaboration.')
    ], {source: 'programs'}),
    admissions: field('admissions', 'Admissions Requirements', 'Explain any program-specific entry requirements and how they will be evaluated.', 'Include only requirements applicable to this program. For a shared-credit route, distinguish entry to the pathway from admission to the graduate degree.', [
      sample('A program with an application', 'Describe the required preparation, application materials, selection criteria, and timing. Explain who reviews applications and how students receive a decision.', 'Makes the entry process understandable and administratively usable.'),
      sample('A shared-credit route', 'State when undergraduates may apply to the pathway and what preparation is required. Separately describe the graduate admission process and the point at which it occurs.', 'Avoids treating pathway participation as automatic graduate admission.')
    ], {source: 'programs'}),
    graduation: field('graduation', 'Graduation Requirements', 'Describe applicable completion conditions beyond the course list.', 'Use this section for relevant non-course conditions. Keep the linked course requirements in the rules section.', [
      sample('A culminating requirement', 'Students complete the approved culminating experience and submit the required final work. The proposal identifies the evaluation process and where the course or non-course requirement is recorded.', 'Makes the completion requirement visible without duplicating course rules.'),
      sample('A graduate milestone', 'Describe the examination, proposal, or defense milestone and the applicable program expectations. Align the wording with the responsible graduate policies.', 'Identifies the milestone and the policy relationship.')
    ], {source: 'programs'}),
    requirements: field('program-requirements', 'Degree or Program Requirements', 'Describe the required courses, choices, credit minima, and relevant non-course requirements.', 'Draft the rules in plain language, then build them with linked course records in Kuali. Keep nested choices as simple as the approved curriculum allows.', [
      sample('A common core', 'Complete Course A and Course B. Choose one approved gateway course from the listed alternatives. Replace the illustrative names with actual course records.', 'Separates an all-course requirement from a choice.'),
      sample('An elective block', 'Complete nine credits from the approved advanced elective list. The listed courses are options; the rule does not require every course on the list.', 'States the selection minimum without inflating the required credits.'),
      sample('A graduate route', 'Complete the common graduate core, the selected concentration requirements, and the approved thesis or non-thesis route. Record the distinct course and milestone rules for each alternative.', 'Preserves the relationship among common requirements and alternative routes.')
    ], {source: 'programs', action: 'program-map'}),
    concentrations: field('concentrations', 'Concentrations and Emphases', 'Explain the options within the program and their requirements.', 'State whether students must choose an option and how it relates to the common core. Confirm whether the action belongs on the program form or a concentration form.', [
      sample('Required choice of concentration', 'All students complete the common core and choose one concentration. Each concentration has its own required courses and approved elective minimum.', 'Defines what is common and what depends on the student’s choice.'),
      sample('An optional emphasis', 'The emphasis provides a coherent group of electives within the degree. Explain its requirements and advising purpose using the current program-form instructions.', 'Explains the option without assuming the status of a separately awarded credential.')
    ], {source: 'programs'}),
    pathway: field('sample-pathway', 'Sample Degree Plan', 'Show a feasible sequence through the proposed requirements.', 'Explain prerequisite order, term availability, and the choices used in the sample. Identify assumptions about entry preparation, transfer, and course offerings.', [
      sample('A bachelor’s degree pathway', 'The sample places foundations before gateway methods, methods before advanced projects, and the capstone after the necessary preparation. Each elective block shows a valid selection rather than every possible option.', 'Demonstrates a plausible route through the rules.'),
      sample('A graduate pathway', 'The sample shows the expected coursework sequence, research or professional milestones, and the culminating work. It identifies the offering assumptions needed to make the sequence feasible.', 'Connects courses with program milestones and actual availability assumptions.')
    ], {source: 'programs', action: 'pathway'}),
    programOutcomes: field('program-outcomes', 'Learning Outcomes', 'Describe the learning students should demonstrate upon completing the program.', 'Use the program’s confirmed outcomes. Connect them to the curriculum map and identify where students demonstrate learning through a representative assignment or culminating work.', [
      sample('An undergraduate outcome', 'Evaluate evidence from multiple sources to develop and defend a disciplinary interpretation.', 'Describes a performance that can be supported across the curriculum.'),
      sample('A graduate outcome', 'Develop and defend an original contribution that responds to a significant question in the field.', 'Identifies an advanced culminating performance.'),
      sample('A professional outcome', 'Design a feasible response to a professional problem and justify it using disciplinary evidence, ethical considerations, and stakeholder needs.', 'Connects professional judgment with evidence and context.')
    ], {source: 'mapping'}),
    assessment: field('assessment', 'Evaluation and Assessment Plan', 'Explain how the program will examine student learning and use the findings.', 'Identify the outcomes, evidence, review responsibility, and intended review cycle. For a full proposal, align the plan with the institution’s current assessment expectations.', [
      sample('A capstone-based review', 'Faculty review a sample of capstone work against criteria aligned with the program outcomes. They record the findings, identify improvements to the curriculum, and revisit those changes in the next review cycle.', 'Connects evidence collection with a decision process.'),
      sample('A staged learning review', 'The plan examines work from a gateway course and an advanced course to understand how learning develops. It identifies who evaluates the work and how findings inform course and program discussions.', 'Shows how assessment can inform the program’s progression.')
    ], {when: 'newProgram', source: 'programs'}),
    enrollment: field('enrollment', 'Projected Enrollment and Costs', 'State the anticipated scale and the evidence behind it.', 'Distinguish projections from current enrollment. Explain recruitment assumptions, capacity, and the effect of a smaller or larger cohort.', [
      sample('An initial cohort', 'Describe the expected initial cohort using verified interest and comparable-program evidence. Explain the staffing and offering assumptions and when the projection will be reviewed.', 'Makes the projection’s basis and limits visible.'),
      sample('A certificate drawing on existing students', 'Estimate participation from the relevant student population and explain any additional audience. Identify where shared courses may need capacity checks.', 'Connects the estimate to a realistic population and course capacity.')
    ], {when: 'newProgram', source: 'programs'}),
    cip: field('cip', 'Proposed CIP Code and external-review documents', 'Record the proposed program classification and the documents applicable to this action.', 'Confirm the classification and submission requirements with the responsible offices. Attach current documents at the appropriate proposal stage; a prepared attachment is not an approval.', [
      sample('A new degree', 'Record the proposed classification and the current external-review application. Explain which preliminary approvals have been documented and which reviews remain ahead.', 'Keeps the proposed classification, documents, and actual approval status distinct.'),
      sample('A credential with a different review route', 'Confirm which classification and external-review materials apply to the selected credential. Record the responsible office’s guidance and the supporting documents.', 'Avoids applying every new-degree requirement to every credential.')
    ], {when: 'fullNewProgram', source: 'resources'}),
    licensure: field('licensure', 'Professional Credential or Licensure', 'Describe any professional credential or licensure relationship.', 'Use verified determinations and the current institutional disclosure process. Do not infer that a curriculum meets a jurisdiction’s requirements.', [
      sample('A professionally aligned program', 'Identify the relevant credential and the responsible institutional review. Record the verified determination and supporting documentation for each applicable jurisdiction.', 'Separates documented determinations from a general claim about preparation.'),
      sample('A related field without a licensure determination', 'Explain the program’s professional context and identify the determination that still needs to be completed by the responsible office.', 'Leaves an unresolved regulatory determination visible.')
    ], {when: 'licensure', source: 'programs'}),
    sharedDegrees: field('shared-degrees', 'Shared Credit and Dual Degree information', 'Identify the participating degrees and the units that administer them.', 'Explain responsibilities for admission, advising, instruction, and review. Confirm the Kuali affiliation selections needed for the participating units.', [
      sample('Within one unit', 'Identify the undergraduate and graduate degrees and explain how the department will coordinate pathway admission, advising, and progress review.', 'Makes the two degree identities and operational responsibilities clear.'),
      sample('Across two units', 'Identify both degrees and their administering units. Describe the agreed responsibilities and the review arrangement that includes both units.', 'Makes shared governance and administration explicit.')
    ], {when: 'shared', source: 'programs'}),
    sharedRules: field('shared-credit-rules', 'Shared-credit requirements and limits', 'Explain exactly which credits may be shared and under what conditions.', 'Identify the eligible courses, maximum shared credit, student eligibility, degree requirements, and relevant policy basis. Show how the proposed route satisfies both curricula.', [
      sample('A defined set of shared courses', 'List the eligible graduate courses and the maximum credit that can apply to both degrees. Explain the requirements they fulfill and the point at which students may enroll under the approved pathway rules.', 'Identifies the permitted sharing without assuming every graduate course is eligible.'),
      sample('A pathway with alternatives', 'Define the approved course choices and the maximum shared credit. The pathway map shows one valid selection and identifies the separate requirements that remain for each degree.', 'Keeps alternatives, credit limits, and the two degrees’ remaining work distinct.')
    ], {when: 'shared', source: 'resources'}),
    transition: field('student-transition', 'Student transition and advising', 'Explain how current students will be supported through the proposed change.', 'Describe affected catalog cohorts, course substitutions or remaining offerings, advising responsibility, and unresolved approvals. Use documented arrangements.', [
      sample('A replaced requirement', 'Identify the students who may still need the earlier course and the approved route available to them. Record the advising instructions and who will resolve unusual cases.', 'Connects a changed requirement with the students who depend on it.'),
      sample('A retiring program', 'Describe the remaining students, the planned availability of required work, advising responsibility, and the documented completion arrangements.', 'Shows how the academic obligation to current students will be addressed.')
    ], {when: 'transition', source: 'tips'}),
    attachments: field('attachments', 'Supporting documents and final consistency check', 'Record the documents that support this proposal and the checks still to complete.', 'Identify the syllabus, program map, sample pathway, agreements, or other applicable attachments. Check that course names, credits, outcomes, requirements, and requested terms agree across the materials.', [
      sample('A course proposal', 'Syllabus and proposal checked for matching credits, description, goals, and outcomes. List the relevant agreements or additional forms and identify any items still awaiting confirmation.', 'Makes the final document check specific.'),
      sample('A program revision', 'Program map, requirement rules, sample pathway, and affected course proposals checked together. Record any remaining discrepancy and the person responsible for resolving it.', 'Checks the proposal as a connected set of documents.')
    ], {source: 'tips'}),
    adoption: field('adoption', 'Course adoption request', 'Identify the existing UNM course and the campus requesting adoption.', 'Use the existing approved course identity. Explain its intended use, local capacity, and the campus process for requesting adoption through the applicable form.', [
      sample('An existing academic course', 'The campus requests adoption of the identified UNM course to support its existing program pathway. Record the approved course identity and explain the local instructional and advising arrangements.', 'Connects the requested adoption to an existing course and local curricular purpose.'),
      sample('An existing technical course', 'Identify the approved technical course, its intended use at the requesting campus, and the facilities and instructional capacity available for delivery.', 'Makes the local delivery implications visible.')
    ], {source: 'flow'}),
    catalogLocation: field('catalog-location', 'Catalog page or Other Forms record', 'Identify the non-curricular page you want to update.', 'Give the current page title and link. Use the appropriate course or program proposal when the requested edit changes a curricular requirement.', [], {kind: 'short', source: 'tips'}),
    catalogCopy: field('catalog-copy', 'Proposed catalog text', 'Draft the revised text as readers should see it.', 'Explain the factual update in the justification and check names, links, contact details, and consistency with approved curricular records.', [
      sample('A department information page', 'Update the advising information to describe the current appointment process and provide the verified contact link.', 'Keeps the edit focused on accurate informational content.'),
      sample('A program-information link', 'Replace the outdated link with the verified current resource and revise the surrounding wording so readers know what information it provides.', 'Explains the intended reader-facing improvement.')
    ], {source: 'tips'}),
    retirement: field('retirement', 'Retirement or inactivation rationale', 'Explain the action, its timing, and its curricular consequences.', 'Describe the evidence behind the proposal, affected requirements or students, replacement arrangements, and the units consulted.', [
      sample('A course replaced in the curriculum', 'The proposed retirement follows adoption of a replacement course with an updated role in the program. Identify the linked program changes and the documented options for students who still need the earlier requirement.', 'Connects the retirement to curriculum and student transition.'),
      sample('A program closure', 'Explain the basis for the proposed closure, identify the students and related offerings affected, and record the completion and advising arrangements developed with the responsible offices.', 'Makes the consequences and continuing responsibilities visible.')
    ], {source: 'tips'})
  };
  fields.resources.program = {
    label: 'Required Resources and Faculty Workload',
    help: 'Explain how the program will be staffed, offered, advised, and supported.',
    detail: 'Identify the planned course rotation, instructional and advising capacity, facilities, library support, technology, and recurring costs. Explain the effect on existing programs and the basis for any claim that current resources are sufficient.',
    examples: [
      sample('A program using existing courses', 'The proposed program draws on existing courses. The resource plan identifies available seats, expected additional demand, responsible advising units, and any offerings that must run more frequently. It also records library and instructional support needs across the curriculum.', 'Examines actual capacity rather than assuming that an existing course has room for additional students.'),
      sample('A new applied sequence', 'The sequence requires a scheduled studio, specialized software, and supervised project work. The proposal identifies recurring costs, qualified instructors, support responsibilities, and how the work fits within the unit’s teaching and advising plan.', 'Connects the curriculum to the resources needed to deliver it.'),
      sample('A limited program revision', 'The revised pathway moves methods earlier without adding credits or courses. The resource statement explains the offering pattern and advising changes needed to support the new sequence.', 'Matches the resource explanation to the scope of the change.')
    ], source: 'programs'
  };
  const option = (id, label, values, fallback, help, extra = {}) => ({id, label, values, fallback, help, ...extra});
  const options = {
    courseArrangement: option('course-arrangement', 'Course arrangement', [['single','Single course'],['double','Double-numbered undergraduate/graduate'],['starred','Starred undergraduate course for graduate credit']], 'single', 'Choose the intended arrangement to reveal the relevant graduate guidance.', {course: true}),
    newSubject: option('new-subject', 'Are you requesting a new subject code?', [['no','No'],['yes','Yes']], 'no', 'A new subject prefix requires its own explanation and additional review.', {only: ['newcourse']}),
    creditFormat: option('credit-format', 'Credit structure', [['fixed','Fixed credit, not repeatable'],['variable','Variable credit'],['repeatable','Repeatable for credit'],['both','Variable and repeatable']], 'fixed', 'Reveal the credit-range and repeatability guidance when applicable.', {course: true}),
    grading: option('grading', 'Grade Mode', [['letter','Letter grading'],['crnc','Credit/No Credit'],['other','Another mode to confirm']], 'letter', 'A non-standard mode needs an explanation and confirmation in the course form.', {course: true}),
    aoa: option('aoa', 'Also offered under another subject code?', [['no','No'],['yes','Yes'],['review','Arrangement to confirm']], 'no', 'This concerns an Also Offered As course arrangement, not a section-level scheduling link.', {course: true}),
    stage: option('stage', 'What are you preparing?', [['full','Kuali program form'],['preliminary','Executive-summary planning before Kuali']], 'full', 'The Kuali form includes the published program fields. Executive-summary planning is a shorter Atlas worksheet before completing the form; it does not reproduce the initial Kuali submission.', {only: ['newug','newgrad','cert']}),
    programKind: option('program-kind', 'Type of program option', [['minor','Minor'],['concentration','Concentration'],['emphasis','Emphasis or track']], 'minor', 'A concentration uses its own form; an emphasis or track is generally represented in its parent program.', {only: ['newminor']}),
    programChangeKind: option('program-change-kind', 'Which record are you changing?', [['program','Degree, certificate, or minor'],['concentration','Concentration']], 'program', 'A concentration has a separate record and a shorter set of fields in the published guide.', {only: ['programchange']}),
    licensure: option('licensure', 'Professional credential or licensure relationship?', [['no','No'],['yes','Yes'],['review','Needs confirmation']], 'no', 'Show the relevant documentation guidance only when it applies.', {program: true})
  };
  const section = (id, title, ids, optionIds = []) => ({id, title, fields: ids, options: optionIds});
  const courseSections = [
    section('proposal','Proposal and purpose',['sponsor','affiliation','effective','justification','linked']),
    section('course','Course identity and catalog wording',['courseIdentity','newSubject','ccn','gened','longTitle','shortTitle','courseDescription'],['courseArrangement','newSubject']),
    section('teaching','Syllabus, credits, and grading',['syllabus','credits','repeatability','gradeJustification'],['creditFormat','grading']),
    section('curriculum','Place in the curriculum',['use','topics','aoa'],['aoa']),
    section('preparation','Student preparation and access',['prerequisites','restrictions']),
    section('learning','Goals and learning outcomes',['courseGoals','courseOutcomes','graduateWork']),
    section('feasibility','Related offerings and resources',['duplication','resources','transition']),
    section('documents','Supporting documents',['confirmations','attachments'])
  ];
  const programSections = [
    section('proposal','Proposal and purpose',['sponsor','affiliation','effective','justification','linked','programTitle','parentProgram'],['programKind','programChangeKind']),
    section('preliminary','Preliminary case',['executive','need','programDuplication','assessment','resources','enrollment'],['stage']),
    section('identity','Program identity and catalog wording',['programDescription','composition','sharedDegrees'],['licensure']),
    section('entry','Entry and completion',['admissions','graduation','licensure']),
    section('requirements','Curriculum and pathways',['requirements','concentrations','sharedRules','pathway']),
    section('learning','Program learning',['programOutcomes']),
    section('feasibility','Related offerings and implementation',['programDuplication','resources','transition']),
    section('documents','Supporting documents',['cip','attachments'])
  ];
  const types = [
    {id:'newcourse',label:'New course',family:'course',intro:'Prepare the academic case, course information, learning expectations, and supporting syllabus for a new offering.',sections:courseSections,source:'courses'},
    {id:'coursechange',label:'Change an existing course',family:'course',intro:'Identify the existing course and explain the requested change. Update the applicable sections and their supporting syllabus.',sections:courseSections,source:'courses'},
    {id:'newug',label:'New associate or bachelor’s degree',family:'program',intro:'Prepare the preliminary case first, then develop the full curriculum and supporting proposal after the appropriate preliminary review.',sections:programSections,source:'programs'},
    {id:'newgrad',label:'New graduate degree',family:'program',intro:'Develop the preliminary academic case and the graduate curriculum, assessment, and resource plan for the applicable review stage.',sections:programSections,source:'graduate'},
    {id:'programchange',label:'Change an existing program or concentration',family:'program',intro:'Explain the proposed revision and show how requirements, learning, student pathways, and implementation fit together.',sections:programSections,source:'programs'},
    {id:'shared',label:'Shared-credit pathway',family:'program',intro:'Describe the participating degrees, eligibility, credit-sharing rules, advising responsibilities, and capacity supporting the pathway.',sections:programSections,source:'programs'},
    {id:'cert',label:'New certificate or other credential',family:'program',intro:'Confirm the credential category and appropriate review route, then prepare the preliminary or full proposal for that category.',sections:programSections,source:'programs'},
    {id:'catalog',label:'Non-curricular catalog edit',family:'catalog',intro:'Prepare an informational page update through the relevant Other Forms record. Curricular changes need the appropriate course or program proposal.',sections:[section('proposal','Proposal and context',['sponsor','affiliation','justification','catalogLocation']),section('copy','Catalog text',['catalogCopy']),section('documents','Final check',['attachments'])],source:'tips'},
    {id:'newminor',label:'New minor, concentration, emphasis or track',family:'program',intro:'Choose the kind of program option, identify its academic purpose, and explain its requirements and relationship to existing curricula.',sections:programSections,source:'concentrations'},
    {id:'adopt',label:'Branch adoption of an existing UNM course',family:'adoption',intro:'Prepare a request to adopt an existing UNM course at the campus. Confirm the applicable campus process and Other Forms record.',sections:[section('proposal','Request and context',['sponsor','affiliation','effective','justification','courseIdentity','adoption']),section('curriculum','Curriculum and delivery',['use','resources','ccn','gened']),section('documents','Supporting documents',['attachments'])],source:'flow'},
    {id:'retirecourse',label:'Retire or inactivate a course',family:'retirement-course',intro:'Identify the existing course and explain the retirement, affected requirements, and arrangements for students who may still need it.',sections:[section('proposal','Request and context',['sponsor','affiliation','effective','courseIdentity','retirement','linked']),section('transition','Curriculum and student transition',['use','transition','resources']),section('documents','Supporting documents',['syllabus','attachments'])],source:'courses'},
    {id:'retireprogram',label:'Retire or inactivate a program',family:'retirement-program',intro:'Identify the program and prepare the rationale, affected-student arrangements, and supporting documentation with the responsible offices.',sections:[section('proposal','Request and context',['sponsor','affiliation','effective','programTitle','retirement','linked']),section('transition','Student completion and implementation',['transition','resources']),section('documents','Supporting documents',['attachments'])],source:'programs'}
  ];
  const studio = {
    administrative: ['sponsor','affiliation','effective','linked','course-identity','program-title','parent-program','catalog-location'],
    flow: [
      {
        id:'change', title:'Explain the change', navTitle:'Explain the change',
        prompt:'What are you proposing, why is it needed, and what will students gain?',
        empty:'Use the proposal details below to identify the change you are preparing.',
        fields:['justification','retirement','adoption','need','course-goals','course-outcomes','graduate-expectations','program-outcomes'],
        options:['course-arrangement'], optionTitle:'Course arrangement and graduate credit'
      },
      {
        id:'connections', title:'Consider the connections and support needed', navTitle:'Connections and support',
        prompt:'How does the change fit with other offerings, and what will help students and colleagues make it work?',
        empty:'For this proposal, record any relevant consultation or effects on other offerings in your explanation of the change.',
        fields:['course-use','topics-history','also-offered','prerequisites','restrictions','duplication','resources','program-duplication','student-transition','program-composition','shared-degrees','admissions','graduation','sample-pathway','enrollment'],
        options:['aoa'], optionTitle:'Shared course arrangements'
      },
      {
        id:'prepare', title:'Prepare for review', navTitle:'Prepare for review',
        prompt:'Bring the wording, requirements, and supporting materials together for the appropriate review.',
        empty:'Review the complete draft and the proposal details below. Check the applicable approval guidance before completing the current form.',
        fields:[], options:['new-subject','credit-format','grading','licensure'], optionTitle:'Details that affect the proposal'
      }
    ],
    checks: {
      justification:'Can a colleague outside the unit identify the educational problem, the proposed action, and its expected benefit?',
      'course-description':'Would a student understand the academic content without reading the proposal rationale?',
      'program-description':'Does the description explain the program’s focus without mixing in its course rules?',
      'course-goals':'Do these statements describe the course’s educational aims?',
      'course-outcomes':'Could an assignment or performance provide evidence for each outcome?',
      'program-outcomes':'Can you identify where each outcome is developed and demonstrated in the program?',
      'graduate-expectations':'Does the proposed work make the graduate level of learning and evaluation explicit?',
      'program-requirements':'Can you distinguish what every student must take from the choices available to them?',
      'sample-pathway':'Does one valid course sequence meet the requirements and the stated offering assumptions?',
      prerequisites:'Does each condition support needed preparation, with AND, OR, and concurrent enrollment used correctly?',
      restrictions:'Is the educational reason for each restriction clear, and can students understand how to meet it?',
      'course-use':'Is the course’s required, choice, or elective role documented for each affected program?',
      duplication:'Does the comparison use specific curricular content and distinguish completed consultation from planned discussion?',
      'program-duplication':'Does the comparison explain both the relationship and the distinctive academic purpose?',
      resources:'Does the plan identify actual capacity, recurring work, and who will provide the needed support?',
      credits:'Do the credit value, instructional format, and planned student work agree?',
      repeatability:'Are the permitted repeats and cumulative credits clear?',
      'grade-justification':'Does the proposed grading approach fit the work students will produce?',
      'also-offered':'Are the participating units and documented agreement clear?',
      syllabus:'Do the syllabus and proposal agree on identity, learning, work, and evaluation?',
      'syllabus-check':'Have you checked the actual syllabus rather than relying on an earlier version?',
      attachments:'Do the supporting documents agree with the current proposal?',
      'executive-summary':'Does the summary connect educational purpose, evidence of need, curriculum, and feasible support?',
      need:'Can you identify the source of each claim and distinguish evidence from expectation?',
      assessment:'Will the evidence help faculty decide what to improve?',
      enrollment:'Are the assumptions and limits of the projection visible?',
      'program-composition':'Do the existing, revised, and new course credits reconcile with the proposed requirements?',
      admissions:'Are entry requirements, review criteria, and timing understandable to applicants?',
      graduation:'Are the completion conditions consistent with the course rules and current policy?',
      concentrations:'Is the relationship between common requirements and each option clear?',
      'shared-degrees':'Are responsibilities across both degrees and units explicit?',
      'shared-credit-rules':'Does the pathway identify eligible credit and the requirements that remain in each degree?',
      'student-transition':'Can an affected student identify a documented route to completion?',
      retirement:'Does the rationale address curricular consequences and current students?',
      adoption:'Does the request identify the approved course and the local capacity to offer it?',
      'catalog-copy':'Does the revised wording use verified information and current links?',
      licensure:'Are all determinations documented by the responsible office?',
      cip:'Have the classification and applicable submission documents been confirmed?',
      ccn:'Does the request use the current statewide record and relevant documentation?',
      gened:'Can you point to the learning and assessment evidence supporting the requested designation?'
    },
    sections: {
      proposal: {title:'Purpose', prompt:'Explain the educational reason for the proposal.'},
      course: {title:'Catalog wording', prompt:'Make the course’s content and place in the curriculum easy to understand.'},
      teaching: {title:'Teaching and credits', prompt:'Connect the planned learning experience with its workload and evaluation.'},
      curriculum: {title:'Curricular fit', prompt:'Show how the offering connects with documented course and program requirements.'},
      preparation: {title:'Student preparation', prompt:'Make the necessary preparation clear and the entry conditions usable.'},
      learning: {title:'Learning', prompt:'Connect what students will learn with the work that will demonstrate it.'},
      feasibility: {title:'Resources and impact', prompt:'Explain what the change needs and how it affects students and other offerings.'},
      documents: {title:'Supporting material', prompt:'Check the evidence and documents that support the proposal.'},
      preliminary: {title:'Need and feasibility', prompt:'Develop the educational case using documented evidence and realistic capacity.'},
      identity: {title:'Program focus', prompt:'Describe the program’s academic purpose and relationship to existing study.'},
      entry: {title:'Entry and completion', prompt:'Make the path into and through the program clear.'},
      requirements: {title:'Requirements and pathways', prompt:'Distinguish the common requirements, valid choices, and a feasible student pathway.'},
      copy: {title:'Catalog edit', prompt:'Write the revised wording as readers should see it.'},
      transition: {title:'Student transition', prompt:'Show how affected students can complete their remaining work.'}
    }
  };
  return {version:1,checked:'2026-12-14',sources,fields,options,types,studio,
    note:'This preparation studio draws on UNM’s published proposal guides. Current Kuali field requirements, conditional sections, and text limits must be checked in the live form. Writing prompts and suggested detail are Atlas guidance. Original examples are illustrative; adaptations from public records are labeled and sourced. An example does not establish approval of your proposal.',
    institutionalScope:'Registrar and Graduate Studies sources provide institutional guidance. Arts & Sciences materials are identified as college-specific; other colleges may have additional expectations.'};
});
