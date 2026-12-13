'use strict';
const assert=require('node:assert/strict');
const D=require('../degree-design-model.js');
const V=require('../atlas-project-visuals.js');
const project=()=>({degree:null,baseline:null,catalogEdition:'2026–2027',sourceBasis:{},mapping:null,rotation:null,evidence:null,selectedConnection:{programId:'',relatedId:''},review:{change:'',rationale:'',consultations:'',decisions:'',nextSteps:''}});
const add=(s,code,credits,placement,term=null)=>Object.assign(D.addCourse(s),{code,credits,placement,term});

const p=project(),s=D.empty();
Object.assign(s,{totalMin:120,termLimit:15});
const selected=add(s,'TEST 101',3,'Term',0);
add(s,'TEST 102',null,'Term',0);
add(s,'TEST 103',4,'Prior credit');
add(s,'TEST 104',2,'Unplaced');
add(s,'TEST 105',25,'Not selected');
p.degree=s;
const before=JSON.stringify(p),v=V.summarize(p);
assert.equal(JSON.stringify(p),before,'Visual derivation must not mutate project records.');
assert.equal(v.analysis.total.known,9,'Unselected candidate credits must be excluded.');
assert.equal(v.analysis.total.unknown,1,'Unknown credits cannot be represented as zero-known entries only.');
assert.equal(v.terms[0].known,3);assert.equal(v.terms[0].unknown,1);assert.equal(v.terms[0].entries.length,2);
assert.equal(v.prior.length,1);assert.equal(v.unplaced.length,1);assert.equal(v.candidates.length,1);
assert.equal(v.candidateOnly,false);
assert(v.terms.slice(1).every(t=>!t.entries.length),'A visual must not invent placements.');

const base=D.validate(s);p.baseline=base;p.sourceBasis={records:[{id:'source'}],unresolved:['A choice rule']};
const baselineBefore=JSON.stringify(base);selected.credits=5;
const changed=V.summarize(p);
assert.equal(changed.baselineAnalysis.total.known,9);assert.equal(changed.analysis.total.known,11);
assert.equal(changed.sourceLabel,'2026–2027 published starting draft');
assert.equal(changed.sourceConditions,1);
assert.equal(changed.changeCounts.find(c=>c.name==='Changed').count,1);
assert.equal(JSON.stringify(base),baselineBefore,'Rendering must leave original comparison source immutable.');
p.sourceBasis={importedFormat:'atlas-degree-comparison'};
assert.equal(V.summarize(p).sourceLabel,'Imported or captured comparison','Imported records cannot be labeled as current published source.');
assert.equal(V.journey(p)[0].title,'Comparison baseline');assert.equal(V.journey(p)[0].view,'plan');

const duplicate=D.empty();add(duplicate,'TEST 201',4,'Term',0);add(duplicate,'test 201',4,'Term',1);
const dup=V.summarize({...project(),degree:duplicate});
assert.equal(dup.analysis.total.known,0);assert.equal(dup.analysis.excludedDuplicates,2);
assert(dup.terms[0].entries[0].duplicate&&dup.terms[1].entries[0].duplicate,'Entered duplicate cards need explicit exclusion markers.');
assert.equal(dup.candidateOnly,false,'Selected duplicate rows must not be presented as an unselected starting point.');

const starter=D.empty();starter.totalMin=120;
for(let i=0;i<10;i++)add(starter,'TEST '+(400+i),null,'Not selected');
const starterProject={...project(),degree:starter,baseline:D.validate(starter),sourceBasis:{records:[{id:'catalog'}],unresolved:['Requirement interpretation remains open']}};
const starterBefore=JSON.stringify(starterProject),starterView=V.summarize(starterProject);
assert.equal(starterView.candidateOnly,true);assert.equal(starterView.scenario.totalMin,120);assert.equal(starterView.analysis.total.known,0);assert.equal(starterView.candidates.length,10);
assert(starterView.terms.every(t=>t.entries.length===0),'Catalog candidates must not acquire fictional term placements.');
assert.equal(JSON.stringify(starterProject),starterBefore,'Candidate presentation cannot select entries or alter the source.');

const repeat=D.empty(),r=add(repeat,'TEST 301',3,'Term',0);r.extraEnrollments=[{term:2,credits:3}];
const invalid=V.summarize({...project(),degree:repeat});
assert.equal(invalid.analysis.total.known,3,'Invalid extra enrollments must not inflate chart credit totals.');
assert.equal(invalid.terms[2].known,0);assert.equal(invalid.terms[2].entries[0].additional,true,'Recorded placements remain visible for correction.');
assert.equal(invalid.terms[2].entries[0].additionalExcluded,true,'An excluded additional enrollment needs its own visible exclusion marker.');
r.repeatLimit=6;r.repeatBasis='Fictional repeat approval used only by this test';
const allowed=V.summarize({...project(),degree:repeat});
assert.equal(allowed.analysis.total.known,6);assert.equal(allowed.terms[2].known,3);
assert.equal(allowed.terms[2].entries[0].additionalExcluded,false);
r.placement='Not selected';r.term=null;
const optional=V.summarize({...project(),degree:repeat});
assert.equal(optional.analysis.total.known,0);assert.equal(optional.candidates.length,1);assert.equal(optional.terms[2].entries.length,0,'Unselected course cannot leak its extra enrollment into the pathway.');

const sameTitle=D.empty();
const validTitle=add(sameTitle,'',3,'Term',0),invalidTitle=add(sameTitle,'',3,'Term',0);
for(const c of [validTitle,invalidTitle]){c.title='Identity pending';c.extraEnrollments=[{term:1,credits:3}];}
validTitle.repeatLimit=6;validTitle.repeatBasis='Fictional test rule';
const titled=V.summarize({...project(),degree:sameTitle});
assert.equal(titled.terms[1].entries.find(c=>c.id===validTitle.id).additionalExcluded,false,'A shared display label must not transfer another entry’s repeat conflict.');
assert.equal(titled.terms[1].entries.find(c=>c.id===invalidTitle.id).additionalExcluded,true);

const states=project();states.mapping={courses:[{}],outcomes:[],cells:{}};states.rotation={courses:[{offerings:[{sections:null,seats:null,demand:null,primary:'',support:''}]}],pools:[]};
let journey=V.journey(states);
assert.equal(journey.find(x=>x.view==='mapping').status,'Courses connected');assert.equal(journey.find(x=>x.view==='mapping').recorded,false);
assert.equal(journey.find(x=>x.view==='rotation').status,'Courses connected');assert.equal(journey.find(x=>x.view==='rotation').recorded,false);
const noCourses=V.journey({...states,mapping:{courses:[],outcomes:[],cells:{}},rotation:{courses:[],pools:[]}});
assert.equal(noCourses.find(x=>x.view==='mapping').status,'Add learning outcomes');assert.equal(noCourses.find(x=>x.view==='rotation').status,'Test delivery assumptions');
states.mapping.outcomes=[{id:'o1'}];states.rotation.courses[0].offerings[0].sections=0;states.review.consultations='Discussion documented';states.evidence={values:{finding:'Example evidence'}};
journey=V.journey(states);
assert.equal(journey.find(x=>x.view==='mapping').recorded,true);assert.equal(journey.find(x=>x.view==='rotation').recorded,true,'A deliberately entered zero remains recorded information.');
assert.equal(journey.find(x=>x.view==='collaboration').recorded,true);assert.equal(journey.find(x=>x.view==='evidence').recorded,true);
assert.equal(V.summarize(project()).hasDegree,false);
console.log('Project visual semantics passed: exact source counts, selections, unknowns, duplicates, repeat eligibility, immutable comparison and recorded-work states.');
