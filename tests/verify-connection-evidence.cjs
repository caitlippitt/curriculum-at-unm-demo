/* Tests of role semantics and source boundaries, separate from presentation. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const childProcess = require('node:child_process');
const M = require('../connection-evidence-model.js');
const root = path.resolve(__dirname, '..');
const roles = rows => Object.fromEntries(M.classifyRows(rows).courses.map(c => [c.code, c.role]));
const course = (data, code) => data.courses.find(c => c.code === code);

// Shared core across alternative whole-program branches is entailed. A course
// merely present in one branch is a choice, and linked course/lab pairs stay
// together as one branch rather than being counted as two alternatives.
assert.deepEqual(roles([
  [0, 'rule', 'Complete 1 of the following'],
  [1, 'note', 'Major'], [2, 'rule', 'Complete all of the following'],
  [3, 'course', 'GEOG 1115', '3'], [3, 'course', 'GEOG 381', '3'],
  [1, 'note', 'Second Major'], [2, 'rule', 'Complete all of the following'],
  [3, 'course', 'GEOG 1115', '3'], [3, 'course', 'GEOG 1115L', '1']
]), {'GEOG 381': 'choice', 'GEOG 1115': 'required', 'GEOG 1115L': 'choice'});

const chooseTwo = M.classifyRows([
  [0, 'rule', 'Complete 2 of the following'],
  [1, 'rule', 'Complete the following:'], [2, 'course', 'TEST 101', '3'], [2, 'course', 'TEST 102', '3'],
  [1, 'rule', 'Complete the following:'], [2, 'course', 'TEST 101', '3'], [2, 'course', 'TEST 103', '3'],
  [1, 'rule', 'Complete the following:'], [2, 'course', 'TEST 104', '3'], [2, 'course', 'TEST 104L', '1']
]);
assert.equal(course(chooseTwo, 'TEST 101').role, 'required');
assert.equal(course(chooseTwo, 'TEST 104').role, 'choice');
assert.equal(course(chooseTwo, 'TEST 104L').role, 'choice');
assert.equal(chooseTwo.courses.length, 5);

// Minimum-credit menus do not make every listed course compulsory. A single
// positive named option entails its identity without estimating repetitions.
assert.deepEqual(roles([
  [0, 'rule', 'Complete all of the following'],
  [1, 'rule', 'Earn at least 3 credits from the following:'],
  [2, 'course', 'MATH 1430', '3'], [2, 'course', 'MATH 1512', '4'],
  [1, 'rule', 'Earn at least 6 credits from the following:'], [2, 'course', 'CHEM 623', '1']
]), {'CHEM 623': 'required', 'MATH 1430': 'choice', 'MATH 1512': 'choice'});
assert.equal(roles([[0, 'rule', 'Earned between 0 and 3 credits from the following:'], [1, 'course', 'TEST 101', '3']])['TEST 101'], 'choice');
assert.equal(roles([[0, 'rule', 'Complete at least -1 of the following:'], [1, 'course', 'TEST 101', '3']])['TEST 101'], 'unresolved');

// Grade clauses qualify completion, but their explicit each/at-least selection
// semantics are usable. The model does not evaluate an individual's grades.
assert.deepEqual(roles([
  [0, 'rule', 'Complete all of the following'],
  [1, 'note', 'Earned a minimum grade of C in each of the following:'], [2, 'course', 'STAT 345', '3'],
  [1, 'note', 'Earned a minimum grade of B- in at least 1 of the following:'],
  [2, 'course', 'MATH 314', '3'], [2, 'course', 'MATH 321', '3']
]), {'MATH 314': 'choice', 'MATH 321': 'choice', 'STAT 345': 'required'});

// A reference in an exclusion is not a positive connection. A different, valid
// occurrence of the same code remains usable with that valid source context.
const exclusions = M.classifyRows([
  [0, 'rule', 'Complete all of the following'],
  [1, 'note', 'Complete at least 3 courses from BIOL 401 - 498, excluding:'],
  [2, 'course', 'BIOL 403', '1 - 3'], [2, 'course', 'BIOL 430', '1'],
  [1, 'rule', 'Complete at least 1 of the following:'],
  [2, 'course', 'BIOL 430', '1'], [2, 'course', 'BIOL 431', '1']
]);
assert.equal(course(exclusions, 'BIOL 403'), undefined);
assert.equal(course(exclusions, 'BIOL 430').role, 'choice');
assert(!course(exclusions, 'BIOL 430').contexts.some(c => c.path.some(s => /excluding/.test(s))));
assert(exclusions.issues.some(s => s.includes('BIOL 403')));

// Gen Ed is a source-context classification, not a subject-prefix blacklist.
// A mixed-context code remains available outside the Gen Ed comparison.
const contexts = M.classifyRows([
  [0, 'rule', 'Complete all of the following'],
  [1, 'rule', 'General Education Requirements'], [2, 'rule', 'Complete the following:'],
  [3, 'course', 'MATH 1350', '3'], [3, 'course', 'ENGL 1120', '3'],
  [1, 'rule', 'Required Supportive Courses'], [2, 'rule', 'Complete the following:'], [3, 'course', 'MATH 1350', '3'],
  [1, 'rule', 'Electives'], [2, 'rule', 'Earn at least 3 credits from the following:'],
  [3, 'course', 'GEOG 2115', '3'], [3, 'course', 'GEOG 2170', '3']
]);
assert.equal(course(contexts, 'ENGL 1120').generalEducation, true);
assert.equal(course(contexts, 'MATH 1350').generalEducation, false);
assert.equal(course(contexts, 'MATH 1350').supporting, true);
assert.equal(course(contexts, 'MATH 1350').role, 'required');
assert.equal(course(contexts, 'GEOG 2115').role, 'elective');

for (const label of ['Recommended Courses', 'Prerequisites', 'If students entered before 2025']) {
  assert.equal(roles([[0, 'note', label], [1, 'rule', 'Complete the following:'], [2, 'course', 'TEST 101', '3']])['TEST 101'], 'unresolved');
}
const admission = M.classifyRows([[0, 'rule', 'Complete the following:'], [1, 'course', 'TEST 101', '3']], {field: 'Admissions Requirements'});
assert.equal(course(admission, 'TEST 101').role, 'unresolved');
const recommended = M.classifyRows([
  [0, 'rule', 'Complete all of the following'],
  [1, 'rule', 'Complete the following:'], [2, 'course', 'TEST 101', '3'],
  [1, 'note', 'The courses listed above are suggested, and other courses may be substituted.']
]);
assert.equal(course(recommended, 'TEST 101').role, 'unresolved');
assert(course(recommended, 'TEST 101').contexts.some(c => c.path.some(s => /suggested/.test(s))));

const fields = ['Admissions Requirements', 'Certificate Requirements', 'Concentration Description', 'Concentration Required', 'Concentration Requirements', 'Degree Hours', 'Emphasis Hours', 'Emphasis Rules', 'Graduation Requirements', 'Minimum Major Hours', 'Minor Requirements', 'Program Description', 'Requirements'];
const sourceLines = ['Complete all of the following', '  Complete the following:', '    ENGL1120 - Composition II (3)', '  ENGL 1120 is waived for students meeting the published examination requirement.', '<p>Students apply statistical methods to environmental questions. Applications of spatial analysis inform community planning.</p><h3>Admissions Requirements</h3><p>Applicants must submit an application fee and GPA.</p>'];
const fixtureInput = {id: '0000000000000000', structured: {parent: null, groups: [['Program requirements', [[0, 'rule', 'Complete all of the following'], [1, 'rule', 'Complete the following:'], [2, 'course', 'ENGL 1120', '3'], [1, 'note']]]]}, full: {parent: null, fields: [[12, [[0, 1, 2, 3]]], [11, [[4]]]]}, fieldNames: fields, lines: sourceLines};
const unchanged = JSON.stringify(fixtureInput), fixture = M.buildRecord(fixtureInput);
assert.equal(JSON.stringify(fixtureInput), unchanged, 'Source records remain immutable');
assert.equal(course(fixture, 'ENGL 1120').role, 'unresolved');
assert(fixture.description.includes('apply statistical methods'));
assert(fixture.description.includes('Applications of spatial analysis'));
assert(!fixture.description.includes('application fee'));
assert.equal(fixture.descriptionField, 'Program Description');
assert.deepEqual(fixture.titles, ['Composition II']);

// Rebuild against the source and inspect real, independent disciplinary cases.
childProcess.execFileSync(process.execPath, ['scripts/build-connection-evidence.cjs', '--check'], {cwd: root, stdio: 'pipe'});
const context = {window: {}};
for (const file of ['program-directory-data.js', 'connection-evidence-data.js']) vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
const data = context.window.AtlasConnectionEvidence, directory = context.window.AtlasProgramDirectory;
assert.equal(data.schema, 1);
assert.equal(data.edition, '2026–2027');
assert.equal(data.snapshot, '2026-12-09');
assert.equal(data.methodVersion, M.METHOD_VERSION);
assert.deepEqual(Object.keys(data.records).sort(), Array.from(directory, r => r.id).sort());
assert.equal(Object.keys(data.records).length, 978);
let references = 0;
for (const [id, record] of Object.entries(data.records)) {
  const source = JSON.parse(fs.readFileSync(path.join(root, 'workspace/public-requirements', id[0] + '.json'), 'utf8')).records[id];
  const own = new Set(source.groups.flatMap(([, rows]) => rows.filter(r => r[1] === 'course').map(r => r[2])));
  assert.equal(record.parentId, source.parent || null);
  assert.equal(new Set(record.courses.map(c => c.code)).size, record.courses.length);
  for (const c of record.courses) {
    references++;
    assert(own.has(c.code), 'Only own exact source references are allowed: ' + id + ' ' + c.code);
    assert(['required', 'choice', 'elective', 'unresolved'].includes(c.role));
    assert(c.contexts.length && c.contexts.every(x => typeof x.field === 'string' && Array.isArray(x.path)));
    assert.equal(c.generalEducation, c.contexts.every(x => x.generalEducation === true));
  }
}
const bs = data.records['868266ab8d980aa6'], ba = data.records['0b8a8b54b09b795d'];
assert.equal(bs.courses.filter(c => c.role === 'required').length, 8);
assert.equal(course(bs, 'GEOG 1165').role, 'choice');
assert.equal(course(bs, 'GEOG 1175').role, 'choice');
assert.equal(course(ba, 'GEOG 1150').role, 'elective');
assert.equal(course(ba, 'GEOG 2115').role, 'elective');
assert(bs.issues.some(s => /not expanded/.test(s)), 'Open Geography elective ranges retain their coverage limitation');
assert(!bs.description.includes('Departmental Honors'));

const biology = data.records['8714725120086b67'];
assert.equal(course(biology, 'BIOL 403'), undefined);
assert.equal(course(biology, 'BIOL 430').role, 'choice');
assert.equal(course(biology, 'BIOL 351').role, 'choice');
assert.equal(course(biology, 'BIOL 352L').role, 'choice');
assert.equal(course(biology, 'MATH 1350').role, 'required');
assert.equal(course(biology, 'MATH 1350').supporting, true);
assert.equal(course(biology, 'MATH 1350').generalEducation, false);
assert.equal(course(biology, 'MATH 1512').role, 'choice');

const cs = data.records['264c85d84fe72f4a'];
assert.equal(course(cs, 'CS 361L').role, 'required');
assert.equal(course(cs, 'MATH 314').role, 'choice');
assert.equal(course(cs, 'MATH 321').role, 'choice');
assert.equal(course(cs, 'ENGL 1120').role, 'unresolved');
assert.equal(course(cs, 'CHEM 1215').role, 'choice');
assert.equal(data.records['1ca5f04aa9370308'].courses.length, 0, 'Narrative Anthropology choices and child concentrations are not invented parent requirements');
assert.equal(course(data.records['8a343275487300ae'], 'GEOG 2115').role, 'required', 'Grade-qualified course is required within its concentration');
assert(data.records['8a343275487300ae'].parentId);
assert.equal(course(data.records['e05e823b0362c691'], 'NATV 667').role, 'unresolved');
assert(course(data.records['e05e823b0362c691'], 'NATV 667').contexts.some(c => c.path.some(s => s.includes('OR Additional'))));
assert(!data.records['2263f0a0a1fd109c'].courses.some(c => c.role === 'required' && c.contexts.every(x => x.field === 'Emphasis Rules')), 'Unselected loose emphases are not a universal parent core');

console.log('Connection evidence passed: exact source parity, 978 identities, ' + references + ' own references, entailed core, nested and grade-qualified choices, exclusions, source qualifications, concentration scope, and substantive catalog language.');
