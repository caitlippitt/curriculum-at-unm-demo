/* Model fixtures test evidence semantics rather than a preferred set of neighbors. */
'use strict';
const assert = require('node:assert/strict');
const H = require('../program-hierarchy.js');
const A = require('../connection-analysis-model.js');
const MAIN = 'Main + North Campus', UG = 'Undergraduate degrees', GR = 'Graduate & professional degrees';
const row = (id, name, department, extra = {}) => ({ id, name, campus: MAIN, unit: 'College of Example Sciences', department, award: 'Bachelor of Science', level: UG, parent: '', catalog: 'https://catalog.unm.edu/#/programs/' + id, ...extra });
const course = (code, role = 'required', extra = {}) => ({ code, role, generalEducation: false, supporting: false, contexts: [{ field: 'Requirements', path: ['Disciplinary core', 'Complete all of the following'], role, generalEducation: false, supporting: false }], ...extra });
const narrative = 'Coastal wetlands watershed sediment hydrology flooding habitat restoration estuary salinity monitoring resilience marine shoreline conservation.';
const different = 'Orchestral harmony counterpoint instrumental composition chamber repertoire performance notation arrangement improvisation acoustics ensemble conducting.';
const dir = [
  row('a', 'Coastal systems', 'Coastal Department'),
  row('a2', 'Coastal methods', 'Coastal Department'),
  row('ag', 'Advanced coastal systems', 'Coastal Department', { level: GR, award: 'Master of Science' }),
  row('ac', 'Estuaries', 'Coastal Department', { level: 'Concentrations', parent: 'Coastal systems', catalog: 'https://catalog.unm.edu/#/programs/a' }),
  row('as', 'Shorelines', 'Coastal Department', { level: 'Concentrations', parent: 'Coastal systems', catalog: 'https://catalog.unm.edu/#/programs/a' }),
  row('b', 'Water systems', 'Water Department'),
  row('b2', 'Water practices', 'Water Department'),
  row('language', 'Wetland restoration', 'Restoration Department'),
  row('titles', 'Title-only record', 'Title Department'),
  row('thin', 'Short description', 'Short Department'),
  row('boilerplate', 'Administrative text only', 'Administrative Department'),
  row('unrelated', 'Music', 'Music Department'),
  row('campus', 'Branch coastal systems', 'Branch Department', { campus: 'UNM-Taos' }),
  row('graduate', 'Graduate water systems', 'Graduate Department', { level: GR, award: 'Master of Science' }),
  row('joint', 'Joint systems', 'Joint A; Joint B', { unit: 'College A; College B' }),
  row('fallback', 'Recorded college only', '', { unit: 'College Without Department' })
];
for (let i = 0; i < 10; i++) dir.push(row('other' + i, 'Other program ' + i, 'Other department ' + i));
const records = Object.fromEntries(dir.map(r => [r.id, { description: '', descriptionField: 'Program Description', titles: [], courses: [], issues: [], parentId: r.level === 'Concentrations' ? 'a' : null }]));
records.a.description = narrative;
records.a.courses = [course('WATER 101'), course('WATER 102'), course('WATER 103', 'choice'), course('WATER 104', 'unresolved'), course('GEN 100', 'required', { generalEducation: true }), course('MATH 100', 'required', { generalEducation: true, supporting: true }), course('WATER 105', 'choice'), course('WATER 101')];
records.a2.courses = [course('WATER 103', 'unresolved')];
records.ag.courses = [course('GRAD 501')];
records.ac.description = 'Estuary restoration salinity adaptation ecological modeling conservation marine shoreline resilience flooding habitat sediment hydrology.';
records.ac.descriptionField = 'Concentration Description';
records.ac.courses = [course('WATER 201'), course('WATER 202', 'unresolved'), course('WATER 105')];
records.as.description = different;
records.as.courses = [course('WATER 301')];
records.b.description = different;
records.b.courses = [course('WATER 101'), course('WATER 102', 'choice'), course('WATER 103', 'elective'), course('WATER 104'), course('GEN 100', 'required', { generalEducation: true }), course('MATH 100'), course('WATER 105'), course('WATER 201'), course('WATER 202')];
records.b2.courses = [course('WATER 101')];
records.language.description = narrative + ' Ecological adaptation and ecological restoration.';
records.titles.titles = [narrative];
records.thin.description = 'Coastal wetlands watershed';
records.boilerplate.description = 'Students majoring in programs develop advanced professional skills and experience. Academic advisors approve substitutions. Students obtain departmental approval and consult advisors about requirements.';
records.unrelated.description = different;
records.campus.courses = [course('WATER 101')];
records.graduate.courses = [course('WATER 101'), course('GRAD 501')];
records.joint.courses = [course('WATER 101')];
records.fallback.courses = [course('WATER 101')];
for (let i = 0; i < 10; i++) records['other' + i].courses = [course('WATER 101')];
const evidence = { schema: 1, edition: 'Fixture edition', snapshot: '2026-12-14', methodVersion: 'fixture', records };
const before = JSON.stringify([dir, evidence]), hierarchy = H.build(dir), model = A.create(dir, evidence, hierarchy);
const codes = profile => profile.courses.map(c => c.code);
const byCode = profile => new Map(profile.courses.map(c => [c.code, c]));
const profile = model.profile('a'), own = byCode(profile), selected = model.profile('ac'), selectedCourses = byCode(selected);

// Every supplied parent and linked concentration is reachable. A concentration
// retains its own identity and its parent, without becoming a new credential.
assert.deepEqual(new Set(model.programs.map(p => p.id)), new Set(hierarchy.parents.map(p => p.id)));
assert.deepEqual(new Set(model.concentrations.map(p => p.id)), new Set(['ac', 'as']));
for (const p of [...model.programs, ...model.concentrations]) assert.equal(model.profile(p.id).id, p.id);
assert.equal(selected.kind, 'concentration');
assert.equal(selected.parentId, 'a');
assert.equal(selected.level, UG);
assert(selected.name.includes('Coastal systems') && selected.name.includes('Estuaries'));
assert.equal(model.profile('not-present'), null);
assert.equal(model.related('not-present').total, 0);

// Default evidence excludes GenEd but retains explicit supporting preparation.
assert(!own.has('GEN 100'));
assert(own.has('MATH 100'));
assert(model.profile('a', { includeGeneralEducation: true }).courses.some(c => c.code === 'GEN 100'));
assert.equal(codes(profile).filter(code => code === 'WATER 101').length, 1);
assert.deepEqual(profile.excludedGeneralEducation, ['GEN 100']);

// A required course in one concentration is not required of the parent program.
assert.equal(own.get('WATER 201').role, 'required');
assert.equal(own.get('WATER 201').requiredInScope, false);
assert.equal(own.get('WATER 201').concentrationDependent, true);
assert.equal(own.get('WATER 105').role, 'choice');
assert.equal(own.get('WATER 105').requiredInScope, false, 'An own-program choice is not promoted by a concentration requirement');
assert.equal(own.get('WATER 105').concentrationDependent, false);
assert.equal(selectedCourses.get('WATER 201').requiredInScope, true);
assert.equal(selectedCourses.get('WATER 201').concentrationDependent, false);
assert.equal(selectedCourses.get('WATER 105').requiredInScope, true, 'The explicit chosen concentration may require a parent option');
assert(!selectedCourses.has('WATER 301'), 'A chosen concentration excludes sibling-only courses');
assert(own.has('WATER 301'));
assert(own.get('WATER 201').occurrences.every(o => o.recordId === 'ac' && o.programId === 'a' && o.conditional));
assert.equal(own.get('WATER 101').occurrences[0].contexts[0].role, 'required');

// Independent set arithmetic defines denominators. Unknown roles still count
// as known named references, but do not become compulsory courses.
const comparison = model.compare('a', 'b'), right = model.profile('b');
const leftSet = new Set(codes(profile)), rightSet = new Set(codes(right)), intersection = [...leftSet].filter(c => rightSet.has(c));
assert.equal(comparison.metrics.sharedCount, intersection.length);
assert.equal(comparison.metrics.unionCount, new Set([...leftSet, ...rightSet]).size);
assert.equal(comparison.metrics.jaccard, intersection.length / new Set([...leftSet, ...rightSet]).size);
assert.equal(comparison.metrics.leftShare, intersection.length / leftSet.size);
assert.equal(comparison.metrics.rightShare, intersection.length / rightSet.size);
const categories = Object.fromEntries(comparison.shared.map(c => [c.code, c.category]));
assert.equal(categories['WATER 101'], 'requiredBoth');
assert.equal(categories['WATER 102'], 'requiredOptional');
assert.equal(categories['WATER 103'], 'optionalBoth');
assert.equal(categories['WATER 104'], 'unresolved');
assert.equal(categories['WATER 201'], 'concentrationDependent');
assert.equal(categories['WATER 202'], 'unresolved', 'A concentration association does not resolve an unknown role');
assert.equal(comparison.shared.find(c => c.code === 'WATER 202').concentrationDependent, true);
assert.equal(['requiredBoth', 'requiredOptional', 'optionalBoth', 'concentrationDependent', 'unresolved'].reduce((n, k) => n + comparison[k].length, 0), comparison.shared.length);
const leftRequired = new Set(profile.courses.filter(c => c.requiredInScope).map(c => c.code)), rightRequired = new Set(right.courses.filter(c => c.requiredInScope).map(c => c.code));
const sharedRequired = [...leftRequired].filter(c => rightRequired.has(c));
assert.equal(comparison.metrics.requiredSharedCount, sharedRequired.length);
assert.equal(comparison.metrics.requiredJaccard, sharedRequired.length / new Set([...leftRequired, ...rightRequired]).size);
const reverse = model.compare('b', 'a');
assert.equal(reverse.metrics.jaccard, comparison.metrics.jaccard);
assert.equal(reverse.metrics.leftShare, comparison.metrics.rightShare);
assert.equal(reverse.metrics.rightShare, comparison.metrics.leftShare);

// Language uses catalog descriptions, never titles or sparse boilerplate alone.
const lexical = model.compare('a', 'language');
assert(lexical.language.qualified);
assert(lexical.language.sharedTerms.some(term => ['restoration', 'estuary', 'sediment', 'coastal'].includes(term)));
assert(lexical.language.sharedTermCount >= model.method.minimumSharedTextTerms);
assert(Math.abs(lexical.language.cosine - model.compare('language', 'a').language.cosine) < 1e-12);
assert.equal(model.compare('a', 'titles').language.qualified, false);
assert.equal(model.profile('titles').textSource, 'titles-only');
assert.equal(model.compare('a', 'thin').language.qualified, false);
assert.equal(model.compare('a', 'boilerplate').language.qualified, false, 'Shared administrative catalog language is not substantive disciplinary evidence');
assert.equal(model.compare('a', 'unrelated').language.qualified, false);
for (const excerpt of lexical.language.excerpts.left) {
  assert.equal(excerpt.recordId, 'a');
  assert.equal(excerpt.field, 'Program Description');
  assert(narrative.includes(excerpt.text.replace(/^…|…$/g, '')));
}
assert.equal(model.compare('titles', 'thin').metrics.jaccard, null, 'No captured codes is missing coverage, not measured similarity');

// At least eight means eight DISTINCT supported external units, not eight
// duplicated degrees or padding with title-only / zero-evidence programs.
const related = model.related('a'), all = model.related('a', { all: true });
assert.equal(related.items.length, 8);
assert.equal(new Set(related.items.map(item => item.unit.key)).size, 8);
assert(all.total > 8 && all.items.length === all.total);
assert.equal(related.total, all.total);
assert(related.items.every(item => item.unit.key !== profile.unitKey));
assert.equal(related.items[0].selectedBy, 'courses');
assert.equal(related.items[1].selectedBy, 'language');
assert.equal(related.items[1].program.id, 'language');
assert.equal(all.items.filter(item => item.unit.name === 'Water Department').length, 1);
const water = all.items.find(item => item.unit.name === 'Water Department');
assert(water.otherPrograms.some(item => item.program.id === 'b2'));
assert(all.items.every(item => item.programMatches.length > 0));
assert(!all.items.some(item => ['Title Department', 'Short Department', 'Music Department', 'Branch Department', 'Graduate Department'].includes(item.unit.name)));
assert(model.related('a', { campus: 'all', all: true }).items.some(item => item.unit.name === 'Branch Department'));
assert(model.related('a', { level: 'all', all: true }).items.some(item => item.unit.name === 'Graduate Department'));
const languageOnly = model.related('a', { mode: 'language', all: true });
assert.equal(languageOnly.total, 1);
assert.equal(languageOnly.items[0].program.id, 'language');
assert(model.related('a', { mode: 'courses', all: true }).items.every(item => item.match.metrics.sharedCount > 0));
assert(!model.related('a', { mode: 'courses', all: true }).items.some(item => item.program.id === 'language'));

// Units retain intact recorded affiliations, all credential levels, and which
// member programs support the aggregate. They do not imply unit-wide mandates.
const unit = model.unitProfile(profile.unitKey), unitCourses = byCode(unit);
assert.equal(unit.id, 'unit:' + profile.unitKey);
assert(unit.levels.includes(UG) && unit.levels.includes(GR));
assert.equal(unitCourses.get('WATER 103').role, 'choice', 'Known optional evidence in one member survives another member’s unknown role');
assert.equal(unitCourses.get('WATER 201').role, 'required');
assert.equal(unitCourses.get('WATER 201').requiredInScope, false);
assert.equal(unitCourses.get('WATER 201').concentrationDependent, true);
assert(unitCourses.get('WATER 103').programRoles.some(p => p.programId === 'a2' && p.role === 'unresolved'));
assert(unit.roleBasis.includes('at least one'));
const unitRelated = model.related(profile.unitKey, { kind: 'unit', all: true });
assert.equal(unitRelated.options.level, 'all');
assert(unitRelated.items.some(item => item.unit.name === 'Graduate Department'));
assert(unitRelated.items.every(item => item.match.left.kind === 'unit' && item.match.right.kind === 'unit'));
assert(unitRelated.items.every(item => item.program && item.programMatches.some(pair => pair.right.id === item.program.id)));
assert.equal(model.units.filter(u => u.department === 'Joint A; Joint B').length, 1);
assert.equal(model.unitFor('joint').unit, 'College A; College B');
assert.equal(model.unitFor('fallback').departmentRecorded, false);
assert.equal(model.unitFor('fallback').name, 'College Without Department');

// Sparse institutions show fewer than eight; source/order changes never
// introduce an author-curated favored department or mutate the source.
const smallDir = dir.filter(p => ['a', 'b', 'titles', 'thin', 'unrelated'].includes(p.id));
const small = A.create(smallDir, evidence, H.build(smallDir));
assert.equal(small.related('a', { mode: 'courses' }).items.length, 1);
assert(small.related('a', { mode: 'courses' }).message.includes('no weaker or zero-evidence'));
const reordered = A.create(dir.slice().reverse(), evidence, H.build(dir.slice().reverse()));
assert.deepEqual(reordered.related('a', { all: true }).items.map(item => [item.unit.key, item.program.id, item.selectedBy]), all.items.map(item => [item.unit.key, item.program.id, item.selectedBy]));
assert.equal(JSON.stringify([dir, evidence]), before);
console.log('Connection analysis passed: exact role sets, concentration scope, GenEd/supporting distinctions, TF-IDF evidence, distinct eight-unit discovery, scope controls, unit provenance, sparse coverage and deterministic source preservation.');
