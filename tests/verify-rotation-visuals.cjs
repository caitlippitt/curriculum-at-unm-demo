'use strict';
const assert=require('node:assert/strict');
const M=require('../rotation-model.js'),V=require('../atlas-rotation-visuals.js');
assert.equal(V.summarize(null).hasRecord,false);
const s=M.empty();M.resize(s,3);M.setTermLabels(s,['Fall 2027','Spring 2028','Summer 2028']);s.loadUnit='Contact hours';
const p=M.addPool(s);p.label='Faculty instruction';p.available=[null,0,4];
const a=M.addCourse(s);a.code='EX 101';a.credits=3;a.term=0;a.primaryUnits=2;a.supportUnits=0;
a.offerings[0].primary=p.id;a.offerings[1].sections=0;a.offerings[2]={sections:3,seats:60,demand:45,primary:p.id,support:''};
const b=M.addCourse(s);b.code='EX 102';b.role='Other offering';b.primaryUnits=null;b.offerings[2]={sections:1,seats:null,demand:null,primary:p.id,support:''};
const before=JSON.stringify(s),v=V.summarize(s);
assert.equal(JSON.stringify(s),before,'Derivation must not change authored state');
assert.deepEqual(v.terms.map(t=>t.label),s.termLabels);
assert.equal(v.loadUnit,'Contact hours');
assert.deepEqual(v.rows[0].cells.map(c=>[c.state,c.sections,c.studentPlacement]),[['unknown',null,true],['none',0,false],['planned',3,false]]);
assert.equal(v.rows[1].role,'Other offering');assert(v.rows[1].cells.every(c=>!c.studentPlacement));
assert.equal(v.pools[0].terms[0].budgetState,'unknown');assert.equal(v.pools[0].terms[0].unknownOfferings,1);
assert.equal(v.pools[0].terms[1].budgetState,'within');assert.equal(v.pools[0].terms[1].available,0,'Explicit zero budget must remain distinct from unknown');
assert.equal(v.pools[0].terms[2].budgetState,'over');assert.equal(v.pools[0].terms[2].knownLoad,6);assert.equal(v.pools[0].terms[2].unknownLoad,1);
assert.equal(v.pools[0].scale,6);assert.equal(v.unknownOfferings,3);
const model=M.evaluate(s);assert.deepEqual(v.path,model.path);assert.deepEqual(v.issues,model.issues);
for(const [i,t] of model.pools[0].terms.entries()){assert.equal(v.pools[0].terms[i].knownLoad,t.knownLoad);assert.equal(v.pools[0].terms[i].unknownLoad,t.unknownLoad);}
// Duplicate identities remain visible and use Rotation's own accounting.
b.code=a.code;const duplicate=V.summarize(s);assert(duplicate.issues.some(i=>i.level==='Conflict'&&i.category==='Course identity'));assert.equal(duplicate.rows.length,2);assert.equal(duplicate.pools[0].terms[2].knownLoad,6);
// Outlines describe entered placements, not inferred valid repeat enrollments.
a.extraEnrollments=[{term:2,credits:3}];const repeat=V.summarize(s);assert.equal(repeat.rows[0].cells[2].studentPlacement,true);assert(repeat.issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));assert.equal(repeat.path[2].courses,0,'Model excludes unresolved additional enrollment from student totals');
const invalid=structuredClone(s);invalid.courses[0].offerings[0].sections=-1;assert.throws(()=>V.summarize(invalid));
console.log('Rotation visuals: offering states, authored placements, resource budgets, unknowns, native accounting and immutable derivation verified.');
