/* Independent unit-matrix semantics. Profiles are explicit evidence fixtures. */
'use strict';
const assert = require('node:assert/strict');
const M = require('../atlas-visual-model.js');
const campus = 'Main + North Campus';
const codes = ['TEST 101', 'TEST 102', 'TEST 103', 'TEST 104', 'TEST 105', 'TEST 106', 'MATH 1350', 'ENGL 1120'];
const projection = {codes};
const idx = code => codes.indexOf(code);
const ref = (code, role, extra = {}) => ({code, role, requiredInScope: role === 'required', concentrationDependent: false, generalEducation: false, ...extra});
const program = (id, unit, extra = {}) => ({id, name: id, campus, unit, department: 'Department ' + id, level: 'Undergraduate degrees', ...extra});
const rows = [program('a1', 'Area A'), program('a2', 'Area A'), program('b1', 'Area B')];
const profiles = new Map([
  ['a1', [ref('TEST 101', 'required'), ref('TEST 102', 'required'), ref('TEST 103', 'choice'), ref('TEST 104', 'unresolved'), ref('TEST 105', 'required', {requiredInScope: false, concentrationDependent: true}), ref('TEST 106', 'unresolved', {concentrationDependent: true}), ref('MATH 1350', 'required', {supporting: true}), ref('ENGL 1120', 'required', {generalEducation: true})]],
  ['a2', [ref('TEST 103', 'elective'), ref('TEST 104', 'unresolved')]],
  ['b1', [ref('TEST 101', 'required'), ref('TEST 102', 'elective'), ref('TEST 103', 'choice'), ref('TEST 104', 'choice'), ref('TEST 105', 'required'), ref('TEST 106', 'required'), ref('MATH 1350', 'required'), ref('ENGL 1120', 'required', {generalEducation: true})]]
]);
const calls = [];
const analysis = {profile(id, options = {}) {
  calls.push({id, ...options});
  const courses = (profiles.get(id) || []).filter(c => options.includeGeneralEducation || !c.generalEducation);
  return {courses: new Map(courses.map(c => [c.code, c]))};
}};

let groups = M.connectionEvidenceAreas(rows, projection, analysis, {campus});
const a = groups.find(g => g.key === 'Area A'), b = groups.find(g => g.key === 'Area B');
assert(a && b);
assert.equal(a.n, 2);
assert.equal(a.withRefs, 2);
assert.equal(a.codes.get(idx('TEST 103')).length, 2, 'Evidence lists both programs using a code');
assert.equal(M.sharedRoleCodes(a, b).filter(code => code === idx('TEST 103')).length, 1, 'Matrix counts a distinct course once, not once per matching program pair');
assert.equal(M.connectionRole(a, b, idx('TEST 101')), 'required', 'A unit-level required link means required by at least one program on each side, not by all programs');
assert.equal(a.codes.get(idx('TEST 101')).length, 1);
assert.equal(M.connectionRole(a, b, idx('TEST 102')), 'requiredOptional');
assert.equal(M.connectionRole(a, b, idx('TEST 103')), 'optional');
assert.equal(M.connectionRole(a, b, idx('TEST 104')), 'unresolved', 'Unknown roles are not inferred to be elective or required');
assert.equal(M.connectionRole(a, b, idx('TEST 105')), 'concentration', 'Required within an unselected concentration is not a common program requirement');
assert.equal(M.connectionRole(a, b, idx('TEST 106')), 'unresolved', 'Concentration association does not resolve unknown requirement status');
assert.equal(M.connectionRole(a, b, idx('MATH 1350')), 'required', 'Explicit supporting mathematics remains primary evidence');
assert(!M.sharedRoleCodes(a, b).includes(idx('ENGL 1120')));
assert(calls.every(call => call.includeGeneralEducation === false));
const partition = ['required', 'requiredOptional', 'optional', 'concentration', 'unresolved'].flatMap(role => M.sharedRoleCodes(a, b, role));
assert.equal(new Set(partition).size, partition.length);
assert.deepEqual(partition.sort((x, y) => x - y), M.sharedRoleCodes(a, b).slice().sort((x, y) => x - y));

groups = M.connectionEvidenceAreas(rows, projection, analysis, {campus, includeGeneralEducation: true});
assert(M.sharedRoleCodes(groups.find(g => g.key === 'Area A'), groups.find(g => g.key === 'Area B')).includes(idx('ENGL 1120')));
assert(calls.slice(-rows.length).every(call => call.includeGeneralEducation === true), 'The display option reaches every underlying profile');

// Campus and parent-unit identity must survive aggregation, even when the
// visible unit labels coincide. An all-campus view cannot merge their evidence.
const scopeRows = [
  program('main', 'Repeated Area'),
  program('branch', 'Repeated Area', {campus: 'UNM-Gallup'}),
  program('other', 'Other Area', {campus: 'UNM-Gallup'})
];
for (const r of scopeRows) profiles.set(r.id, [ref('TEST 101', 'required')]);
const scoped = M.connectionEvidenceAreas(scopeRows, projection, analysis, {campus});
assert.equal(scoped.length, 1);
assert([...scoped[0].codes.values()].flat().every(item => item.r.campus === campus));
const allCampuses = M.connectionEvidenceAreas(scopeRows, projection, analysis, {});
assert.equal(allCampuses.length, 3, 'Different campuses retain distinct academic-area identities');
for (const group of allCampuses) assert.equal(new Set([...group.codes.values()].flat().map(item => item.r.campus)).size, 1);

const departmentRows = [
  program('dept1', 'Parent One', {campus: 'UNM-Gallup', department: 'Same Department'}),
  program('dept2', 'Parent Two', {campus: 'UNM-Gallup', department: 'Same Department'}),
  program('joint', 'Parent One', {campus: 'UNM-Gallup', department: 'One; Two'}),
  program('missing', 'Parent One', {campus: 'UNM-Gallup', department: ''})
];
for (const r of departmentRows) profiles.set(r.id, [ref('TEST 101', 'required')]);
const branchDepartments = M.connectionEvidenceAreas(departmentRows.slice(0, 2), projection, analysis, {campus: 'UNM-Gallup'});
assert.equal(branchDepartments.length, 2, 'A department identity includes its parent academic unit');
const collegeDepartments = M.connectionEvidenceAreas(departmentRows, projection, analysis, {campus: 'UNM-Gallup', college: 'Parent One'});
assert.equal(collegeDepartments.length, 1);
assert([...collegeDepartments[0].codes.values()].flat().every(item => item.r.id === 'dept1'), 'Ambiguous joint and missing department assignments are not inferred');

console.log('Connection matrix passed: distinct-course counts, role partition, required-in-some-program semantics, concentration uncertainty, supporting/Gen Ed scope, campus identity, and department parent identity.');
