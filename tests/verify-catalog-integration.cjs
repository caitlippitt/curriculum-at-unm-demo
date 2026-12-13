/* Current catalog boundaries, conservative rule conversion, and source isolation. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const M = require('../atlas-catalog-model.js');
const D = require('../degree-design-model.js');
const Project = require('../atlas-project-model.js');
const source = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'program-directory-data.js'), 'utf8'), source);
const directory = Array.from(source.window.AtlasProgramDirectory);
const byId = new Map(directory.map(program => [program.id, program]));
const shards = new Map();
function json(relative) {
  if (!shards.has(relative)) shards.set(relative, JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8')));
  return shards.get(relative);
}
function published(id) {
  return M.record(byId.get(id), json('workspace/public-requirements/' + id[0] + '.json'), json('workspace/public-requirements-full/' + id[0] + '.json'));
}
function fixture(id, rows, {parent = null, credits = '120', campus = 'Main + North Campus', name = 'Example program'} = {}) {
  const lines = rows.map(row => ' '.repeat(row[0] * 2) + (row[1] === 'course' ? row[2].replace(' ', '') + ' - Example course (' + (row[3] || '') + ')' : row[2] || 'A source condition that needs review.'));
  const full = {schema: 2, edition: M.EDITION, snapshot: '2026-12-09', fieldNames: Array.from({length: 13}, (_, i) => i === 12 ? 'Requirements' : 'Field ' + i), lines, records: {[id]: {parent, fields: [[12, [lines.map((_, i) => i)]]]}}};
  const structured = {schema: 1, edition: M.EDITION, snapshot: '2026-12-09', records: {[id]: {parent, credits: [['Degree hours', credits]], groups: [['Program requirements', rows]], unresolved: false}}};
  const program = {id, name, campus, unit: 'Example unit', department: 'Example department', catalog: 'https://catalog.unm.edu/', level: parent ? 'Concentrations' : 'Undergraduate degrees'};
  return {item: M.record(program, structured, full), program, structured, full};
}

const simple = fixture('0000000000000001', [
  [0, 'rule', 'Complete all of the following'],
  [1, 'course', 'TEST 100', '3'],
  [1, 'rule', 'Complete at least 1 of the following:'],
  [2, 'course', 'TEST 200', '3'], [2, 'course', 'TEST 201', '3'],
  [1, 'rule', 'Earn at least 6 credits from the following:'],
  [2, 'course', 'TEST 300', '3-6'], [2, 'course', 'TEST 301', '3']
]);
const simpleSelection = M.select(simple.item), starter = M.starter(simpleSelection, D);
assert.equal(starter.scenario.courses.length, 5);
assert.equal(starter.scenario.groups.length, 3);
assert.equal(starter.scenario.courses.find(course => course.code === 'TEST 100').placement, 'Unplaced');
assert(starter.scenario.courses.filter(course => course.code !== 'TEST 100').every(course => course.placement === 'Not selected'), 'Choice candidates must remain unselected.');
assert.equal(starter.scenario.courses.find(course => course.code === 'TEST 300').credits, null, 'Variable credit must not become an invented fixed credit.');
assert.equal(starter.scenario.groups.find(group => group.minCount !== null).minCount, 1);
assert.equal(starter.scenario.groups.find(group => group.minCredits !== null).minCredits, 6);
assert(starter.unresolved.some(issue => issue.kind === 'course-credits'));
assert.equal(starter.scenario.totalMin, 120);
assert(starter.scenario.courses.every(course => course.level === 'Unknown' && course.term === null), 'Course level and scheduling cannot be inferred from catalog codes.');
assert.equal(starter.sourceBasis.snapshot, '2026-12-09');
assert.equal(starter.sourceBasis.programId, simple.item.program.id);
assert.equal(starter.summary.complete, false);
starter.scenario.courses[0].title = 'Changed proposal';
assert.notEqual(starter.baseline.courses[0].title, 'Changed proposal', 'The proposal must not mutate the baseline.');
D.validate(starter.scenario);
D.validate(starter.baseline);

const branching = fixture('0000000000000002', [
  [0, 'rule', 'Complete 1 of the following'],
  [1, 'rule', 'Complete all of the following'], [2, 'course', 'TEST 400', '3'],
  [1, 'rule', 'Complete all of the following'], [2, 'course', 'TEST 500', '3']
]);
const conditional = M.starter(M.select(branching.item), D);
assert.equal(conditional.scenario.groups.length, 0, 'Conditional branches must not become independent compulsory groups.');
assert(conditional.scenario.courses.every(course => course.placement === 'Not selected'));
assert(conditional.unresolved.some(issue => issue.rule === 'Complete 1 of the following'));
assert.equal(M.starter(M.select(fixture('0000000000000003', [[0, 'rule', 'Complete 1 of the following'], [1, 'course', 'TEST 600', '3'], [1, 'course', 'TEST 601', '3']]).item), D).scenario.groups.length, 0, 'An exact maximum must not silently become a minimum-only rule.');

const childA = fixture('0000000000000004', [[0, 'rule', 'Complete the following:'], [1, 'course', 'SPEC 101', '3']], {parent: simple.item.program.id, name: 'Selected concentration'}).item;
const childB = fixture('0000000000000005', [[0, 'rule', 'Complete the following:'], [1, 'course', 'SPEC 201', '3']], {parent: simple.item.program.id, name: 'Other concentration'}).item;
const selectedA = M.select(simple.item, childA), selectedB = M.select(simple.item, childB);
assert(!simpleSelection.namedCourses.some(course => course.code.startsWith('SPEC')), 'A parent alone must not union concentrations.');
assert(selectedA.namedCourses.some(course => course.code === 'SPEC 101'));
assert(!selectedA.namedCourses.some(course => course.code === 'SPEC 201'), 'An unrelated concentration must never enter the chosen baseline.');
assert.equal(selectedA.namedCourses.find(course => course.code === 'SPEC 101').references[0].scope, 'concentration');
assert.throws(() => M.select(branching.item, childA), /does not belong/);
assert.throws(() => M.select(childA), /parent program/);
assert.throws(() => M.select(simple.item, {...childA, program: {...childA.program, campus: 'UNM-Taos'}}), /does not belong/);
const comparison = M.compare(selectedA, selectedB);
assert.equal(comparison.shared.length, simpleSelection.namedCourses.length);
assert.deepEqual(comparison.leftOnly.map(course => course.code), ['SPEC 101']);
assert.deepEqual(comparison.rightOnly.map(course => course.code), ['SPEC 201']);
assert(comparison.notes.some(note => note.includes('does not establish equivalent')));
assert.throws(() => M.compare(simpleSelection, {...selectedA, snapshot: '2025-12-09'}), /same current/);
assert.throws(() => M.record(simple.program, {...simple.structured, edition: '2022–2023'}, simple.full), /2026–2027/);
assert.throws(() => M.record(simple.program, {...simple.structured, snapshot: '2026-12-10'}, simple.full), /different snapshot/);
const badFull = JSON.parse(JSON.stringify(simple.full)); badFull.records[simple.program.id].fields[0][1][0][0] = 999999;
assert.throws(() => M.record(simple.program, simple.structured, badFull), /source line/);
const overCapacity = M.starter(simpleSelection, {...D, MAX_COURSES: 2});
assert.equal(overCapacity.scenario, null);
assert.equal(overCapacity.baseline, null);
assert(overCapacity.unresolved.some(issue => issue.kind === 'capacity' && issue.message.includes('No partial baseline')));

// Verify actual Geography semantics and every available current identity against
// the existing editor schema. This guards against silent conversion losses, not
// against UI wording or implementation details.
const geography = M.select(published('868266ab8d980aa6'));
const geographyStarter = M.starter(geography, D);
assert.equal(geography.namedCourses.length, 10);
assert(geographyStarter.scenario);
assert.equal(geographyStarter.scenario.courses.length, 10);
assert.equal(geographyStarter.scenario.totalMin, 120);
assert(geographyStarter.unresolved.some(issue => issue.rule === 'Complete 1 of the following'));
assert(geographyStarter.scenario.courses.every(course => course.placement === 'Not selected'), 'The nested Major/Second Major source cannot be flattened into automatic compulsory courses.');
const retainedRules = geography.records[0].fields.find(field => field.index === 12).values.flat().join('\n');
assert(retainedRules.includes('Second Major'));
assert(retainedRules.includes('Four upper-division courses from any elective group'));
let imported = 0, capacity = 0, maxCourses = 0, snapshotRoundtrips = 0, maxProjectBytes = 0;
let largestSnapshot = {id: '', name: '', bytes: 0, characters: 0};
for (const program of directory) {
  const item = published(program.id), parent = item.parentId ? published(item.parentId) : item;
  const selection = M.select(parent, item.parentId ? item : null), result = M.starter(selection, D);
  maxCourses = Math.max(maxCourses, selection.namedCourses.length);
  if (result.scenario) {
    assert.equal(result.scenario.courses.length, selection.namedCourses.length, 'Every named candidate must survive: ' + program.id);
    assert.equal(new Set(result.scenario.courses.map(course => course.code)).size, result.scenario.courses.length);
    D.validate(result.scenario); D.validate(result.baseline); imported++;
  } else { assert(result.unresolved.some(issue => issue.kind === 'capacity' || issue.kind === 'course-identity')); capacity++; }
  assert.equal(result.sourceBasis.programId, parent.program.id);
  assert.equal(result.sourceBasis.concentrationId, item.parentId ? item.program.id : '');
  assert.equal(result.sourceBasis.records.length, item.parentId ? 2 : 1);

  // A portable project must carry the exact already-public source fields and
  // structured rule rows, not just a link, date, or conversion interpretation.
  // Exercise the model's real source depth/node/size bounds and complete project
  // export/import for every parent or explicitly selected concentration.
  const sourceSnapshot = {edition: selection.edition, date: selection.snapshot, records: selection.records};
  const snapshotJSON = JSON.stringify(sourceSnapshot), bytes = Buffer.byteLength(snapshotJSON, 'utf8');
  if (bytes > largestSnapshot.bytes) largestSnapshot = {id: program.id, name: program.name, bytes, characters: snapshotJSON.length};
  const project = Project.patch(Project.blank('catalog-snapshot-' + program.id), {
    title: (selection.program.name + (selection.concentration ? ' · ' + selection.concentration.name : '')).slice(0, 240),
    programId: selection.program.id, concentrationId: selection.concentration?.id || '',
    programName: selection.program.name, unit: selection.program.department || selection.program.unit,
    campus: selection.program.campus, catalogEdition: selection.edition,
    sourceSnapshot, sourceBasis: result.sourceBasis, degree: result.scenario, baseline: result.baseline
  });
  assert.equal(JSON.stringify(project.sourceSnapshot), snapshotJSON, 'Project validation changed the captured source: ' + program.id);
  const exported = Project.serialize(project), restored = Project.importRecord(exported);
  maxProjectBytes = Math.max(maxProjectBytes, Buffer.byteLength(exported, 'utf8'));
  assert.equal(JSON.stringify(restored.sourceSnapshot), snapshotJSON, 'Source wording, rows, or metadata changed after project export/import: ' + program.id);
  assert.deepEqual(restored.sourceSnapshot.records, selection.records, 'Parent/concentration source records must round-trip exactly: ' + program.id);
  assert.deepEqual(restored, project, 'The complete catalog project must round-trip without losing its baseline, draft, or provenance: ' + program.id);
  assert.equal(JSON.stringify(sourceSnapshot), snapshotJSON, 'Project serialization mutated its source input: ' + program.id);
  snapshotRoundtrips++;
}
assert.equal(imported + capacity, directory.length);
assert.equal(directory.length, 978);
assert.equal(snapshotRoundtrips, directory.length);

async function loaderChecks() {
  const requests = [], browser = {
    AtlasCatalogModel: M, AtlasProgramDirectory: directory,
    document: {currentScript: {src: 'https://atlas.example/atlas-catalog.js'}, baseURI: 'https://atlas.example/index.html'},
    fetch: async url => {
      const relative = new URL(url).pathname.slice(1);
      assert(/^workspace\/public-requirements(?:-full)?\/(?:[0-9a-f]|concentrations)\.json$/.test(relative), 'Only public current shards may be requested.');
      requests.push(relative);
      return {ok: true, json: async () => json(relative)};
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'atlas-catalog.js'), 'utf8'), {window: browser, URL});
  const loaded = await browser.AtlasCatalog.load('868266ab8d980aa6');
  assert.deepEqual(Array.from(loaded.namedCourses, course => course.code), geography.namedCourses.map(course => course.code));
  const before = requests.length; await browser.AtlasCatalog.load('868266ab8d980aa6');
  assert.equal(requests.length, before, 'Successful shard requests should be cached.');
  await assert.rejects(browser.AtlasCatalog.load('../../private'), /published/);
  assert.equal(requests.length, before, 'Invalid identifiers must not make requests.');
  const concentration = directory.find(program => published(program.id).parentId);
  const byChild = await browser.AtlasCatalog.load(concentration.id);
  const byParent = await browser.AtlasCatalog.load(byChild.program.id, {concentrationId: concentration.id});
  assert.equal(byChild.concentration.id, concentration.id);
  assert.deepEqual(Array.from(byChild.namedCourses, course => course.code), Array.from(byParent.namedCourses, course => course.code));
  assert.equal(byChild.records.length, 2);
  assert(byChild.availableConcentrations.some(program => program.id === concentration.id));
  const parentOnly = await browser.AtlasCatalog.load(byChild.program.id);
  assert.equal(parentOnly.records.length, 1);
  assert.equal(parentOnly.concentration, null);
  const otherChild = directory.find(program => { const parent = published(program.id).parentId; return parent && parent !== byChild.program.id; });
  await assert.rejects(browser.AtlasCatalog.load(byChild.program.id, {concentrationId: otherChild.id}), /does not belong/);
}

loaderChecks().then(() => {
  console.log('Current catalog integration verified: ' + imported + ' complete named-candidate imports, ' + capacity + ' explicit capacity exceptions; maximum selected candidate set ' + maxCourses + '.');
  console.log('Exact public source snapshot project roundtrips: ' + snapshotRoundtrips + '. Largest snapshot: ' + largestSnapshot.bytes + ' UTF-8 bytes (' + largestSnapshot.characters + ' JSON characters), ' + largestSnapshot.id + ' · ' + largestSnapshot.name + '. Largest complete exported project: ' + maxProjectBytes + ' UTF-8 bytes.');
}).catch(error => { console.error(error); process.exitCode = 1; });
