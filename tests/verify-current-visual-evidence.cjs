/* Cross-credential connections and portfolio composition retain exact public source identities. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const H=require('../program-hierarchy.js'),C=require('../program-connections-model.js'),V=require('../atlas-visual-model.js');
const ctx={window:{}},root=path.resolve(__dirname,'..');
for(const file of ['program-directory-data.js','atlas-connections-data.js','program-connections-data.js','history-inventory-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const directory=ctx.window.AtlasProgramDirectory,projection=ctx.window.AtlasVisualCourseReferences,curated=ctx.window.AtlasDisciplinaryConnections;
const h=H.build(directory),model=C.create(directory,projection,h,{links:[]}),before=JSON.stringify([directory,projection,curated]);
const bs='868266ab8d980aa6',sorted=items=>Array.from(items).sort(),raw=new Map(projection.records),direct=id=>new Set(Array.from(raw.get(id)||[],index=>projection.codes[index]));
const codes=parent=>new Set([parent.id,...h.childrenOf(parent).map(child=>child.id)].flatMap(id=>[...direct(id)]));
const focus=model.program(bs),focusCodes=codes(focus),expected=h.parents.filter(parent=>parent.id!==bs&&parent.campus===focus.campus).map(program=>({program,shared:[...codes(program)].filter(code=>focusCodes.has(code))})).filter(item=>item.shared.length);
const exact=model.exactRelated(bs);
assert.equal(exact.length,9,'Geography has nine other current parent offerings with captured named-code intersections.');
assert.deepEqual(sorted(exact.map(item=>item.program.id)),sorted(expected.map(item=>item.program.id)));
assert(exact.some(item=>item.program.level==='Minors'),'Exact-reference exploration must include minors.');
assert(exact.some(item=>item.program.level==='Shared-credit & dual-degree pathways'),'Exact-reference exploration must include published pathways.');
assert(model.related(bs).every(item=>item.kind==='course'&&item.shared.length>0),'The exact-reference helper does not inject authored disciplinary neighbors.');
for(const item of exact){const oracle=expected.find(other=>other.program.id===item.program.id);assert.deepEqual(sorted(item.shared),sorted(oracle.shared));}
const course=model.programsReferencing(' geog  381l ',{campus:focus.campus});
assert.equal(course.length,7,'GEOG 381L appears in the focus plus six other parent offerings.');
assert.equal(new Set(course.map(hit=>hit.program.id)).size,course.length,'Repeated mentions and concentrations never create duplicate parent nodes.');
assert.deepEqual(sorted(course.map(hit=>hit.program.id)),sorted(h.parents.filter(parent=>parent.campus===focus.campus&&codes(parent).has('GEOG 381L')).map(parent=>parent.id)));
assert.deepEqual(model.courseReferences('unknown-id'),[]);
assert.equal(model.programsReferencing('NOPE 9999').length,0);

// A synthetic, explicitly local fixture separates direct, concentration-only, cross-credential and campus evidence.
const a={...focus,id:'fixture-a',name:'Fixture parent',parent:''},minor={...focus,id:'fixture-minor',name:'Fixture minor',award:'Minor',level:'Minors',parent:''};
const child={...a,id:'fixture-child',name:'Fixture concentration',level:'Concentrations',parent:a.name};
const branch={...minor,id:'fixture-branch',campus:'UNM-Gallup'};
const fixtures=[a,minor,child,branch],fh=H.build(fixtures),fp={codes:['TEST 101','TEST 101L','TEST 202'],records:[[a.id,[0,0]],[child.id,[2,2]],[minor.id,[1,2]],[branch.id,[2]]]};
const fixture=C.create(fixtures,fp,fh,{links:[]}),refs=fixture.courseReferences(a.id);
assert.equal(refs.length,2,'Repeated raw code indices are deduplicated.');
const optional=refs.find(ref=>ref.code==='TEST 202');
assert.equal(optional.direct,false);assert.equal(optional.concentrationOnly,true);assert.deepEqual(optional.concentrations.map(row=>row.id),[child.id]);
assert.deepEqual(fixture.courseReferences(child.id).map(ref=>ref.code),refs.map(ref=>ref.code),'Concentration input retains its parent offering identity.');
assert.deepEqual(fixture.exactRelated(a.id).map(item=>item.program.id),[minor.id],'Cross-credential matches are included without silently expanding campus.');
assert.deepEqual(sorted(fixture.exactRelated(a.id,{campus:''}).map(item=>item.program.id)),sorted([minor.id,branch.id]));
assert.deepEqual(fixture.shared(a.id,minor.id),['TEST 202'],'Lecture and laboratory identities are not merged.');
assert.equal(fixture.programsReferencing('TEST 202').find(hit=>hit.program.id===a.id).concentrationOnly,true);
assert.equal(fixture.programsReferencing('TEST 202').find(hit=>hit.program.id===minor.id).direct,true);

for(const campus of ['',...V.campuses]){
 const rows=h.parents.filter(parent=>!campus||parent.campus===campus),portfolios=V.portfolioComposition(rows);
 assert.equal(portfolios.reduce((total,group)=>total+group.n,0),rows.length,'Every parent offering belongs to one recorded campus/area portfolio.');
 assert.equal(new Set(portfolios.map(group=>group.key)).size,portfolios.length);
 for(const group of portfolios){
  assert.equal(group.parts.reduce((total,part)=>total+part.n,0),group.n);
  assert(group.rows.every(row=>row.campus===group.campus&&row.unit===group.unit));
  for(const part of group.parts)assert.equal(part.n,group.rows.filter(row=>row.level===part.key).length);
 }
}
const repeated=V.portfolioComposition([{...a,unit:'Same area'},{...branch,unit:'Same area'},{...a,id:'fixture-joint',unit:'College A; College B'}]);
assert.equal(repeated.length,3,'Same-named areas in separate campuses stay distinct, and a joint source affiliation is one portfolio.');
assert(repeated.some(group=>group.unit==='College A; College B'&&group.n===1));
const historical=ctx.window.AtlasHistoricalInventory;
assert.deepEqual(V.historicalSeries(historical).map(x=>x.n),[585,594,593,598]);
const names=V.collegeNames(h.parents);
assert.equal(names.length,14,'Every recorded college and school has a history scope');
for(const name of names){
 const scope=h.parents.filter(r=>r.campus==='Main + North Campus'&&r.unit.split(';').map(s=>s.trim()).includes(name));
 const history=V.collegeHistory(historical,h.parents,name);
 assert.equal(history.currentOfferings,scope.length);
 assert.equal(history.matchedIds,scope.length);
 assert.equal(history.series.at(-1).n,scope.length);
 const departments=V.connectionDepartments(h.parents,h,projection,name);
 for(const g of departments)for(const [code,hits] of g.codes)for(const hit of hits){
  assert.equal(hit.r.unit,name);assert.equal(hit.r.department,g.key);
  assert(codes(hit.r).has(projection.codes[code]));
 }
}
assert.deepEqual(V.collegeHistory(historical,h.parents,'College of Arts & Sciences').series.map(x=>x.n),[197,200,201,202]);
assert.equal(V.collegeHistory(historical,h.parents,'Nonexistent college').series.every(x=>x.n===null),true);
assert.equal(JSON.stringify([directory,projection,curated]),before,'Read-only visual calculations must not alter source records.');
console.log('Current visual evidence passed: all nine Geography reference connections, cross-credential exact references, concentration provenance, campus boundaries, no authored neighbor injection and every portfolio count.');
