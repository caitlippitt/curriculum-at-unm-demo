'use strict';
const assert=require('node:assert/strict');
const M=require('../curriculum-map-model.js');
const D=require('../degree-design-model.js');
const V=require('../atlas-learning-visuals.js');

let view=V.derive({mapping:null});
assert.equal(view.hasMapping,false);assert.equal(view.outcomes.length,0);assert.equal(view.visibleCourses,0);assert.equal(view.totalMappings,0);
assert.deepEqual(V.derive({mapping:M.empty()}).lanes.map(l=>l.courses.length),[0,0,0]);

const map=M.empty();
const required=M.addCourse(map),choice=M.addCourse(map),undecided=M.addCourse(map),unmapped=M.addCourse(map);
Object.assign(required,{code:'EX 101',title:'Foundations',role:'Required'});
Object.assign(choice,{code:'EX 201',title:'Applications',role:'Choice or elective'});
Object.assign(undecided,{code:'EX 301',title:'Advanced practice',role:'Undecided',pathway:'Outside the current degree selection. Earlier evidence retained.'});
Object.assign(unmapped,{code:'EX 410',title:'Capstone',role:'Required'});
const first=M.addOutcome(map),second=M.addOutcome(map),third=M.addOutcome(map);
Object.assign(first,{label:'Interpret evidence',statement:'Fictional authored learning outcome used only in this test.'});
second.label='Communicate findings';third.label='Unmapped outcome';
M.setCell(map,required.id,first.id,'I');M.setCell(map,choice.id,first.id,'R');M.setCell(map,undecided.id,first.id,'D','Example portfolio');
M.setCell(map,required.id,second.id,'D','');M.setCell(map,choice.id,second.id,'D','   ');M.setCell(map,unmapped.id,second.id,'D','Example assessed work');
const degree=D.empty();const candidate=D.addCourse(degree);candidate.code='EX 999';candidate.placement='Not selected';
const selected=D.addCourse(degree);selected.code='EX 101';
const project={mapping:map,degree,baseline:D.validate(degree),sourceSnapshot:{records:[{id:'retained-source'}]}};
const before=JSON.stringify(project);
view=V.derive(project,{outcomeId:first.id,mode:'all'});
assert.deepEqual(view.roles,{required:2,choice:1,undecided:1});
assert.equal(view.totalCourses,4);assert.equal(view.visibleCourses,4);assert.equal(view.selected.mapped,3);assert.equal(view.selected.unmapped,1);
assert.deepEqual(view.lanes.map(l=>l.courses.map(c=>c.id)),[[required.id],[choice.id],[undecided.id]]);
assert.equal(view.lanes[2].courses[0].artifactRecorded,true);assert.equal(view.lanes[2].courses[0].artifact,'Example portfolio');
assert.equal(view.unmapped[0].id,unmapped.id);
assert.equal(view.totalMappings,6);assert.equal(view.totalArtifacts,2);
assert.equal(view.selectedDegreeCourses,1);assert.equal(view.unselectedDegreeCandidates,1);
assert.equal(JSON.stringify(project),before,'Visual derivation must not alter mapping, degree, baseline or source.');

const onlyRequired=V.derive(project,{outcomeId:first.id,mode:'required'});
assert.equal(onlyRequired.visibleCourses,2);assert.equal(onlyRequired.selected.mapped,1);assert.equal(onlyRequired.selected.unmapped,1);
assert.deepEqual(onlyRequired.lanes.map(l=>l.courses.length),[1,0,0]);assert.equal(onlyRequired.selected.artifacts,0,'An undecided course artifact cannot establish required-course coverage.');
assert.equal(onlyRequired.totalMappings,3);assert.equal(onlyRequired.totalArtifacts,1);

const demonstrations=V.derive(project,{outcomeId:second.id});
assert.equal(demonstrations.lanes[2].courses.length,3);assert.deepEqual(demonstrations.lanes[2].courses.map(c=>c.artifactRecorded),[false,false,true]);
assert.equal(demonstrations.selected.artifacts,1,'Whitespace is not assessment evidence.');
const noMapping=V.derive(project,{outcomeId:third.id});
assert.equal(noMapping.selected.mapped,0);assert.equal(noMapping.unmapped.length,4);assert(noMapping.lanes.every(l=>!l.courses.length),'No invented I/R/D links for unmapped outcomes.');
const missingSelection=V.derive(project,{outcomeId:'removed-outcome'});assert.equal(missingSelection.selected.id,first.id,'Removed outcome selection falls back to an actual recorded outcome.');
const noCourses=V.derive({mapping:{...map,courses:[],cells:{}}});assert.equal(noCourses.outcomes.length,3);assert.equal(noCourses.visibleCourses,0);assert.equal(noCourses.totalMappings,0);
const noRequired=M.validate(map);noRequired.courses.forEach(c=>c.role='Choice or elective');assert.equal(V.derive({mapping:noRequired},{mode:'required'}).visibleCourses,0);

// A derived card must not expose an editable reference into the supplied map.
view.courses[0].code='CHANGED 999';view.lanes[2].courses[0].artifact='Changed output';
assert.equal(JSON.stringify(project),before);
console.log('Learning visual semantics passed: actual I/R/D mappings, role separation, artifacts, unknown and unmapped states, candidate context and immutable project data.');
