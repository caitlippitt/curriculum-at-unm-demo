/* Organizational completeness and source/evidence boundaries. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const O=require('../atlas-organization-model.js'),V=require('../atlas-visual-model.js');
const campus='Main + North Campus',college='College of Test';
const row=(id,department,extra={})=>({id,name:'Program '+id,campus,unit:college,department,level:'Undergraduate degrees',...extra});
const rows=[row('a','Unit A'),row('b','Unit A'),row('c','Unit B'),row('d','Unit C'),row('e','Not assigned'),row('f','Unit A; Unit B'),row('g',''),row('h','Unit A',{campus:'UNM-Gallup'})];
const metadata={sources:[{id:'official',url:'https://example.edu/organization'}],colleges:[{campus,college,sourceIds:['official'],divisions:[{id:'one',label:'Division One'},{id:'two',label:'Division Two'},{id:'three',label:'Division Three'}],assignments:[{department:'Unit A',division:'one',sourceIds:['official']},{department:'Unit B',division:'two',sourceIds:['official']},{department:'Unit C',division:'two',sourceIds:['official']}]}]};
const tree=O.build(rows,metadata),collegeNode=tree.find({campus,college});
assert.equal(tree.get(tree.rootId).rows.length,8);
assert.deepEqual(tree.children(collegeNode).map(node=>node.label),['Division One','Division Two','Division Three','Division not yet confirmed']);
assert.equal(tree.find({campus,college,division:'three'}).rows.length,0,'A verified division remains visible even without captured programs');
assert.equal(tree.find({campus,college,unit:'Unit A'}).rows.length,2);
assert.equal(tree.find({campus:'UNM-Gallup',college,unit:'Unit A'}).division,'','A main-campus mapping does not classify a branch-campus unit');
assert.equal(tree.find({campus,college,unit:'Unit A; Unit B'}).mappingStatus,'unconfirmed','A compound department is not silently split or assigned');
assert.equal(tree.find({campus,college,unit:'Unit not recorded'}).rows[0].id,'g','Missing unit labels do not hide programs');
assert.equal(tree.get(tree.find({campus:'UNM-Gallup',college,unit:'Unit A'}).parentId).type,'college','Colleges without divisions go straight to units');
assert.deepEqual(tree.ancestors(tree.find({programId:'a'})).map(node=>node.type),['institution','campus','college','division','unit','program']);
for(const node of tree.nodes.values()){
 if(node.childIds.length){
  const childPrograms=tree.children(node).flatMap(child=>child.rows.map(item=>item.id));
  assert.equal(new Set(childPrograms).size,childPrograms.length,'Child groups never duplicate programs');
  assert.deepEqual(childPrograms.slice().sort(),node.rows.map(item=>item.id).sort(),'Child groups partition the complete parent, including unassigned records');
 }
}
const many=O.build(Array.from({length:12},(_,i)=>row('many'+i,'Unit '+i)));
assert.equal(many.children(many.find({campus,college})).length,12,'Organizational membership has no eight-unit cap');
assert.throws(()=>O.build([...rows,rows[0]],metadata),/duplicate program identity/);
assert.throws(()=>O.build(rows,{...metadata,colleges:[{...metadata.colleges[0],assignments:[{department:'Unit A',division:'missing'}]}]}),/Unknown division/);
assert.throws(()=>O.build(rows,{...metadata,colleges:[{...metadata.colleges[0],assignments:[{department:'Unit A',division:'one',sourceIds:['missing']}]}]}),/Unknown organizational source/);

const reference=(code,role,extra={})=>({code,role,requiredInScope:role==='required',concentrationDependent:false,...extra});
const profiles=new Map([
 ['a',[reference('SHARED 101','required'),reference('CHOICE 201','choice'),reference('CONC 301','required',{requiredInScope:false,concentrationDependent:true}),reference('GEN 101','required',{generalEducation:true})]],
 ['b',[reference('SHARED 101','elective')]],
 ['c',[reference('SHARED 101','required'),reference('CHOICE 201','elective'),reference('CONC 301','required'),reference('GEN 101','required',{generalEducation:true})]],
 ['d',[]]
]);
const calls=[],analysis={profile(id,options){calls.push(options);return {courses:new Map((profiles.get(id)||[]).filter(course=>options.includeGeneralEducation||!course.generalEducation).map(course=>[course.code,course]))};}};
const projection={codes:['SHARED 101','CHOICE 201','CONC 301','GEN 101']};
const [one,two,empty,unassigned]=O.evidenceGroups(tree,tree.children(collegeNode),projection,analysis);
assert.equal(one.n,2);assert.equal(one.withRefs,2);assert.equal(two.n,2);assert.equal(two.withRefs,1);
assert.equal(one.codes.get(0).length,2,'Every contributing program remains inspectable');
assert.deepEqual(V.sharedRoleCodes(one,two,'required'),[0],'One distinct code required in some programs on both sides counts once');
assert.deepEqual(V.sharedRoleCodes(one,two,'optional'),[1]);
assert.deepEqual(V.sharedRoleCodes(one,two,'concentration'),[2]);
assert.equal(empty.withRefs,0);assert.equal(unassigned.n,3);assert.equal(unassigned.withRefs,0,'No-evidence groups remain distinct from known zero overlap');
assert(calls.every(options=>options.includeGeneralEducation===false));
const expanded=O.evidenceGroups(tree,[one.key,two.key],projection,analysis,{includeGeneralEducation:true});
assert(V.sharedCodes(...expanded).includes(3));
assert.equal(V.sharedCodes(one,two).length,3);
assert.equal(V.sharedCodes(one,two).length/(one.codes.size+two.codes.size-V.sharedCodes(one,two).length),1,'Jaccard uses distinct course sets, not program counts');

// The real catalog remains a complete partition at every level, independent
// of which units have eligible course references or a confirmed division.
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../program-directory-data.js'),'utf8'),ctx);
const H=require('../program-hierarchy.js'),D=require('../atlas-organization-data.js'),parents=H.build(ctx.window.AtlasProgramDirectory).parents;
const actual=O.build(parents,D),as=actual.find({campus,college:'College of Arts & Sciences'});
assert.deepEqual(actual.children(as).map(node=>[node.type,node.label]),[['division','Humanities'],['division','Social Sciences'],['division','Natural Sciences']],'All current A&S units are assigned to its three divisions');
assert.equal(actual.get(actual.rootId).rows.length,parents.length);
for(const node of actual.nodes.values())if(node.childIds.length){
 const childIds=actual.children(node).flatMap(child=>child.rows.map(record=>record.id));
 assert.equal(childIds.length,new Set(childIds).size);
 assert.deepEqual(childIds.sort(),node.rows.map(record=>record.id).sort());
}
const expectedLabels=[...new Set(parents.filter(record=>record.campus===campus&&record.unit==='College of Arts & Sciences').map(record=>record.department||'Unit not recorded'))].sort();
const units=actual.children(as).flatMap(division=>actual.children(division));
assert.deepEqual(units.map(unit=>unit.label).sort(),expectedLabels);
assert.equal(units.length,34,'All 34 recorded A&S unit labels retain a confirmed placement');
assert.deepEqual(Object.fromEntries(actual.children(as).map(division=>[division.label,actual.children(division).length])),{Humanities:13,'Social Sciences':13,'Natural Sciences':8},'The confirmed placements preserve the complete division rosters');
assert(units.every(unit=>unit.mappingStatus!=='unconfirmed'),'The current A&S roster has no unresolved division placement');
assert.equal(actual.find({campus,college:'College of Arts & Sciences',unit:'Geography & Environmental Studies'}).division,'social-sciences');
assert.equal(actual.find({campus,college:'College of Arts & Sciences',unit:'Psychology'}).division,'natural-sciences','Published UNM grouping takes precedence over a generic disciplinary assumption');
const ownerConfirmed=[
 ['Anthropology','humanities'],
 ['Spanish & Portuguese','humanities'],
 ['Public Administration; Economics; Public Administration','social-sciences'],
 ['Public Administration; Sociology & Criminology; Public Administration','social-sciences'],
 ['Earth & Planetary Sciences','natural-sciences']
];
for(const [department,division] of ownerConfirmed){
 const unit=actual.find({campus,college:'College of Arts & Sciences',unit:department});
 assert.equal(unit.division,division,'The owner-confirmed placement is retained for '+department);
 assert.equal(unit.label,department,'Combined affiliation labels remain intact after their division is confirmed');
 assert.equal(unit.mappingStatus,'owner-confirmed','Owner confirmations remain distinct from published-source assignments');
 assert(unit.sourceIds.includes('atlas-owner-confirmation-20261214'),'Confirmed placements retain the dated owner-confirmation source');
 assert.equal(unit.sourceDate,'2026-12-14');
}
assert(D.sources.some(source=>source.id==='atlas-owner-confirmation-20261214'),'The owner-confirmation source is available for inspection');
console.log('Organization navigation passed: complete campus/college/division/unit/program partitions, source-backed assignments, visible unresolved and empty groups, uncapped membership, distinct-course evidence and required/elective/concentration roles.');
