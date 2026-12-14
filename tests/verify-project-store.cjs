'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Project=require('../atlas-project-model.js');
const Store=require('../atlas-project-store.js');
const Degree=require('../degree-design-model.js');
const MapModel=require('../curriculum-map-model.js');
const Rotation=require('../rotation-model.js');
const Workbench=require('../design-model.js');
const Evidence=require('../evidence-model.js');
const Review=require('../project-review-model.js');
const Structure=require('../program-map-model.js');
const Guide=require('../proposal-guide-model.js');

function memoryStorage(initial=null){
 const values=new Map(initial===null?[]:[[Store.KEY,initial]]);
 return {writes:0,failRead:false,failWrite:false,
  getItem(key){if(this.failRead)throw Error('Storage access denied');return values.get(key)??null;},
  setItem(key,value){if(this.failWrite)throw Error('Quota exceeded');values.set(key,String(value));this.writes++;},
  removeItem(key){values.delete(key);}
 };
}
function events(){
 const listeners=new Map();return {
  addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);},
  removeEventListener(type,fn){listeners.get(type)?.delete(fn);},
  emit(type,event={}){for(const fn of [...(listeners.get(type)||[])])fn(event);}
 };
}
let serial=0;
function fixture(storage=memoryStorage(),extra={}){
 const callbacks=new Map(),eventTarget=events();let token=0;
 const options={storage,eventTarget,makeId:()=> 'test-project-'+(++serial),now:()=> '2026-12-13T21:00:00.000Z',
  setTimeout(fn){callbacks.set(++token,fn);return token;},clearTimeout(id){callbacks.delete(id);},...extra};
 const store=Store.create(options);
 return {store,storage,eventTarget,flush(){for(const [id,fn] of [...callbacks]){callbacks.delete(id);fn();}},pending:()=>callbacks.size};
}
function scenario(){
 const value=Degree.empty();value.unit='Geography and Environmental Studies';value.program='Faculty draft';
 const course=Degree.addCourse(value);Object.assign(course,{code:'GEOG 381L',title:'Current field course',credits:3,level:'Upper division',placement:'Term',term:0});
 const group=Degree.addGroup(value);Object.assign(group,{name:'Methods',members:[course.id]});return value;
}

// A complete project resumes after a fresh store instance, with every section and source retained.
const f=fixture(),s=f.store,degree=scenario(),baseline=Degree.validate(degree);
degree.courses[0].title='Proposed field course';
const published=Object.freeze({edition:'2026–2027',date:'2026-12-09'});
const provenance={edition:'2026–2027',programId:'868266ab8d980aa6',concentrationId:'child-1',
 records:[{id:'catalog-row-1',url:'https://catalog.unm.edu/catalogs/2026-2027/'}],unresolved:['Elective range needs a faculty decision.']};
s.selectProgram({id:'868266ab8d980aa6',concentrationId:'child-1',name:'Geography, B.S.',unit:degree.unit,campus:'Albuquerque'},
 {sourceSnapshot:published,sourceBasis:provenance});
s.update({degree,baseline,title:'Geography discussion'});
const mapping=MapModel.empty();mapping.degreeContext=baseline;MapModel.addCourse(mapping);
const rotation=Rotation.empty();rotation.degreeContext=baseline;Rotation.addCourse(rotation);
s.setRecord('mapping',mapping);s.setRecord('rotation',rotation);
s.setRecord('workbench',Workbench.record({unit:degree.unit},{},{}));
s.setRecord('evidence',Evidence.record({[Evidence.fields[0][0]]:'Published source reviewed'}));
s.setRecord('programMap',Structure.assign(Structure.empty(),degree.courses[0],'section-2'));
let proposal=Guide.setField(Guide.blank(),'newcourse','justification','A new course rationale kept independently.');
proposal=Guide.setField(proposal,'programchange','justification','A separate program revision rationale.');
s.update('review',{change:'Revise methods',rationale:'Clarify progression',decisions:'Discuss credits',consultations:'Meet related units',nextSteps:'Faculty meeting',
 proposal,process:{type:'programchange',level:'upper',gen:'no',term:'Fall 2027',campus:'main',programLevel:'ug'}});
s.update('selectedConnection',{programId:'868266ab8d980aa6',relatedId:'related-program'});
assert.equal(s.status().state,'pending');assert.equal(f.pending(),1);assert.equal(f.storage.writes,0);
f.flush();assert.equal(s.status().state,'saved');assert.equal(s.status().dirty,false);assert.equal(f.storage.writes,1);
const reopened=fixture(f.storage);assert.deepEqual(reopened.store.get(),s.get());
assert.equal(reopened.store.get().baseline.courses[0].title,'Current field course');
assert.equal(reopened.store.get().degree.courses[0].title,'Proposed field course');
assert.deepEqual(reopened.store.get().sourceSnapshot,published);assert.deepEqual(reopened.store.get().sourceBasis,provenance);
assert.equal(reopened.store.get().review.process.term,'Fall 2027');
assert.equal(reopened.store.get().programMap.assignments[0].sectionId,'section-2');
assert.equal(reopened.store.get().review.proposal.drafts.newcourse.fields.justification,'A new course rationale kept independently.');
assert.equal(reopened.store.get().review.proposal.drafts.programchange.fields.justification,'A separate program revision rationale.');

// Reads, incoming records, and metadata are defensive copies; editing the proposal cannot edit source evidence.
const copy=s.get();copy.degree.courses[0].title='Outside mutation';copy.sourceBasis.unresolved.push('Outside mutation');
degree.courses[0].title='Input mutation';provenance.records[0].id='Input mutation';
assert.equal(s.get().degree.courses[0].title,'Proposed field course');
assert.equal(s.get().sourceBasis.records[0].id,'catalog-row-1');assert.equal(s.get().sourceBasis.unresolved.length,1);
const initial=s.export();assert.throws(()=>s.setRecord('degree',{version:99}));assert.equal(s.export(),initial);
assert.throws(()=>s.update({unknown:'lost'}));assert.equal(s.export(),initial);
assert.throws(()=>s.update('sourceBasis',JSON.parse('{"__proto__":{"polluted":true}}')));assert.equal(s.export(),initial);
assert.equal({}.polluted,undefined);
s.update('review',{rationale:'Updated rationale',process:{gen:'unsure'}});
assert.equal(s.get().review.change,'Revise methods');assert.equal(s.get().review.process.type,'programchange');
assert.equal(s.get().review.process.gen,'unsure');
const savedBaseline=s.get().baseline,savedDraft=s.get().degree;
s.selectProgram({id:'different-parent',name:'Other catalog context',campus:'Albuquerque'});
assert.deepEqual(s.get().degree,savedDraft);assert.deepEqual(s.get().baseline,savedBaseline);
assert.equal(s.get().sourceSnapshot,null);assert.deepEqual(s.get().sourceBasis,{});
assert.deepEqual(s.get().selectedConnection,{programId:'different-parent',relatedId:''});

// Native import/export is lossless; malformed and future-version files leave the open project untouched.
const imported=fixture();imported.store.import(initial);assert.equal(imported.store.export(),initial);
const beforeImport=imported.store.export(),future=JSON.parse(initial);future.version=99;
assert.throws(()=>imported.store.import(future));assert.equal(imported.store.export(),beforeImport);
assert.throws(()=>imported.store.import('{invalid'));assert.equal(imported.store.export(),beforeImport);
const incomplete=JSON.parse(initial);delete incomplete.review.consultations;
assert.throws(()=>imported.store.import(incomplete));assert.equal(imported.store.export(),beforeImport);
assert.throws(()=>imported.store.import({kind:'unrecognized',version:1}));assert.equal(imported.store.export(),beforeImport);
const badStructure=JSON.parse(beforeImport);badStructure.programMap.assignments[0].sectionId='section-999';
assert.throws(()=>imported.store.import(badStructure));assert.equal(imported.store.export(),beforeImport);
const badProposal=JSON.parse(beforeImport);badProposal.review.proposal.drafts.newcourse.fields.unrecognized='Do not replace the current project.';
assert.throws(()=>imported.store.import(badProposal));assert.equal(imported.store.export(),beforeImport);

// Exact version 1 project migration adds only empty new records. Existing source,
// authored degree/learning work and legacy review notes retain their meaning.
const legacyProject=JSON.parse(initial);legacyProject.version=1;delete legacyProject.programMap;delete legacyProject.review.proposal;
const migrated=Project.importRecord(legacyProject);
assert.equal(migrated.version,2);assert.equal(migrated.programMap,null);assert.deepEqual(migrated.review.proposal,{version:1,drafts:{}});
const existingFields=JSON.parse(JSON.stringify(migrated));existingFields.version=1;delete existingFields.programMap;delete existingFields.review.proposal;
assert.deepEqual(existingFields,legacyProject,'Migration must preserve every existing field exactly.');
const legacyEnvelope=JSON.parse(f.storage.getItem(Store.KEY));legacyEnvelope.project=legacyProject;
const legacyStorage=memoryStorage(JSON.stringify(legacyEnvelope)),resumedLegacy=fixture(legacyStorage);
assert.deepEqual(resumedLegacy.store.get(),migrated);assert.equal(resumedLegacy.store.status().state,'saved');
assert.equal(JSON.parse(legacyStorage.getItem(Store.KEY)).project.version,1,'Reading an older project does not silently overwrite its saved copy.');
resumedLegacy.store.update('review',{rationale:'Edited after migration'});resumedLegacy.flush();
assert.equal(JSON.parse(legacyStorage.getItem(Store.KEY)).project.version,2);
assert.deepEqual(resumedLegacy.store.get().baseline,legacyProject.baseline);
const invalidLegacy=JSON.parse(JSON.stringify(legacyProject));invalidLegacy.review.proposal={version:1,drafts:{}};
assert.throws(()=>Project.validate(invalidLegacy),'Version 1 remains strict about unexpected fields.');

// Existing editable JSON formats retain their original content without inheriting a misleading catalog identity.
const pair=Degree.comparisonRecord(baseline,scenario());
const oldDegree=scenario();oldDegree.version=1;delete oldDegree.termLabels;
const oldMap=MapModel.empty();oldMap.version=1;
const oldRotation=Rotation.empty();oldRotation.version=2;
const legacyFiles=[
 ['degree',oldDegree],['mapping',oldMap],['rotation',oldRotation],
 ['workbench',Workbench.record({scope:'Keep existing notes'},{},{})],
 ['evidence',Evidence.record({[Evidence.fields[0][0]]:'Keep source interpretation'})]
];
for(const [key,value] of legacyFiles){
 imported.store.import(JSON.stringify(value));const p=imported.store.get();
 assert.equal(p.programId,'');assert.equal(p.concentrationId,'');assert.equal(p.programName,'');assert.equal(p.sourceSnapshot,null);
 assert.deepEqual(p[key],Project.record(key,value));assert.equal(p.catalogEdition,'2026–2027');
}
imported.store.import(pair);assert.deepEqual(imported.store.get().degree,pair.proposal);assert.deepEqual(imported.store.get().baseline,pair.baseline);
const bundle=Review.blank();bundle.title='Existing planning summary';bundle.summary={change:'Change',rationale:'Rationale',decisions:'Decisions'};bundle.notes='Next steps';
bundle.artifacts.degree=pair;bundle.artifacts.workbench='Readable earlier workbench note';bundle.artifacts.evidence=Evidence.record({});
bundle.artifacts.mapping=MapModel.empty();bundle.artifacts.rotation=Rotation.empty();
imported.store.import(bundle);assert.equal(imported.store.get().review.nextSteps,'Next steps');
assert.equal(imported.store.get().review.rationale,'Rationale');assert.equal(imported.store.get().workbench,'Readable earlier workbench note');
assert.deepEqual(imported.store.get().baseline,pair.baseline);assert.deepEqual(imported.store.get().mapping,bundle.artifacts.mapping);
const v1={...bundle,version:1};delete v1.summary;imported.store.import(v1);assert.equal(imported.store.get().title,bundle.title);assert.equal(imported.store.get().review.change,'');
imported.store.import('Earlier readable evidence',{type:'evidence',format:'text'});assert.equal(imported.store.get().evidence,'Earlier readable evidence');
const previousId=imported.store.get().id;imported.store.new({title:'Fresh project'});assert.notEqual(imported.store.get().id,previousId);
assert.equal(imported.store.get().degree,null);assert.equal(imported.store.get().review.rationale,'');

// Autosave failures do not claim success, discard edits, or replace the last successfully saved version.
const quota=fixture();quota.store.update({title:'Saved title'});quota.flush();const lastGood=quota.storage.getItem(Store.KEY);
quota.storage.failWrite=true;quota.store.update({title:'Unsaved title'});quota.flush();
assert.equal(quota.store.status().state,'unavailable');assert.equal(quota.store.status().dirty,true);
assert.equal(quota.storage.getItem(Store.KEY),lastGood);assert.equal(quota.store.get().title,'Unsaved title');
assert.equal(JSON.parse(quota.store.export()).title,'Unsaved title');
quota.storage.failWrite=false;assert.equal(quota.store.save().state,'saved');assert.equal(fixture(quota.storage).store.get().title,'Unsaved title');
const deniedStorage=memoryStorage();deniedStorage.failRead=true;const denied=fixture(deniedStorage);
assert.equal(denied.store.status().state,'unavailable');denied.store.update({title:'Still editable'});denied.flush();
assert.equal(denied.store.status().state,'unavailable');assert.equal(denied.store.get().title,'Still editable');assert.equal(deniedStorage.writes,0);
deniedStorage.failRead=false;assert.equal(denied.store.save().state,'saved');

// Corrupt stored data is preserved for recovery until the user explicitly chooses to save over it.
const corrupt=fixture(memoryStorage('{broken saved data'));
assert.equal(corrupt.store.status().state,'invalid');corrupt.store.update({title:'Recoverable open draft'});corrupt.flush();
assert.equal(corrupt.storage.getItem(Store.KEY),'{broken saved data');assert.equal(corrupt.storage.writes,0);
corrupt.store.save();assert.notEqual(corrupt.store.status().state,'saved');assert.equal(corrupt.storage.writes,0);
corrupt.store.reload();assert.equal(corrupt.store.get().title,'Recoverable open draft');assert.equal(corrupt.store.status().state,'invalid');
assert.equal(corrupt.store.save({force:true}).state,'saved');assert.equal(fixture(corrupt.storage).store.get().title,'Recoverable open draft');

// A stale tab cannot silently replace another tab's saved project, even before its storage event arrives.
const shared=memoryStorage(),a=fixture(shared),b=fixture(shared);
a.store.update({title:'Tab A draft'});b.store.update({title:'Tab B draft'});
assert.equal(a.store.save().state,'saved');const savedA=shared.getItem(Store.KEY),writesA=shared.writes;
assert.equal(b.store.save().state,'conflict');assert.equal(shared.writes,writesA);assert.equal(shared.getItem(Store.KEY),savedA);
assert.equal(b.store.get().title,'Tab B draft');assert.equal(b.store.status().dirty,true);
assert.equal(b.store.save({force:true}).state,'saved');assert.equal(b.store.status().revision,2);
a.eventTarget.emit('storage',{key:Store.KEY,storageArea:shared});assert.equal(a.store.get().title,'Tab B draft');assert.equal(a.store.status().state,'saved');
a.store.update('review',{change:'Unsaved tab A notes'});b.store.update('review',{decisions:'Saved tab B notes'});b.store.save();
a.eventTarget.emit('storage',{key:Store.KEY,storageArea:shared});assert.equal(a.store.status().state,'conflict');assert.equal(a.store.get().review.change,'Unsaved tab A notes');
const beforeReloadWrites=shared.writes;a.store.reload();assert.equal(a.store.get().review.decisions,'Saved tab B notes');assert.equal(a.store.get().review.change,'');assert.equal(shared.writes,beforeReloadWrites);
shared.removeItem(Store.KEY);a.eventTarget.emit('storage',{key:Store.KEY,storageArea:shared});
assert.equal(a.store.status().state,'conflict');assert.equal(a.store.get().review.decisions,'Saved tab B notes');
assert.equal(a.store.save({force:true}).state,'saved');

// Competing writes with the same revision are surfaced even when both tabs initially reported a save.
const race=fixture();race.store.update({title:'My concurrent version'});race.store.save();
const competing=JSON.parse(race.storage.getItem(Store.KEY));competing.token='other-token';competing.writer='other-tab';competing.project.title='Other concurrent version';
race.storage.setItem(Store.KEY,JSON.stringify(competing));race.eventTarget.emit('storage',{key:Store.KEY,storageArea:race.storage});
assert.equal(race.store.status().state,'conflict');assert.equal(race.store.status().dirty,true);assert.equal(race.store.get().title,'My concurrent version');
const interruptedStorage=memoryStorage(),write=interruptedStorage.setItem;
interruptedStorage.setItem=function(key,value){const replacement=JSON.parse(value);replacement.token='interleaved-write';replacement.project.title='Concurrent overwrite';write.call(this,key,JSON.stringify(replacement));};
const interrupted=fixture(interruptedStorage);interrupted.store.update({title:'My interrupted save'});
assert.equal(interrupted.store.save().state,'conflict');assert.equal(interrupted.store.get().title,'My interrupted save');assert.equal(interrupted.store.status().dirty,true);

// An unreadable external replacement cannot erase the active project; explicit reload is also non-destructive on failure.
const stable=a.store.export();shared.setItem(Store.KEY,'{"version":900}');
a.eventTarget.emit('storage',{key:Store.KEY,storageArea:shared});assert.equal(a.store.status().state,'invalid');assert.equal(a.store.export(),stable);
a.store.reload();assert.equal(a.store.export(),stable);assert.equal(shared.getItem(Store.KEY),'{"version":900}');

// Subscribers see defensive snapshots, equal updates do not loop, and leaving flushes the final keystroke.
const notify=fixture();let seen=0,lastEvent='';const unsubscribe=notify.store.subscribe((p,st,event)=>{seen++;lastEvent=event.type;p.title='Subscriber mutation';st.state='wrong';});
assert.equal(seen,1);assert.equal(notify.store.get().title,'');notify.store.update({title:'Last keystroke'});assert.equal(lastEvent,'update');
const seenBefore=seen;notify.store.update({title:'Last keystroke'});assert.equal(seen,seenBefore);
notify.eventTarget.emit('pagehide');assert.equal(notify.store.status().state,'saved');assert.equal(fixture(notify.storage).store.get().title,'Last keystroke');
unsubscribe();const seenAfter=seen;notify.store.update({title:'No subscription'});assert.equal(seen,seenAfter);
notify.store.destroy();assert.equal(notify.pending(),0);assert.throws(()=>notify.store.update({title:'Closed'}));

// Exercise the browser entry points, including automatic resume and a throwing localStorage getter.
function browser(storage,denied=false){
 const window={...events(),crypto:{randomUUID:()=> 'browser-project-'+(++serial)}};
 Object.defineProperty(window,'localStorage',{get(){if(denied)throw Error('Browser storage blocked');return storage;}});
 const context=vm.createContext({window,setTimeout:()=>1,clearTimeout:()=>{}});
 for(const file of ['program-map-model.js','proposal-guide-data.js','proposal-guide-model.js','atlas-project-model.js','atlas-project-store.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context,{filename:file});
 return window;
}
const browserStorage=memoryStorage(),browserOne=browser(browserStorage);
assert.equal(typeof browserOne.AtlasProjectModel.validate,'function');browserOne.AtlasProject.update({title:'Browser project'});
assert.equal(browserOne.AtlasProject.save().state,'saved');assert.equal(browser(browserStorage).AtlasProject.get().title,'Browser project');
assert.equal(browser(memoryStorage(),true).AtlasProject.status().state,'unavailable');

console.log('Atlas shared project: validated records, reload, legacy imports, autosave failures and stale-tab protection passed.');
