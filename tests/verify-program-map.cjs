'use strict';
const assert=require('node:assert/strict');
const M=require('../program-map-model.js');
const D=require('../degree-design-model.js');
const clone=value=>JSON.parse(JSON.stringify(value));
const add=(degree,code,placement='Not selected',extra={})=>Object.assign(D.addCourse(degree),{code,title:code+' title',credits:3,placement,...extra});
function fixture(){
 const degree=D.empty();Object.assign(degree,{program:'Fixture program',unit:'Fixture department',edition:'2026–2027',totalMin:120});
 const required=add(degree,'TEST 101'),choice=add(degree,'TEST 201'),elective=add(degree,'TEST 301'),conditional=add(degree,'TEST 401'),unknown=add(degree,'TEST 501');
 return {project:{id:'fixture-project',programId:'parent',concentrationId:'',programName:'Fixture program',catalogEdition:'2026–2027',sourceSnapshot:{edition:'2026–2027'},sourceBasis:{programId:'parent',concentrationId:'',edition:'2026–2027',records:[{id:'parent'}],unresolved:[{message:'Confirm the concentration choice rule.'}]},degree,baseline:D.validate(degree),programMap:null},required,choice,elective,conditional,unknown};
}
const directory=[{id:'parent',level:'Undergraduate degrees',award:'Bachelor of Science'},{id:'graduate',level:'Graduate & professional degrees',award:'Master of Science'},{id:'minor',level:'Minors',award:'Undergraduate'},{id:'certificate',level:'Certificates',award:'Certificate (undergraduate)'},{id:'gradcertificate',level:'Certificates',award:'Certificate (graduate)'}];
const roles=[['TEST 101','required'],['TEST 201','choice'],['TEST 301','elective'],['TEST 401','required'],['TEST 501','unresolved']];
const catalogCourses=roles.map(([code,role])=>({code,role,requiredInScope:role==='required'&&code!=='TEST 401',concentrationDependent:code==='TEST 401',occurrences:[{recordId:code==='TEST 401'?'concentration':'parent',contexts:[{field:'Requirements',path:['Captured requirement text']}]}]}));
const analysis={method:{edition:'2026–2027'},profile(id,options){assert.equal(options.includeGeneralEducation,true,'The structural map includes captured general education context.');return id==='parent'?{id,sourcePresent:true,name:'Fixture program',catalog:'https://catalog.unm.edu/#/programs/parent',roleBasis:'Required in parent scope; conditional references remain conditional',courses:catalogCourses,issues:['Confirm source details.']}:null;}};
const options={directory,analysis};

// The headings are a planning template, never automatic course-stage claims.
const {project,required,choice,elective,conditional,unknown}=fixture(),before=JSON.stringify(project);
let data=M.view(project,options);
assert.equal(JSON.stringify(project),before,'Deriving the map must not mutate source or working records.');
assert.equal(data.sections.length,6);assert(data.sections.every(section=>!section.entries.length));
assert.equal(data.unassigned.length,5);assert.equal(data.summary.unselectedCount,5);
assert.deepEqual(data.entries.map(entry=>entry.id),project.degree.courses.map(course=>course.id),'Every inventory row remains present although none is selected for a pathway.');
assert.equal(data.summary.degreeMinimum,120);assert(!('credits' in data.summary),'Available elective credits must never become a degree minimum.');
assert.equal(data.entries.find(entry=>entry.id===required.id).role.key,'required');
assert.equal(data.entries.find(entry=>entry.id===choice.id).role.key,'choice');
assert.equal(data.entries.find(entry=>entry.id===elective.id).role.key,'elective');
assert.equal(data.entries.find(entry=>entry.id===conditional.id).role.key,'concentration','A concentration-only requirement is not promoted to a universal requirement.');
assert.equal(data.entries.find(entry=>entry.id===unknown.id).role.key,'unresolved');
assert(data.catalogIssues.includes('Confirm the concentration choice rule.'));
assert.equal(M.templateFor({programId:'graduate'},{directory}),'graduate');
assert.equal(M.templateFor({programId:'minor'},{directory}),'credential');
assert.equal(M.templateFor({programId:'certificate'},{directory}),'credential');
assert.equal(M.templateFor({programId:'gradcertificate'},{directory}),'graduate');
assert(M.view({...project,programId:'graduate',programMap:null},{directory}).sections.some(section=>section.title.includes('Thesis')));

// Moving to a section called Electives never turns required into optional.
const initial=M.empty(),moved=M.assign(initial,required,'section-5');
assert.equal(initial.assignments.length,0,'Map mutations return validated copies.');
project.programMap=moved;data=M.view(project,options);
assert.equal(data.sections[4].entries[0].role.key,'required');
assert.equal(data.entries.length,5);assert.equal(data.summary.selectedCount,0);
const renamed=M.renameSection(moved,'section-5','Interdisciplinary options','Faculty-defined purpose.');
assert.equal(renamed.sections[4].title,'Interdisciplinary options');
assert.equal(moved.sections[4].title,'Electives');
const extended=M.addSection(renamed,'Community partnership','Experiences and course options.');
assert.equal(extended.sections.length,7);
const removed=M.removeSection(extended,'section-5');project.programMap=removed;data=M.view(project,options);
assert.equal(data.unassigned.length,5,'Removing a section safely returns its courses to the tray.');
assert.equal(JSON.stringify({...project,programMap:null}),before,'Map work leaves the inventory, source, baseline, rules and term selection unchanged.');

// Stable identity survives code/title edits; row-ID recycling cannot inherit it.
project.programMap=M.assign(M.empty(),required,'section-1');
required.code='TEST 201';required.title='An authored title';
data=M.view(project,options);
assert.equal(data.entries.find(entry=>entry.id===required.id).sectionId,'section-1');
assert.equal(data.entries.find(entry=>entry.id===required.id).role.key,'unresolved','A renamed source row does not inherit catalog role authority for its new code.');
assert.equal(data.entries.find(entry=>entry.id===required.id).duplicate,true,'Duplicate code rows stay visible with a review marker.');
const oldId=required.id,oldCreation=required.creationId;D.remove(project.degree,oldId);const replacement=add(project.degree,'TEST 101');
assert.equal(replacement.id,oldId);assert.notEqual(replacement.creationId,oldCreation);
assert.equal(M.view(project,options).entries.find(entry=>entry.id===replacement.id).sectionId,'','A reused c-number cannot receive a deleted row’s map assignment.');
const legacy={id:'c1',kind:'Course',code:'LEG 101'},legacyKey=M.courseKey(legacy);
assert(legacyKey.startsWith('legacy:c1:Course:LEG 101'));assert.notEqual(M.courseKey({...legacy,code:'LEG 201'}),legacyKey);

// Draft requirement rules take precedence, without overwriting catalog context.
const rulesFixture=fixture(),p=rulesFixture.project,all=D.addGroup(p.degree),choices=D.addGroup(p.degree);
Object.assign(all,{name:'Required core',mode:'All listed',members:[rulesFixture.elective.id],minCredits:3});
Object.assign(choices,{name:'Choose an emphasis',mode:'Minimum selection',members:[rulesFixture.required.id,rulesFixture.choice.id],minCount:1,minCredits:3,countUnit:'Linked selections',exclusiveWith:[all.id],notes:'Discuss the final selection with an adviser.'});
p.programMap=M.assign(M.assign(M.empty(),rulesFixture.required,'section-1'),rulesFixture.choice,'section-4');
const withRules=M.view(p,options),requiredElective=withRules.entries.find(entry=>entry.id===rulesFixture.elective.id),optionalRequired=withRules.entries.find(entry=>entry.id===rulesFixture.required.id);
assert.equal(requiredElective.role.label,'Required in draft');assert.equal(requiredElective.catalog.label,'Elective in catalog');
assert.equal(optionalRequired.role.label,'Choice in draft');assert.equal(optionalRequired.catalog.label,'Required in catalog');
const choiceRule=withRules.rules.find(rule=>rule.id===choices.id);
assert(choiceRule.rule.includes('at least 1 linked course selection')&&choiceRule.rule.includes('at least 3 credits'));
assert(choiceRule.rule.includes('Required core'));assert.equal(choiceRule.spansSections,true);
assert.equal(choiceRule.memberIds.length,2,'A cross-section rule must retain its complete member set.');
assert.equal(withRules.summary.selectedCount,0,'Requirement membership does not silently choose a student pathway.');
const text=M.toText(p,options);assert(text.includes('Required core: Complete all 1 listed entry; meet at least 3 credits.'));assert(text.includes('Confirm the concentration choice rule.'));assert(text.includes('TEST 401'));assert(text.includes('Catalog context: Elective in catalog.'));

// Source role matching is scoped to the selected source identity and edition.
for(const altered of [
 {...p,catalogEdition:'2025–2026'},
 {...p,sourceSnapshot:{edition:'2025–2026'}},
 {...p,sourceBasis:{...p.sourceBasis,programId:'other'}},
 {...p,concentrationId:'unlinked'},
 {...p,sourceBasis:{}},
 {...p,degree:{...p.degree,program:'A different scope'}}
])assert.equal(M.view(altered,options).sourceMatched,false,'Unmatched source context must not confer a catalog role.');
const noRules={...p,degree:{...p.degree,groups:[]},sourceBasis:{}};
assert(M.view(noRules,options).entries.every(entry=>entry.role.key==='unresolved'));

// Empty/incomplete rules and credit blocks remain explicit planning work.
const block=add(p.degree,'','Not selected',{kind:'Credit block',title:'Unspecified supporting credits',credits:null});
const emptyRule=D.addGroup(p.degree);Object.assign(emptyRule,{mode:'Minimum selection',minCount:null,minCredits:null});
const incomplete=M.view(p,options);
assert.equal(incomplete.entries.find(entry=>entry.id===block.id).role.key,'block');assert(incomplete.rules.find(rule=>rule.id===emptyRule.id).needsReview);
assert.equal(M.view({degree:null}).entries.length,0);assert(M.toText({degree:null}).includes('No course inventory'));

// Imports reject ambiguous/corrupt structure instead of silently losing work.
assert.throws(()=>M.validate({...M.empty(),extra:true}),/fields/);
assert.throws(()=>M.renameSection(M.empty(),'section-1',''),/section title/);
assert.throws(()=>M.assign(M.empty(),required,'missing'),/existing/);
assert.throws(()=>M.validate({...M.empty(),assignments:[{courseKey:'creation:one',sectionId:'section-1'},{courseKey:'creation:one',sectionId:'section-2'}]}),/one program section/);
assert.throws(()=>M.validate({...M.empty(),assignments:[{courseKey:'creation:one',sectionId:'section-99'}]}),/missing/);
const many=M.empty();while(many.sections.length<M.MAX_SECTIONS)many.sections.push({id:'section-'+(many.sections.length+1),title:'Section',description:''});
assert.throws(()=>M.addSection(many,'One too many'),/up to/);
assert.deepEqual(M.validate(clone(removed)),removed,'The persisted schema round-trips without changing authored headings.');

// Visual summaries count the inventory's qualified roles, never selected credits.
const counts=M.roleCounts(withRules.entries);
assert.equal(counts.total,withRules.entries.length);
assert.equal(counts.required,1);assert.equal(counts.choice,2);assert.equal(counts.concentration,1);assert.equal(counts.unresolved,1);
assert.equal(Object.entries(counts).filter(([key])=>key!=='total').reduce((sum,[,count])=>sum+count,0),counts.total);
assert.equal(withRules.sections[0].roleCounts.choice,1);
assert.equal(withRules.sections[0].roleCounts.required,0,'A foundations tile does not promote its course to required.');
assert.deepEqual(withRules.summary.roleCounts,counts);

// Demonstration patterns are a read-only illustration, separate from all real
// courses, portable projects and proposal summaries. Viewing them cannot seed
// sample enrollments, stages, requirements or credit values into a program.
const priorProject=JSON.stringify(p),priorText=M.toText(p,options);
for(const template of ['undergraduate','graduate','credential']){
 const example=M.illustration(template);
 assert.equal(example.kind,'illustrative-program-structure');assert.equal(example.readOnly,true);assert.equal(example.sections.length,6);
 assert(example.sections.every(section=>section.id.startsWith('example-')&&Array.isArray(section.patterns)&&!('entries' in section)));
 for(const section of example.sections){assert.equal(section.roleCounts.total,section.patterns.length);for(const pattern of section.patterns)assert.deepEqual(Object.keys(pattern).sort(),['label','role']);}
 assert.throws(()=>M.validate(example),/fields/,'An illustration cannot be imported as a faculty map.');
 example.sections[0].title='Changed in this caller';example.sections[0].patterns[0].label='Changed pattern';
 assert.notEqual(M.illustration(template).sections[0].title,'Changed in this caller');
 assert.notEqual(M.illustration(template).sections[0].patterns[0].label,'Changed pattern');
}
assert.equal(JSON.stringify(p),priorProject);assert.equal(M.toText(p,options),priorText);
assert(!priorText.includes('Example pattern'),'Proposal summaries contain only the real project.');
console.log('Program blueprint: full inventory, qualified role counts, separate read-only illustrations, safe identities, source scope, requirements and validation passed.');
