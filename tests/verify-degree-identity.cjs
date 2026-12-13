/* A reused editor row label must not transfer learning/workload evidence to a new course. */
'use strict';
const assert = require('node:assert/strict');
const D = require('../degree-design-model.js');
const M = require('../curriculum-map-model.js');
const R = require('../rotation-model.js');
const P = require('../atlas-planning-model.js');
const models = {degree: D, map: M, rotation: R};
const roundtrip = value => JSON.parse(JSON.stringify(value));
const degree = D.empty();
Object.assign(degree, {program: 'Identity regression degree', unit: 'Example department', edition: '2026–2027', route: 'Same working scope'});
const original = D.addCourse(degree);
Object.assign(original, {code: 'BIOL 1110', title: 'Original course', credits: 3, placement: 'Term', term: 0});
const group = D.addGroup(degree); group.members = [original.id];
assert(original.creationId && original.creationId.length <= 80);
const originalIdentity = original.creationId;
assert.equal(D.validate(roundtrip(degree)).courses[0].creationId, originalIdentity, 'Creation identity survives JSON export/import.');
assert.deepEqual(D.validate(D.validate(degree)), D.validate(degree), 'Validation must not generate replacement identities.');

function evidence(sourceDegree) {
  const project = {degree: sourceDegree};
  project.mapping = P.sync(project, 'mapping', models).record;
  project.rotation = P.sync(project, 'rotation', models).record;
  const outcome = M.addOutcome(project.mapping); outcome.statement = 'A preserved learning outcome.';
  M.setCell(project.mapping, project.mapping.courses[0].id, outcome.id, 'D', 'Evidence belonging to the original course.');
  project.rotation.courses[0].offerings[0].sections = 2;
  project.rotation.courses[0].pre = 'MATH 1215';
  return project;
}
const project = evidence(degree);
const renamed = D.validate(roundtrip(degree)); renamed.courses[0].code = 'BIOL 1120';
assert.equal(renamed.courses[0].creationId, originalIdentity, 'A code edit retains its creation identity.');
const renamedMap = P.sync({...project, degree: renamed}, 'mapping', models).record;
assert.equal(renamedMap.courses.length, 1);
assert.equal(renamedMap.courses[0].id, project.mapping.courses[0].id);
assert.equal(renamedMap.courses[0].code, 'BIOL 1120');
assert.deepEqual(renamedMap.cells, project.mapping.cells);

function replacement(sourceDegree) {
  const changed = D.validate(roundtrip(sourceDegree)), previousId = changed.courses[0].id;
  D.remove(changed, previousId);
  const added = D.addCourse(changed);
  Object.assign(added, {code: 'GEOG 1150', title: 'A newly added course', credits: 3, placement: 'Term', term: 1});
  changed.groups[0].members = [added.id];
  assert.equal(added.id, previousId, 'Exercise the actual freed c-number reuse case.');
  assert.notEqual(added.creationId, sourceDegree.courses[0].creationId);
  return D.validate(roundtrip(changed));
}
function verifyReplacement(prior, changed) {
  const mapping = P.sync({...prior, degree: changed}, 'mapping', models).record;
  const old = mapping.courses.find(course => course.code === 'BIOL 1110'), added = mapping.courses.find(course => course.code === 'GEOG 1150');
  assert(old && added, 'The old evidence and new course remain distinct.');
  assert.equal(old.id, prior.mapping.courses[0].id);
  assert.equal(old.role, 'Undecided');
  assert.notEqual(added.id, old.id);
  assert.deepEqual(mapping.cells, prior.mapping.cells, 'Assessment artifacts must remain attached to the original course.');
  assert(!Object.keys(mapping.cells).some(key => key.startsWith(added.id + ':')));
  const rotation = P.sync({...prior, degree: changed}, 'rotation', models).record;
  const oldOffering = rotation.courses.find(course => course.code === 'BIOL 1110'), newOffering = rotation.courses.find(course => course.code === 'GEOG 1150');
  assert.equal(oldOffering.role, 'Other offering'); assert.equal(oldOffering.offerings[0].sections, 2);
  assert.equal(oldOffering.pre, 'MATH 1215'); assert.equal(newOffering.offerings[0].sections, null);
  assert.equal(newOffering.pre, '');
  const saved = roundtrip({...prior, degree: changed, mapping, rotation});
  assert(!P.needsSync(saved, 'mapping', models));
  assert(!P.needsSync(saved, 'rotation', models));
  assert.deepEqual(P.sync(saved, 'mapping', models).record, mapping);
  assert.deepEqual(P.sync(saved, 'rotation', models).record, rotation);
}
verifyReplacement(project, replacement(degree));

// Old exports remain valid. An old row can still be renamed, while adding a
// genuinely new row after upgrading assigns an identity that cannot match it.
const legacy = roundtrip(degree); delete legacy.courses[0].creationId;
const legacyNormalized = D.validate(legacy);
assert(!Object.hasOwn(legacyNormalized.courses[0], 'creationId'), 'Legacy row shape must remain unchanged.');
assert.deepEqual(legacyNormalized, legacy, 'The optional identity must not alter a complete legacy source record.');
const legacyProject = evidence(legacyNormalized), legacyRename = D.validate(legacy);
legacyRename.courses[0].code = 'BIOL 1120';
assert.equal(P.sync({...legacyProject, degree: legacyRename}, 'mapping', models).record.courses.length, 1);
verifyReplacement(legacyProject, replacement(legacyNormalized));
const duplicate = D.validate(degree), extra = D.addCourse(duplicate); extra.creationId = originalIdentity;
assert.throws(() => D.validate(duplicate), /duplicate course creation identity/);
console.log('Persistent degree creation identities verified: rename, delete/re-add, legacy imports, planner evidence isolation, and export/import roundtrip.');
