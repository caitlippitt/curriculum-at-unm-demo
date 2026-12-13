/* Program connections preserve disciplinary interpretation and exact catalog evidence separately. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),H=require('../program-hierarchy.js'),M=require('../program-connections-model.js');
const ctx={window:{}};
for(const file of ['program-directory-data.js','atlas-connections-data.js','program-connections-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const directory=ctx.window.AtlasProgramDirectory,projection=ctx.window.AtlasVisualCourseReferences,curated=ctx.window.AtlasDisciplinaryConnections;
const hierarchy=H.build(directory),model=M.create(directory,projection,hierarchy,curated),parents=new Map(hierarchy.parents.map(r=>[r.id,r]));
const bs='868266ab8d980aa6',ba='0b8a8b54b09b795d';
const external=['adf51193a815d83f','c4fa4dc688314cb7','439abc024ac7e88e','1ca5f04aa9370308','264c85d84fe72f4a'];
const sorted=values=>Array.from(values).sort();
assert.equal(model.defaultId,bs);
assert.deepEqual(sorted(model.programs.map(r=>r.id)),sorted(parents.keys()),'Only catalog parent programs belong in the program selector');
for(const r of model.programs){assert(H.isOffering(r));assert.equal(model.program(r.id).catalog,parents.get(r.id).catalog,'Program identity must retain its published catalog URL');}
assert.equal(curated.edition,projection.edition);
assert(/^\d{4}-\d{2}-\d{2}$/.test(curated.asOf),'Interpretation has a dated source record');
const pairs=new Map();
for(const link of curated.links){
 assert(parents.has(link.a)&&parents.has(link.b)&&link.a!==link.b,'A disciplinary connection identifies two distinct published parent programs');
 const pair=sorted([link.a,link.b]).join('|');assert(!pairs.has(pair),'Duplicate disciplinary connection '+pair);pairs.set(pair,link);
 assert(['discipline','same-field'].includes(link.kind));
 for(const field of ['discipline','label','reason','compare'])assert(typeof link[field]==='string'&&link[field].trim(),'Missing connection explanation: '+field);
 assert(Array.isArray(link.sources)&&link.sources.length,'Disciplinary interpretation needs explicit sources');
 for(const source of link.sources){assert(source.title?.trim());const url=new URL(source.url);assert.equal(url.protocol,'https:');assert(url.hostname==='unm.edu'||url.hostname.endsWith('.unm.edu'),'Curated UNM connection sources must remain attributable to UNM');}
}
// This oracle reads the public course projection independently of the connection model.
const raw=new Map(projection.records);
const direct=id=>new Set(Array.from(raw.get(id)||[],n=>projection.codes[n]));
const aggregate=id=>new Set([id,...hierarchy.childrenOf(parents.get(id)).map(r=>r.id)].flatMap(rid=>[...direct(rid)]));
const expectedShared=(a,b)=>{const right=aggregate(b);return sorted([...aggregate(a)].filter(code=>right.has(code)));};
for(const focus of [bs,ba]){
 const neighbors=model.related(focus),sameField=focus===bs?ba:bs;
 assert.equal(neighbors.length,6,'Geography map has five external disciplines plus its other degree option');
 assert.deepEqual(sorted(neighbors.map(n=>n.program.id)),sorted([...external,sameField]));
 const disciplines=neighbors.filter(n=>n.kind==='discipline');
 assert.equal(disciplines.length,5);
 assert.equal(new Set(disciplines.map(n=>n.discipline.trim().toLowerCase())).size,5,'Five distinct external disciplines must not count Geography twice');
 assert(disciplines.every(n=>n.program.department!==parents.get(focus).department));
 assert.equal(neighbors.find(n=>n.program.id===sameField).kind,'same-field');
 for(const n of neighbors){
  const target=n.program.id,link=pairs.get(sorted([focus,target]).join('|')),expected=expectedShared(focus,target);
  assert(link,'Every Geography neighbor retains its source-backed explanation');
  for(const field of ['kind','discipline','label','reason','compare'])assert.equal(n[field],link[field]);
  assert.deepEqual(JSON.parse(JSON.stringify(n.sources)),JSON.parse(JSON.stringify(link.sources)));
  assert.deepEqual(sorted(n.shared),expected,'Only exact named course codes may be reported as shared');
  assert.deepEqual(sorted(model.shared(focus,target)),expected);
  assert.deepEqual(sorted(model.shared(target,focus)),expected,'Named-course evidence is symmetric');
  assert.equal(n.viaConcentrations,expected.some(code=>!direct(focus).has(code)||!direct(target).has(code)),'Concentration-dependent evidence is explicitly identified');
 }
}
assert.equal(model.shared(bs,ba).length,10,'The published Geography B.S./B.A. records have ten common named codes');

// A small fixture distinguishes course identity, concentration evidence, scope, and zero-overlap interpretation.
const fixtureParents=[bs,ba,external[0]].map(id=>({...parents.get(id)}));
const child={...fixtureParents[0],id:'test-concentration',name:'Test concentration',level:'Concentrations',parent:fixtureParents[0].name};
const branch={...fixtureParents[1],id:'test-branch',campus:'UNM-Gallup'};
const graduate={...fixtureParents[1],id:'test-graduate',level:'Graduate & professional degrees'};
const fixtureDirectory=[...fixtureParents,child,branch,graduate],fixtureHierarchy=H.build(fixtureDirectory);
const fixtureProjection={edition:projection.edition,codes:['GEOG 1115','GEOG 1115L','STAT 145','MATH 1512'],records:[[bs,[0,0]],[ba,[1,2]],[external[0],[3]],[child.id,[2,2]],[branch.id,[0,2]],[graduate.id,[0,2]]]};
const fixtureCurated={...curated,links:curated.links.filter(l=>l.a===bs&&[ba,external[0]].includes(l.b))};
const fixture=M.create(fixtureDirectory,fixtureProjection,fixtureHierarchy,fixtureCurated);
assert.deepEqual(sorted(fixture.shared(bs,ba)),['STAT 145'],'A lecture and its lab are not inferred to be the same course; child evidence is deduplicated');
const concentrationMatch=fixture.related(bs).find(n=>n.program.id===ba);
assert(concentrationMatch&&concentrationMatch.viaConcentrations,'A concentration-only shared code must keep its qualification');
const disciplinaryOnly=fixture.related(bs).find(n=>n.program.id===external[0]);
assert(disciplinaryOnly&&disciplinaryOnly.kind==='discipline','A sourced disciplinary connection remains useful without shared named codes');
assert.deepEqual(Array.from(disciplinaryOnly.shared),[]);
assert.equal(disciplinaryOnly.viaConcentrations,false);
assert(!fixture.programs.some(r=>r.id===child.id),'Concentrations remain nested under their parent program');
const evidenceOnly=M.create(fixtureDirectory,fixtureProjection,fixtureHierarchy,{...curated,links:[]});
const evidenceNeighbors=evidenceOnly.related(bs);
assert.deepEqual(sorted(evidenceNeighbors.map(n=>n.program.id)),[ba],'Automatic matches require exact references within the same campus and credential level');
assert(evidenceNeighbors.every(n=>n.kind==='course'&&n.shared.length>0),'Automatic course matches must not acquire an unsourced disciplinary claim');
console.log('Program connections: five external disciplines plus Geography B.A., source identity, exact symmetric references, concentration qualifications, scoped matches and zero-overlap interpretation passed.');
