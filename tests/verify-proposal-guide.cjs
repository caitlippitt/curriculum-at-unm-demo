'use strict';
const assert = require('node:assert/strict');
const D = require('../proposal-guide-data.js');
const M = require('../proposal-guide-model.js');
let checks = 0;
function test(name, run) { run(); checks++; console.log('PASS ' + name); }
const ids = t => new Set(t.fields.map(f => f.id));
const route = t => JSON.stringify(t.route);
const copy = value => JSON.parse(JSON.stringify(value));

test('Every proposal has sourced guidance, valid examples, and unique fields', () => {
  assert.equal(M.types.length, 12);
  for (const type of M.types) for (const level of ['unsure','lower','upper','grad','dual']) for (const stage of ['preliminary','full']) {
    const t = M.template(type.id, {level, programLevel: 'ug', campus: 'main', gen: 'no'}, {stage});
    assert.ok(t.fields.length >= 6, type.id); assert.equal(ids(t).size, t.fields.length, type.id);
    assert.ok(t.sections.length > 0); assert.equal(t.visibleControls[0], 'hub-type');
    assert.ok(!t.visibleControls.includes('hub-term')); assert.ok(t.route.steps.length > 0);
    assert.match(t.route.qualifier, /not a live Kuali workflow/);
    for (const f of t.fields) {
      assert.ok(f.help && f.detail && D.sources[f.source], type.id + ':' + f.id);
      assert.match(D.sources[f.source].url, /^https:\/\/[a-z.]+\.unm\.edu\//);
      if (f.examples.length) {
        assert.ok(f.examples.length >= 2 && f.examples.length <= 3, f.id);
        for (const e of f.examples) assert.ok(e.title && e.text && e.why);
      }
    }
    for (const s of t.sections) for (const o of s.options) assert.ok(o.values.some(v => v[0] === o.value));
  }
});
test('Drafts remain immutable, isolated by proposal type, and portable', () => {
  const original = M.blank();
  let record = M.setField(original, 'newcourse', 'justification', 'A specific new-course case.');
  record = M.setField(record, 'programchange', 'justification', 'A separate program case.');
  record = M.setOption(record, 'newcourse', 'course-arrangement', 'double');
  assert.deepEqual(original, M.blank());
  assert.equal(record.drafts.newcourse.fields.justification, 'A specific new-course case.');
  assert.equal(record.drafts.programchange.fields.justification, 'A separate program case.');
  assert.deepEqual(M.validate(copy(record)), record);
  const checked = M.validate(record); checked.drafts.newcourse.fields.justification = 'Edited clone';
  assert.equal(record.drafts.newcourse.fields.justification, 'A specific new-course case.');
});
test('The first justification example fits the selected proposal while keeping all examples', () => {
  for (const [type, first] of [['newcourse','A new course'],['coursechange','A limited course revision'],['programchange','A program revision'],['newug','A program revision']]) {
    const f = M.template(type).fields.find(f => f.id === 'justification');
    assert.equal(f.examples[0].title, first); assert.equal(f.examples.length, 3);
    assert.deepEqual(new Set(f.examples.map(e => e.title)), new Set(D.fields.justification.examples.map(e => e.title)));
  }
});
test('Conditional graduate text survives option changes and remains in exports', () => {
  let record = M.setOption(M.blank(), 'newcourse', 'course-arrangement', 'double');
  record = M.setField(record, 'newcourse', 'graduate-expectations', 'An original graduate research component.');
  assert.ok(ids(M.template('newcourse', {level: 'upper'}, record.drafts.newcourse.options)).has('graduate-expectations'));
  record = M.setOption(record, 'newcourse', 'course-arrangement', 'single');
  assert.ok(!ids(M.template('newcourse', {level: 'upper'}, record.drafts.newcourse.options)).has('graduate-expectations'));
  assert.equal(record.drafts.newcourse.fields['graduate-expectations'], 'An original graduate research component.');
  const text = M.preview(record, 'newcourse', {level: 'upper'});
  assert.match(text, /Saved responses outside the current selection/); assert.match(text, /An original graduate research component/);
  record = M.setOption(record, 'newcourse', 'course-arrangement', 'starred');
  assert.ok(ids(M.template('newcourse', {level: 'upper'}, record.drafts.newcourse.options)).has('graduate-expectations'));
});
test('Course prompts follow credit, grading, AOA, subject, and active level', () => {
  let t = M.template('newcourse', {level: 'upper', gen: 'yes'});
  for (const f of ['repeatability','grade-justification','also-offered','new-subject','ccn','gened']) assert.ok(!ids(t).has(f), f);
  assert.ok(!t.visibleControls.includes('hub-gen'));
  t = M.template('newcourse', {level: 'lower', gen: 'yes'}, {'credit-format':'both',grading:'crnc',aoa:'yes','new-subject':'yes'});
  for (const f of ['repeatability','grade-justification','also-offered','new-subject','ccn','gened']) assert.ok(ids(t).has(f), f);
  assert.ok(t.visibleControls.includes('hub-gen'));
  assert.ok(!ids(M.template('coursechange', {level:'lower'}, {'new-subject':'yes'})).has('new-subject'));
});
test('Hidden context cannot create unrelated graduate approval steps', () => {
  for (const type of ['newcourse','coursechange']) {
    assert.equal(route(M.template(type, {level:'upper',programLevel:'grad'})), route(M.template(type, {level:'upper',programLevel:'ug'})));
    assert.match(route(M.template(type, {level:'grad',programLevel:'ug'})), /Graduate/);
  }
  assert.equal(route(M.template('programchange', {programLevel:'ug',level:'grad'})), route(M.template('programchange', {programLevel:'ug',level:'upper'})));
  assert.equal(route(M.template('newug', {programLevel:'ug',level:'upper'})), route(M.template('newug', {programLevel:'grad',level:'grad'})));
  assert.equal(M.template('newcourse', {level:'grad'}).fields.find(f => f.id === 'graduate-expectations').label, 'Graduate learning and assessment');
  assert.match(M.template('newcourse', {level:'upper'}, {'course-arrangement':'double'}).fields.find(f => f.id === 'graduate-expectations').label, /starred or double-numbered/);
});
test('New program defaults include published fields; executive planning is explicitly separate', () => {
  for (const type of ['newug','newgrad','cert']) {
    const full = M.template(type);
    assert.equal(full.options.stage, 'full');
    for (const f of ['program-requirements','program-composition','cip','program-outcomes']) assert.ok(ids(full).has(f), type + ':' + f);
    const planning = M.template(type, {}, {stage:'preliminary'});
    assert.match(planning.intro, /not the initial Kuali form/);
    for (const f of ['executive-summary','need','enrollment','assessment']) assert.ok(ids(planning).has(f), f);
    assert.ok(!ids(planning).has('program-requirements'));
  }
  let record = M.setField(M.blank(), 'newug', 'program-requirements', 'Common core plus nine elective credits.');
  record = M.setOption(record, 'newug', 'stage', 'preliminary');
  assert.match(M.preview(record, 'newug'), /Common core plus nine elective credits/);
  for (const type of ['newminor','shared','programchange']) {
    const t = M.template(type); assert.ok(!ids(t).has('executive-summary'));
    assert.ok(!t.sections.flatMap(s => s.options).some(o => o.id === 'stage'));
  }
  const resource = M.template('newug').fields.find(f => f.id === 'resources');
  assert.equal(resource.label, 'Required Resources and Faculty Workload'); assert.match(resource.help, /program/);
  assert.match(resource.examples[0].text, /advising/);
});
test('Concentrations follow their own published fields, with preserved program drafts', () => {
  const expected = ['sponsor','affiliation','effective','justification','linked','parent-program','program-title','program-requirements'];
  for (const [type, options] of [['newminor',{'program-kind':'concentration'}],['programchange',{'program-change-kind':'concentration'}]]) {
    const t = M.template(type, {}, options); assert.equal(t.concentration, true);
    assert.deepEqual(t.fields.map(f => f.id), expected); assert.equal(t.source, 'concentrations');
    assert.equal(t.fields.find(f => f.id === 'parent-program').label, 'Degree Name');
    assert.equal(t.fields.find(f => f.id === 'program-requirements').label, 'Concentration Requirements');
    assert.ok(!t.sections.flatMap(s => s.options).some(o => o.id === 'licensure'));
  }
  let record = M.setField(M.blank(), 'programchange', 'program-description', 'A program description remains saved.');
  record = M.setOption(record, 'programchange', 'program-change-kind', 'concentration');
  assert.match(M.preview(record, 'programchange'), /A program description remains saved/);
  const minor = M.template('newminor'); assert.ok(!ids(minor).has('parent-program'));
  assert.match(minor.fields.find(f => f.id === 'program-outcomes').planningNote, /Optional Atlas/);
});
test('Other conditional guidance is specific to its curricular action', () => {
  assert.ok(!ids(M.template('programchange')).has('licensure'));
  assert.ok(ids(M.template('programchange', {}, {licensure:'review'})).has('licensure'));
  for (const f of ['shared-degrees','shared-credit-rules']) { assert.ok(ids(M.template('shared')).has(f)); assert.ok(!ids(M.template('programchange')).has(f)); }
  for (const type of ['retirecourse','retireprogram']) for (const f of ['retirement','student-transition']) assert.ok(ids(M.template(type)).has(f));
  assert.deepEqual(M.template('catalog').visibleControls, ['hub-type']);
});
test('Preview contains authored content but excludes sample prose and approval claims', () => {
  const authored = '<script>pretend()</script>\nDocumented faculty draft & evidence.';
  const text = M.preview(M.setField(M.blank(), 'newcourse', 'justification', authored), 'newcourse', {}, {title:'Test project'});
  assert.ok(text.includes(authored)); assert.ok(!text.includes(D.fields.justification.examples[0].text));
  assert.match(text, /not been submitted to Kuali/); assert.match(text, /not record an institutional approval/);
  assert.match(text, /Current Kuali/); assert.match(text, /Test project/);
});
test('Unsupported schema and input are rejected without mutating valid records', () => {
  assert.throws(() => M.validate({version:2,drafts:{}}));
  assert.throws(() => M.validate({version:1,drafts:{},extra:true}));
  assert.throws(() => M.validate({version:1,drafts:{unknown:{fields:{},options:{}}}}));
  assert.throws(() => M.validate(JSON.parse('{"version":1,"drafts":{"__proto__":{"fields":{},"options":{}}}}')));
  assert.throws(() => M.setField(M.blank(), 'catalog', 'course-description', 'Wrong form'));
  assert.throws(() => M.setOption(M.blank(), 'catalog', 'grading', 'letter'));
  assert.throws(() => M.setOption(M.blank(), 'newcourse', 'grading', 'arbitrary'));
  assert.throws(() => M.setField(M.blank(), 'newcourse', 'justification', null));
  assert.throws(() => M.setField(M.blank(), 'newcourse', 'justification', 'a'.repeat(M.MAX_FIELD + 1)));
  assert.throws(() => M.template('unknown'));
});
test('Returned templates do not expose mutable source guidance', () => {
  const original = JSON.stringify(D), t = M.template('newcourse');
  t.fields[0].label = 'Edited'; t.sections[0].fields[3].examples[0].text = 'Edited sample';
  assert.equal(JSON.stringify(D), original); assert.notEqual(M.template('newcourse').fields[0].label, 'Edited');
});
console.log('Proposal guide: ' + checks + ' behavioral checks passed.');
