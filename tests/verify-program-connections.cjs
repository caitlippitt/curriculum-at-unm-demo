/* Independent source and scope checks for institutional curricular connections. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),H=require('../program-hierarchy.js'),Legacy=require('../program-connections-model.js'),A=require('../connection-analysis-model.js');
const ctx={window:{}};
for(const file of ['program-directory-data.js','atlas-connections-data.js','connection-evidence-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const directory=ctx.window.AtlasProgramDirectory,projection=ctx.window.AtlasVisualCourseReferences,evidence=ctx.window.AtlasConnectionEvidence;
const before=JSON.stringify([directory,projection,evidence]);
const hierarchy=H.build(directory),legacy=Legacy.create(directory,projection,hierarchy,{links:[]}),analysis=A.create(directory,evidence,hierarchy);
const parents=new Map(hierarchy.parents.map(record=>[record.id,record])),sorted=values=>Array.from(values).sort();
const raw=new Map(projection.records),direct=id=>new Set(Array.from(raw.get(id)||[],index=>projection.codes[index]));
const allCaptured=parent=>new Set([parent.id,...hierarchy.childrenOf(parent).map(child=>child.id)].flatMap(id=>[...direct(id)]));

assert.equal(evidence.edition,'2026–2027');assert.equal(evidence.snapshot,'2026-12-09');
assert.deepEqual(sorted(Object.keys(evidence.records)),sorted(directory.map(record=>record.id)),'Evidence retains every published record identity');
assert.deepEqual(sorted(legacy.programs.map(record=>record.id)),sorted(parents.keys()),'The Home reference explorer retains all parent offerings');
for(const parent of hierarchy.parents){
 const references=legacy.courseReferences(parent.id);
 assert.deepEqual(sorted(references.map(ref=>ref.code)),sorted(allCaptured(parent)),'Home references agree with the independent raw code projection for '+parent.name);
 assert.equal(legacy.program(parent.id).catalog,parent.catalog,'Exact reference exploration retains the public source');
}

// These source cases distinguish compulsory coursework, alternatives, exclusions,
// supporting courses, and conditions across unrelated departments.
const course=(id,code)=>evidence.records[id].courses.find(item=>item.code===code);
const geography='868266ab8d980aa6',biology='8714725120086b67',computer='264c85d84fe72f4a',mathematics='f676a49620c2a8c8',dataScience='8a343275487300ae';
assert.equal(course(geography,'GEOG 381').role,'required','Both Geography major alternatives require GEOG 381');
assert.equal(course(geography,'GEOG 381L').role,'required','The required laboratory remains a separate identity');
assert.equal(course(geography,'GEOG 1165').role,'choice','The Geography humanities/social-science alternative is not universally required');
assert.equal(course(geography,'GEOG 1175').role,'choice');
assert.equal(course(biology,'BIOL 403'),undefined,'A Biology exclusion does not become a positive curricular connection');
assert.equal(course(biology,'BIOL 430').role,'choice','An excluded breadth course remains usable in its separate valid seminar choice');
assert.equal(course(biology,'BIOL 351').role,'choice','A linked lecture/lab option remains an alternative');
assert.equal(course(biology,'BIOL 352L').role,'choice');
assert.equal(course(biology,'MATH 1350').role,'required');assert.equal(course(biology,'MATH 1350').supporting,true);assert.equal(course(biology,'MATH 1350').generalEducation,false,'A specifically required supporting course is retained');
assert.equal(course(biology,'MATH 1512').role,'choice','Supporting calculus alternatives remain choices');
assert.equal(course(computer,'MATH 314').role,'choice');assert.equal(course(computer,'MATH 321').role,'choice');
assert.equal(course(computer,'MATH 1512').role,'required');
assert.equal(course(computer,'ENGL 1120').role,'unresolved','A published waiver is retained as an unresolved qualification');
assert.equal(course(mathematics,'MATH 401').role,'unresolved','The concentration exception to Math 401 prevents a universal requirement claim');
for(const record of Object.values(evidence.records))for(const item of record.courses){
 assert(['required','choice','elective','unresolved'].includes(item.role));
 assert(item.contexts.length&&item.contexts.every(context=>typeof context.field==='string'&&Array.isArray(context.path)),'Every role retains its source field and rule context');
}

// Public identities and profile reachability are checked for every parent and
// concentration, not only for programs with abundant course evidence.
for(const parent of hierarchy.parents){
 const profile=analysis.profile(parent.id);
 assert(profile&&profile.id===parent.id&&profile.name===parent.name,'Every parent has an analysis profile');
 assert.equal(profile.campus,parent.campus);assert(analysis.units.some(unit=>unit.key===profile.unitKey),'Every program resolves to a recorded unit');
 const ownRequired=new Set(evidence.records[parent.id].courses.filter(item=>item.role==='required'&&(!item.generalEducation||item.supporting)).map(item=>item.code));
 for(const item of profile.courses)if(item.requiredInScope)assert(ownRequired.has(item.code),'A concentration cannot add a universal parent requirement: '+parent.name+' '+item.code);
 for(const child of hierarchy.childrenOf(parent)){
  const childProfile=analysis.profile(child.id);assert(childProfile&&childProfile.id===child.id,'Every concentration has its own selectable analysis');
  assert.equal(childProfile.campus,parent.campus);assert.equal(childProfile.unitKey,profile.unitKey,'A concentration retains the parent unit');
 }
}
assert.equal(new Set(analysis.units.map(unit=>unit.key)).size,analysis.units.length,'Recorded units have distinct identities');
for(const unit of analysis.units){const profile=analysis.unitProfile(unit.key);assert(profile&&profile.id===unit.id&&profile.unitKey===unit.key,'Every recorded unit can be analyzed');}

// Derive denominators directly from source records, independently of compare().
function sourceSet(id,includeGeneralEducation=false){
 const parent=hierarchy.parentById.get(id)||parents.get(id),ids=hierarchy.parentById.has(id)?[parent.id,id]:[parent.id,...hierarchy.childrenOf(parent).map(child=>child.id)];
 return new Set(ids.flatMap(sourceId=>evidence.records[sourceId].courses.filter(item=>includeGeneralEducation||!item.generalEducation||item.supporting).map(item=>item.code)));
}
for(const [left,right] of [[biology,computer],[geography,mathematics],[dataScience,computer],['439abc024ac7e88e',biology]]){
 const a=sourceSet(left),b=sourceSet(right),shared=sorted([...a].filter(code=>b.has(code))),union=new Set([...a,...b]);
 const comparison=analysis.compare(analysis.profile(left),analysis.profile(right)),reverse=analysis.compare(analysis.profile(right),analysis.profile(left));
 assert.deepEqual(sorted(comparison.shared.map(item=>item.code)),shared,'Shared codes use the declared source sets');
 assert.equal(comparison.metrics.sharedCount,shared.length);
 assert.equal(comparison.metrics.jaccard,union.size?shared.length/union.size:null,'Jaccard uses the combined distinct set');
 assert.equal(comparison.metrics.leftShare,a.size?shared.length/a.size:null);assert.equal(comparison.metrics.rightShare,b.size?shared.length/b.size:null);
 assert.equal(reverse.metrics.jaccard,comparison.metrics.jaccard);assert.equal(reverse.metrics.leftShare,comparison.metrics.rightShare);
 assert(Number.isFinite(comparison.language.cosine)&&comparison.language.cosine>=0&&comparison.language.cosine<=1+1e-12,'Language similarity remains a bounded descriptive measure');
}

// Diverse programs all use the same candidate rules and distinct-unit display.
const focuses=[geography,biology,computer,mathematics,dataScience,'1ca5f04aa9370308','9bf9757db0ed99b1'];
for(const id of focuses){
 const result=analysis.related(id),expanded=analysis.related(id,{all:true}),focus=analysis.profile(id);
 assert.equal(result.items.length,Math.min(8,result.total),'Eight is a display size, not a fixed shortlist');
 assert.equal(expanded.items.length,result.total,'Expansion exposes the supported candidate set');
 assert.equal(new Set(result.items.map(item=>item.unit.key)).size,result.items.length,'One card represents one external unit');
 for(const item of expanded.items){
  assert.notEqual(item.unit.key,focus.unitKey,'No self-unit recommendation');
  assert.equal(item.unit.campus,focus.campus,'Same-campus scope is the default');
  assert(item.match.shared.length||item.match.language.qualified,'Every candidate exposes evidence');
 }
 assert.deepEqual(result.items.map(item=>item.unit.key),analysis.related(id).items.map(item=>item.unit.key),'Repeated calculation is deterministic');
}
assert.equal(JSON.stringify([directory,projection,evidence]),before,'Analysis and discovery do not mutate published source records');
console.log('Institutional connections passed: every source identity/profile/unit, cross-discipline requirement roles, exact source-set denominators, concentration scope, eight distinct-unit display, evidence-backed candidates and deterministic read-only behavior.');
