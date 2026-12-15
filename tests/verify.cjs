const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.cwd(), html=fs.readFileSync(root+'/index.html','utf8'), code=fs.readFileSync(root+'/catalog-data.js','utf8'), app=fs.readFileSync(root+'/catalog-app.js','utf8');
const sandbox={window:{}};vm.runInNewContext(code,sandbox,{timeout:2000});const d=sandbox.window.CurriculumCatalog;
assert(d.records.length>200);assert.equal(new Set(d.records.map(r=>r.id)).size,d.records.length);
assert.equal(new Set(d.records.map(r=>r.campus)).size,5);
assert(d.records.some(r=>r.name==='Geography'&&r.award==='BA'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='BS'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='MS'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='PhD'));
for(const r of d.records){assert(r.name&&r.award&&r.level&&r.campus&&r.unit);assert(d.sources[r.source]);assert(r.id.startsWith('public-listing-'));assert(!('student_count' in r)&&!('status' in r));const u=new URL(d.sources[r.source][1]);assert(u.protocol==='https:'&&(/(^|\.)unm\.edu$/).test(u.hostname));if(r.departmentSource)assert(d.sources[r.departmentSource]);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
for(const [,id] of app.matchAll(/\$\('([A-Za-z][\w-]*)'\)/g))assert(ids.includes(id), 'Missing DOM ID: '+id);
assert(!/const fullPacked=|demo-family-|fictional milestones|project confirmation/i.test(html+app+code));
assert(html.includes('Academic Council')&&html.includes('open-source community')&&html.includes('CEDAR project contributors'));
assert(html.includes('Fred Gibbs'));assert(html.includes('Content-Security-Policy'));
console.log('Public source, disclosure and DOM checks passed: '+d.records.length+' published listings.');

// Owner-approved, text-only copy release. Check both static pages and dynamically generated labels.
const approvedCopy={
  static:[
    'Explore our curriculum. Shape what comes next.',
    'A university-wide view of our curriculum, connecting academic offerings and student pathways to support collaborative curricular design and thoughtful, transparent review.',
    'Understand the breadth, structure, and evolution of our curriculum.',
    'Build purposeful curricula and coherent student pathways.',
    'Discover shared interests and coordinate changes across academic units.',
    'Bring faculty decisions, evidence, and review questions together.'
  ],
  dynamic:[
    'The bars show how many programs and credentials are listed in each college or school. The College of Arts & Sciences is organized into three areas: Humanities, Social Sciences, and Natural Sciences.',
    'Explore within your college and across the university'
  ]
};
const currentVisuals=fs.readFileSync(root+'/atlas-visuals.js','utf8');
for(const phrase of approvedCopy.static)assert(html.includes(phrase),'Missing approved page copy: '+phrase.slice(0,90));
for(const phrase of approvedCopy.dynamic)assert(currentVisuals.includes(phrase),'Missing approved visualization text: '+phrase.slice(0,90));
assert(html.includes('atlas-visuals.js?v=20261215-site-copy-1'),'Updated visualization wording uses a new cache key');
console.log('Eight owner-approved wording changes verified without changing page layout or data.');


// Atlas navigation, reachable views and attribution
assert(html.includes('Curriculum Atlas at UNM'));
const nav=html.match(/<nav id="hub-nav"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...nav.matchAll(/data-hub="([^"]+)"/g)].map(m=>m[1]),['home','explore','plan','collaboration','reviewers']);
for(const [,view] of html.matchAll(/data-hub="([^"]+)"/g)){assert(ids.includes('hub-'+view),'Missing hub: '+view);assert(ids.includes('hub-'+view+'-heading'),'Missing heading: '+view);}
for(const [,href] of html.matchAll(/(?:href|src)="((?!https?:|#|mailto:)[^"#]+)(?:#[^"]*)?"/g))assert(fs.existsSync(root+'/'+href.split('?')[0]),'Missing local resource: '+href);
for(const view of ['explore','collaboration'])assert(html.includes('id="hub-'+view+'"'));
assert(html.includes('Copyright (c) 2025 Cedar Project Contributors'));
const legacyTools=html.match(/<details\b[^>]*\bid="earlier-atlas-tools"[\s\S]*?<\/details>/)?.[0];
assert(legacyTools,'Earlier worksheets remain reachable from one Resources disclosure');
assert(!/^<details\b[^>]*\bopen(?:\s|=|>)/.test(legacyTools),'Earlier worksheets are optional on arrival');
console.log('Atlas navigation, source acknowledgment and local links passed.');

/* Course-impact lookup: exact codes, AND/OR semantics and edition boundaries. */
const impactModel=require(root+'/impact-model.js');
const impactSandbox={window:{}};
vm.runInNewContext(fs.readFileSync(root+'/requirements-data.js','utf8'),impactSandbox);
vm.runInNewContext(fs.readFileSync(root+'/dependency-data.js','utf8'),impactSandbox);
const reqEvidence=impactSandbox.window.CurriculumRequirements, depEvidence=impactSandbox.window.CurriculumDependencyEvidence;
let result=impactModel.lookup(reqEvidence,depEvidence,' geog  381l ',2022);
assert.equal(result.code,'GEOG 381L');assert.equal(result.valid,true);
assert(result.programs.length>0);
assert(result.downstream.some(x=>x.rule.course==='GEOG 427'&&x.relation==='Required named reference'));
assert(result.downstream.some(x=>x.rule.course==='GEOG 421L'&&x.relation==='Alternative / permission option'));
assert(result.downstream.some(x=>x.rule.course==='GEOG 485L'&&impactModel.ruleText(x.rule).includes('Instructor permission')));
result=impactModel.lookup(reqEvidence,depEvidence,'GEOG 320',2022);
assert(result.upstream.some(r=>impactModel.ruleText(r)==='GEOG 1160 AND GEOG 1160L'));
result=impactModel.lookup(reqEvidence,depEvidence,'GEOG 381L',2021);
assert.equal(result.ruleCoverageAvailable,false);assert.equal(result.downstream.length,0);assert.equal(result.upstream.length,0);
result=impactModel.lookup(reqEvidence,depEvidence,'GEOG 1160L',2022);
assert(result.upstream.some(r=>r.type==='pre-or-corequisite'));assert(result.genEd.some(r=>r.area==='III'));
assert.equal(impactModel.lookup(reqEvidence,depEvidence,'ZZZZ 9999',2022).programs.length,0);
assert.equal(impactModel.lookup(reqEvidence,depEvidence,'<script>',2022).valid,false);
const profileHtml=fs.readFileSync(root+'/unit-profiles.html','utf8');
assert(profileHtml.includes('src="dependency-data.js"')&&profileHtml.includes('src="impact-model.js"'));
assert(profileHtml.indexOf('src="impact-model.js"')<profileHtml.indexOf('src="unit-profiles.js"'));
console.log('Course impact evidence and rule semantics passed.');

/* Design workbench: ten stages and local brief export. */
const designModel=require(root+'/design-model.js');
assert.equal(designModel.stages.length,10);
assert.equal(new Set(designModel.stages.map(s=>s.id)).size,10);
assert(designModel.stages.every(s=>s.questions.length===3&&s.output&&s.purpose));
const designRecords={diagnose:{status:'Decision documented',evidence:'First source\nSecond source',decision:'Compare options'},purpose:{status:'In discussion'},sustain:{status:'Revisit'}};
const designProgress=designModel.progress(designRecords);
assert.equal(designProgress['Decision documented'],1);
assert.equal(designProgress['In discussion'],1);
assert.equal(designProgress.Revisit,1);
assert.equal(designProgress['Not started'],7);
assert.equal(designModel.progress({diagnose:{status:'Approved'}})['Not started'],10);
const designBrief=designModel.brief({unit:'Example department',scope:'Example degree'},designRecords);
assert(designBrief.includes('Example department')&&designBrief.includes('Example degree'));
assert(designBrief.includes('First source\nSecond source'));
assert(designBrief.includes('Not entered'));
assert(designModel.stages.every(s=>designBrief.includes(s.title)));
const workbenchHtml=fs.readFileSync(root+'/design-workbench.html','utf8');
assert(workbenchHtml.indexOf('src="design-model.js"')<workbenchHtml.indexOf('src="design-workbench.js"'));
assert(legacyTools.includes('href="#view=workbench"'));
const focusedSession={evidence:'Dated evidence\\nScope and limits',outcome:'Revised learning outcome and artifact',pathway:'Transfer pathway barrier',decision:'Consult affected unit',owner:'Curriculum coordinator',date:'2027-02-15'};
assert.equal(designModel.sessionSteps.reduce((n,s)=>n+s.minutes,0),45);
const sessionExport=designModel.sessionBrief({unit:'Fictional unit',scope:'Fictional program'},focusedSession);
for(const value of Object.values(focusedSession))assert(sessionExport.includes(value));
assert(sessionExport.includes('Fictional unit'));
assert(designModel.sessionBrief({},{}).includes('Not entered'));
assert(designModel.brief({},designRecords,focusedSession).includes('Transfer pathway barrier'));
assert(!designModel.brief({},designRecords,{}).includes('Focused 45-minute faculty design session'));
assert(workbenchHtml.includes('id="session-steps"')&&workbenchHtml.includes('id="session-download"'));
console.log('Design workbench model, focused faculty session, local exports and navigation passed.');

/* Action-oriented resources, route integrity, and evidence worksheet. */
const atlasRoutes=require(root+'/atlas-navigation.js');
for(const view of atlasRoutes.views){const normalized=atlasRoutes.normalize(view);assert.equal(atlasRoutes.fromHash(atlasRoutes.hash(view)),normalized);assert(ids.includes('hub-'+normalized));}
assert.equal(atlasRoutes.fromHash('#main-content'),null);
assert(!atlasRoutes.views.includes('navigator'),'Approval process is the Review workspace, not a duplicate hub');
assert.equal(atlasRoutes.valid('navigator'),true);
assert.equal(atlasRoutes.normalize('navigator'),'reviewers');
assert.equal(atlasRoutes.fromHash('#view=navigator'),'reviewers','Existing shared approval-process links remain valid');
assert.equal(atlasRoutes.hash('navigator'),'#view=reviewers');
assert.equal(atlasRoutes.parent('navigator'),'reviewers');
assert(!ids.includes('hub-navigator'));
assert.equal(atlasRoutes.normalize('workspace'),'explore');
assert.equal(atlasRoutes.fromHash('#view=workspace'),'explore','Existing directory links open Explore directly');
assert.equal(atlasRoutes.hash('workspace'),'#view=explore');
assert(!ids.includes('hub-workspace'),'Explore is the directory rather than a second directory hub');
assert(app.includes("window.addEventListener('hashchange',applyRoute)")&&app.includes("window.addEventListener('popstate',applyRoute)"));
const homeScripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]);
assert(html.includes('id="atlas-breadcrumb"')&&homeScripts.includes('atlas-navigation.js')&&homeScripts.includes('catalog-app.js')&&homeScripts.indexOf('atlas-navigation.js')<homeScripts.indexOf('catalog-app.js'));
const atlasEvidence=require(root+'/evidence-model.js');
assert.equal(atlasEvidence.groups.length,7);assert.equal(atlasEvidence.fields.length,15);assert.equal(atlasEvidence.completeness({}).total,8);
assert.equal(atlasEvidence.completeness({uncertainty:'Unknown'}).documented,0);
assert(atlasEvidence.note({evaluation:'Reassess after implementation'}).includes('Reassess after implementation'));
assert.equal(fs.readFileSync(root+'/EVIDENCE_NOTE_TEMPLATE.txt','utf8').trimEnd(),atlasEvidence.note({}).trimEnd());
const atlasTaskPages={"evidence-guide.html":"Evidence guide","evidence-note.html":"Evidence &amp; decisions","design-workbench.html":"Faculty design workbench","unit-profiles.html":"Academic-unit profiles","requirements.html":"Shared course requirements","history.html":"Curriculum over time","landscape.html":"Curricular landscape","curriculum-map.html":"Curriculum mapping","rotation-feasibility.html":"Course rotation &amp; resources","degree-design.html":"Degree design &amp; pathways","project-review.html":"Planning summary","faculty-pilot.html":"Practice with Atlas","start-here.html":"Using Atlas"};
for(const [path,title] of Object.entries(atlasTaskPages)){const page=fs.readFileSync(root+'/'+path,'utf8');assert(page.includes('<h1>'+title+'</h1>'),path);}
const reviewApproval=html.match(/<section\b[^>]*\bid="review-approval"[\s\S]*?<\/section>/)?.[0];
assert(reviewApproval&&/<select\b[^>]*\bid="hub-type"/.test(reviewApproval)&&reviewApproval.includes('id="hub-path-result"'),'Review provides the proposal selector and approval-route result');
assert(reviewApproval.includes('href="https://unm.kuali.co/cm/"')&&reviewApproval.includes('href="https://registrar.unm.edu/faculty--staff-resources/index.html"'),'Review links to Kuali and official instructions');
assert(/<input\b[^>]*\bid="examplesQ"/.test(html)&&/<div\b[^>]*\bid="examplesList"/.test(html),'Proposal examples retain their search and results controls');
assert(fs.readFileSync(root+'/unit-profiles.html','utf8').includes('<h2>Course change impact</h2>'));
console.log('Atlas task titles, evidence worksheet and route checks passed.');

/* Faculty-authored curriculum mapping: role-sensitive coverage and safe export. */
const mapping=require(root+'/curriculum-map-model.js');
const ms=mapping.empty(),mc=mapping.addCourse(ms),me=mapping.addCourse(ms),mo=mapping.addOutcome(ms),mo2=mapping.addOutcome(ms);
ms.unit='Example academic unit';ms.program='Example pathway';ms.edition='Working draft';
mc.code='EX 101';mc.role='Required';me.role='Choice or elective';mo.statement='Demonstrate a disciplinary skill';
mapping.setCell(ms,mc.id,mo.id,'I');mapping.setCell(ms,me.id,mo.id,'D','Portfolio');
let cover=mapping.summarize(ms)[0];
assert.equal(cover.required.I,1);assert.equal(cover.required.D,0);assert.equal(cover.optional.D,1);assert.equal(cover.artifacts,1);assert.equal(cover.requiredArtifacts,0);
assert.equal(mapping.summarize(ms)[1].all.D,0);
const restored=mapping.validate(JSON.parse(JSON.stringify(ms)));
assert.deepEqual(restored,ms);assert.equal(mapping.cell(restored,me.id,mo.id).artifact,'Portfolio');
mapping.setCell(restored,me.id,mo.id,'R','Ignore this');assert.equal(mapping.cell(restored,me.id,mo.id).artifact,'');
mapping.remove(restored,me.id);assert.equal(mapping.summarize(restored)[0].optional.R,0);
assert.throws(()=>mapping.validate({...ms,version:999}));
assert.throws(()=>mapping.validate({...ms,cells:{'c999:o1':{stage:'D',artifact:'Example'}}}));
assert.throws(()=>mapping.validate({...ms,courses:[mc,mc]}));
mc.code='=1+1';assert(mapping.csv(ms).includes("\"'=1+1\""));mc.code='EX 101';mc.title='Example, "quoted" title';assert(mapping.csv(ms).includes('"Example, ""quoted"" title"'));
assert.equal(mapping.csv(ms).trim().split('\r\n').length,5);
const mapHtml=fs.readFileSync(root+'/curriculum-map.html','utf8'), mapApp=fs.readFileSync(root+'/curriculum-map.js','utf8');
assert(mapHtml.indexOf('src="curriculum-map-model.js"')<mapHtml.indexOf('src="curriculum-map.js"'));
assert(legacyTools.includes('href="#view=mapping"'));
assert(workbenchHtml.includes('href="curriculum-map.html"'));
assert(mapHtml.includes("connect-src 'none'")&&mapHtml.includes('id="map-restore-text"'));
console.log('Curriculum mapping model, role distinctions, exports, restore validation and navigation checks passed.');

/* Faculty-authored rotation feasibility scenarios: prerequisite timing, capacity and unknowns. */
const rotation=require(root+'/rotation-model.js');
const rs=rotation.empty();rotation.resize(rs,4);const rp=rotation.addPool(rs);rp.available=[1,1,1,1];
const ra=rotation.addCourse(rs),rb=rotation.addCourse(rs);
ra.code='EX 101';rb.code='EX 201';
for(const [c,t] of [[ra,0],[rb,1]]){c.term=t;c.credits=3;c.rulesReviewed=true;c.primaryUnits=1;c.supportUnits=0;c.offerings.forEach(o=>o.sections=0);Object.assign(c.offerings[t],{sections:1,seats:20,demand:18,primary:rp.id,support:''});}
rb.pre='EX 101';
const rc=()=>JSON.parse(JSON.stringify(rs));
const hasRotation=(s,level,category,pattern)=>rotation.evaluate(s).issues.some(x=>x.level===level&&x.category===category&&(!pattern||x.message.includes(pattern)));
assert.equal(rotation.evaluate(rs).issues.length,0);
assert.deepEqual(rotation.terms(rs).map(t=>t.label),['Fall 2027','Spring 2028','Fall 2028','Spring 2029']);
let rt=rc();rt.startSeason='Spring';assert.deepEqual(rotation.terms(rt).map(t=>t.label),['Spring 2027','Fall 2027','Spring 2028','Fall 2028']);
rt=rc();rt.courses[1].offerings[1].sections=0;assert(hasRotation(rt,'Conflict','Rotation','No planned section'));
rt=rc();rt.courses[1].offerings[1].sections=null;assert(hasRotation(rt,'Review','Rotation','unknown'));assert(!hasRotation(rt,'Conflict','Rotation'));
rt=rc();rt.courses[1].term=0;assert(hasRotation(rt,'Conflict','Prerequisites','Planned timing'));
rt=rc();rt.courses[1].pre='EX 101 | EX 999';assert(!hasRotation(rt,'Conflict','Prerequisites'));assert(!hasRotation(rt,'Review','Prerequisites'));
rt=rc();rt.courses[1].term=0;rt.courses[1].pre='EX 101 | EX 999';assert(hasRotation(rt,'Review','Prerequisites','Cannot verify'));assert(!hasRotation(rt,'Conflict','Prerequisites'));
rt=rc();rt.courses[1].pre='EX 101\nEX 999';assert(hasRotation(rt,'Review','Prerequisites','EX 999'));
rt=rc();rt.prior='EX 099';rt.courses[0].pre='EX 099';assert(!hasRotation(rt,'Conflict','Prerequisites'));assert(!hasRotation(rt,'Review','Prerequisites'));
rt=rc();rt.courses[1].term=0;rt.courses[1].pre='';rt.courses[1].preOrCo='EX 101';assert(!hasRotation(rt,'Conflict','Prerequisites'));assert(!hasRotation(rt,'Review','Prerequisites'));
rt=rc();rt.prior='EX 099';rt.courses[0].co='EX 099';assert(hasRotation(rt,'Conflict','Prerequisites'));
rt=rc();rt.creditLimit=2;assert(hasRotation(rt,'Conflict','Credit load'));
rt=rc();rt.courses[1].offerings[1].demand=25;assert(hasRotation(rt,'Conflict','Seats','5 projected'));
rt=rc();const rOther=rotation.addCourse(rt);rOther.code='EX 110';rOther.role='Other offering';rOther.primaryUnits=1;rOther.supportUnits=0;rOther.offerings.forEach(o=>o.sections=0);Object.assign(rOther.offerings[1],{sections:1,seats:20,demand:18,primary:rp.id,support:''});assert(hasRotation(rt,'Conflict','Resources','exceeds'));assert.equal(rotation.evaluate(rt).path[1].credits,3);
rt=rc();rt.courses[0].primaryUnits=null;assert(hasRotation(rt,'Review','Resources','Load per section is unknown'));
rt=rc();rt.courses[0].supportUnits=null;assert(hasRotation(rt,'Review','Resources','Support requirement unknown'));
assert(!hasRotation(rs,'Review','Resources'));
rt=rc();rt.courses[1].code=' ex 101 ';assert(hasRotation(rt,'Conflict','Course identity','Duplicate'));
rt=rc();rotation.resize(rt,8);rt.courses[0].offerings[7].sections=1;assert.throws(()=>rotation.resize(rt,4));assert.equal(rt.horizon,8);
rt=rc();rt.courses[0].offerings[0].primary='p999';assert.throws(()=>rotation.validate(rt));
assert.deepEqual(rotation.validate(rc()),rs);
rt=rc();rt.unit='=SUM(1,2)';assert(rotation.csv(rt).includes("\"'=SUM(1,2)\""));
const rotationHtml=fs.readFileSync(root+'/rotation-feasibility.html','utf8'),rotationApp=fs.readFileSync(root+'/rotation-feasibility.js','utf8');
assert(rotationHtml.indexOf('src="rotation-model.js"')<rotationHtml.indexOf('src="rotation-feasibility.js"'));
assert(legacyTools.includes('href="#view=rotation"'));
assert(fs.readFileSync(root+'/design-model.js','utf8').includes('"rotation-feasibility.html"'));
assert(rotationHtml.includes("connect-src 'none'"));
console.log('Rotation feasibility scenarios, unknowns, prerequisite timing, resource capacity, exports and integration checks passed.');

/* Prospective degree design: unique credits, choice groups and starter compatibility. */
const degree=require(root+'/degree-design-model.js');
const ds=degree.empty();degree.resize(ds,4);ds.totalMin=9;ds.upperMin=3;ds.termLimit=6;
const dc=degree.addCourse(ds),de=degree.addCourse(ds),dz=degree.addCourse(ds),db=degree.addCourse(ds);
Object.assign(dc,{code:'EX 101',credits:3,level:'Lower division',placement:'Prior credit'});
Object.assign(de,{code:'EX 301',credits:3,level:'Upper division',placement:'Term',term:0});
Object.assign(dz,{code:'EX 302',credits:3,level:'Upper division',placement:'Not selected'});
Object.assign(db,{kind:'Credit block',title:'Elective credits',credits:3,level:'Lower division',placement:'Term',term:1});
Object.assign(degree.addGroup(ds),{name:'Foundations',members:[dc.id,de.id]});
Object.assign(degree.addGroup(ds),{name:'Specialization',mode:'Minimum selection',minCount:1,minCredits:3,members:[de.id,dz.id]});
Object.assign(degree.addGroup(ds),{name:'Electives',members:[db.id]});
const da=degree.analyze(ds);assert.equal(da.total.known,9);assert.equal(da.overlaps.length,1);assert.equal(da.prior.known,3);assert.equal(da.planned.known,6);assert.equal(da.upper.known,3);assert.equal(da.total.count,3);assert.equal(da.groupRows[1].status,'No modeled shortfall');assert(da.issues.some(i=>i.category==='Credit block'));
const dcopy=()=>JSON.parse(JSON.stringify(ds));
let dt=dcopy();Object.assign(degree.addCourse(dt),{code:' ex 301 ',credits:3,placement:'Term',term:0});assert.equal(degree.analyze(dt).total.known,6);assert.equal(degree.analyze(dt).excludedDuplicates,2);assert.throws(()=>degree.rotationStarter(dt,rotation));
dt=dcopy();dt.courses[1].credits=null;assert(degree.analyze(dt).issues.some(x=>x.category==='Degree credits'&&x.level==='Review'));
dt=dcopy();dt.courses[1].placement='Not selected';dt.courses[1].term=null;assert.equal(degree.analyze(dt).groupRows[0].status,'Conflict');assert.equal(degree.analyze(dt).groupRows[1].status,'Conflict');assert.deepEqual(degree.compare(ds,dt).rows[0],['Unique selected credits (known)',9,6]);
dt=dcopy();dt.courses[1].placement='Unplaced';dt.courses[1].term=null;assert(degree.analyze(dt).issues.some(x=>x.category==='Pathway'&&x.level==='Conflict'));
dt=dcopy();dt.termLimit=2;assert(degree.analyze(dt).issues.some(x=>x.category==='Term load'&&x.level==='Conflict'));
assert.deepEqual(degree.validate(dcopy()),ds);
const drStarter=degree.rotationStarter(ds,rotation),dmStarter=degree.mapStarter(ds,mapping);
assert.equal(rotation.validate(drStarter).courses.length,2);assert.equal(drStarter.courses[0].term,-1);assert.equal(drStarter.courses[1].term,0);assert.equal(drStarter.courses[1].rulesReviewed,false);assert(drStarter.assumptions.includes('omitted credit blocks'));
assert.equal(mapping.validate(dmStarter).courses.length,3);assert.equal(dmStarter.courses.find(c=>c.code==='EX 302').role,'Choice or elective');assert.equal(dmStarter.outcomes.length,0);
dt=dcopy();dt.groups[0].members.push('c999');assert.throws(()=>degree.validate(dt));
dt=dcopy();dt.unit='=SUM(1,2)';assert(degree.csv(dt).includes("\"'=SUM(1,2)\""));
const degreeHtml=fs.readFileSync(root+'/degree-design.html','utf8');
const degreeScripts=[...degreeHtml.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]);
assert(degreeScripts.includes('degree-design.js'));
for(const script of ['degree-design-model.js','rotation-model.js','curriculum-map-model.js'])assert(degreeScripts.includes(script)&&degreeScripts.indexOf(script)<degreeScripts.indexOf('degree-design.js'),'Standalone degree editor loads its model before its controller: '+script);
assert(legacyTools.includes('href="#view=plan"'));assert(fs.readFileSync(root+'/design-model.js','utf8').includes('"degree-design.html"'));
assert(html.includes('id="degree-workspace"'),'Design mounts its editable degree workspace in the hub');
for(const script of ['degree-design-model.js','rotation-model.js','curriculum-map-model.js'])assert(homeScripts.includes(script)&&homeScripts.indexOf(script)<homeScripts.indexOf('degree-design.js'),'Embedded degree editor loads its model before its controller: '+script);
assert(homeScripts.includes('degree-design.js'));
for(const [,id] of degreeHtml.matchAll(/\bid="(degree-[^"]+)"/g))assert(ids.includes(id),'Native Design retains degree workspace control '+id);
function degreeWorkspaceMarkup(source){
 const start=/<div\b[^>]*\bid="degree-workspace"[^>]*>/.exec(source);assert(start,'Missing degree workspace wrapper');
 const tags=/<\/?div\b[^>]*>/g;tags.lastIndex=start.index;let depth=0;
 for(let tag;(tag=tags.exec(source));){depth+=tag[0].startsWith('</')?-1:1;if(depth===0)return source.slice(start.index,tags.lastIndex);}
 assert.fail('Unclosed degree workspace wrapper');
}
function degreeControlManifest(source){
 const markup=degreeWorkspaceMarkup(source),fields=['id','type','min','max','step','maxlength','accept','multiple','required','readonly'];
 return [...markup.matchAll(/<(input|select|textarea|button)\b[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>{
  const attributes=Object.fromEntries([...m[0].matchAll(/\b([\w-]+)(?:="([^"]*)")?/g)].filter(a=>fields.includes(a[1])).map(a=>[a[1],a[2]??true]));
  const options=m[1]==='select'?markup.slice(m.index+m[0].length,markup.indexOf('</select>',m.index)).replace(/\s+/g,' ').trim():null;
  return {id:m[2],tag:m[1],attributes,options};
 }).sort((a,b)=>a.id.localeCompare(b.id));
}
assert.deepEqual(degreeControlManifest(html),degreeControlManifest(degreeHtml),'Native and standalone layouts retain the same editable controls, input limits and offered choices');
console.log('Degree design, unique credits, requirement groups, comparison, starter compatibility and navigation checks passed.');

/* Explicit curricular complexity: overlap, repeatable credit, linked selections, and legacy files. */
const complex=degree.empty();degree.resize(complex,4);complex.totalMin=10;const thesis=Object.assign(degree.addCourse(complex),{code:'EX 599',credits:3,level:'Other / not upper division',placement:'Term',term:2,repeatLimit:6,repeatBasis:'Illustrative verified cumulative limit',extraEnrollments:[{term:3,credits:3}]});
const lec=Object.assign(degree.addCourse(complex),{code:'EX 584',credits:3,level:'Other / not upper division',placement:'Term',term:1,bundle:'remote-pair'});
const lab=Object.assign(degree.addCourse(complex),{code:'EX 584L',credits:1,level:'Other / not upper division',placement:'Term',term:1,bundle:'remote-pair'});
const research=Object.assign(degree.addGroup(complex),{name:'Research',members:[thesis.id]});
const pair=Object.assign(degree.addGroup(complex),{name:'Methods choice',mode:'Minimum selection',countUnit:'Linked selections',minCount:1,minCredits:4,members:[lec.id,lab.id]});
let ca=degree.analyze(complex);
assert.equal(ca.total.known,10);assert.equal(ca.termRows[2].known,3);assert.equal(ca.termRows[3].known,3);assert.equal(ca.groupRows[1].selected,1);assert.equal(ca.groupRows[1].knownCredits,4);assert.equal(ca.conflicts,0);
const cc=()=>JSON.parse(JSON.stringify(complex));
let ct=cc();ct.groups[1].exclusiveWith=[research.id];ct.groups[1].members.push(thesis.id);ca=degree.analyze(ct);assert.equal(ca.total.known,10);assert(ca.issues.some(i=>i.category==='Prohibited overlap'&&i.level==='Conflict'));assert(ca.groupRows.every(g=>g.status==='Conflict'));
ct=cc();ct.courses[0].repeatLimit=5;assert(degree.analyze(ct).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));assert.throws(()=>degree.rotationStarter(ct,rotation));
ct=cc();ct.courses[0].repeatBasis='';assert(degree.analyze(ct).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));
ct=cc();ct.courses[0].extraEnrollments[0].term=2;assert(degree.analyze(ct).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));
ct=cc();ct.courses[0].extraEnrollments[0].credits=null;assert(degree.analyze(ct).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Review'));
ct=cc();ct.courses[2].placement='Not selected';ct.courses[2].term=null;ca=degree.analyze(ct);assert(ca.issues.some(i=>i.category==='Linked selection'&&i.level==='Conflict'));assert.equal(ca.groupRows[1].selected,0);
ct=cc();ct.groups[1].members=[lec.id];ca=degree.analyze(ct);assert(ca.issues.some(i=>i.category==='Linked selection'));assert.equal(ca.groupRows[1].selected,0);
ct=cc();ct.groups[1].exclusiveWith=[research.id];degree.remove(ct,research.id);assert.deepEqual(degree.validate(ct).groups[0].exclusiveWith,[]);
ct=cc();ct.groups[1].exclusiveWith=['g999'];assert.throws(()=>degree.validate(ct));
const complexR=degree.rotationStarter(complex,rotation);assert.equal(complexR.courses.length,3);assert.equal(complexR.courses[0].extraEnrollments[0].credits,3);assert.equal(rotation.evaluate(complexR).path[3].credits,3);
const complexM=degree.mapStarter(complex,mapping);assert.equal(complexM.courses.filter(c=>c.code==='EX 599').length,1);
const teaching=rotation.empty();rotation.resize(teaching,4);const tp=rotation.addPool(teaching);tp.available=[0,0,1,1];const tc=Object.assign(rotation.addCourse(teaching),{code:'EX 599',term:2,credits:3,rulesReviewed:true,primaryUnits:1,supportUnits:0,repeatLimit:6,repeatBasis:'Illustrative verified limit',extraEnrollments:[{term:3,credits:3}]});
tc.offerings.forEach(o=>o.sections=0);for(const i of [2,3])Object.assign(tc.offerings[i],{sections:1,seats:10,demand:5,primary:tp.id});
let ta=rotation.evaluate(teaching);assert.equal(ta.conflicts,0);assert.equal(ta.path[2].credits,3);assert.equal(ta.path[3].credits,3);assert.equal(ta.path[3].sections,1);assert.equal(ta.pools[0].terms[3].knownLoad,1);
tc.offerings[3].sections=0;assert(rotation.evaluate(teaching).issues.some(i=>i.level==='Conflict'&&i.category==='Rotation'&&i.term==='Spring 2029'));
tc.offerings[3].sections=1;tc.repeatLimit=5;assert(rotation.evaluate(teaching).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));
const legacyD=JSON.parse(JSON.stringify(ds));legacyD.version=1;for(const c of legacyD.courses)for(const k of ['bundle','repeatLimit','repeatBasis','extraEnrollments'])delete c[k];for(const g of legacyD.groups)for(const k of ['countUnit','exclusiveWith'])delete g[k];assert.equal(degree.validate(legacyD).version,3);assert.equal(degree.analyze(legacyD).total.known,9);
const legacyR=JSON.parse(JSON.stringify(rs));legacyR.version=1;for(const c of legacyR.courses)for(const k of ['repeatLimit','repeatBasis','extraEnrollments'])delete c[k];assert.equal(rotation.validate(legacyR).version,4);assert.equal(rotation.evaluate(legacyR).issues.length,0);
const fd=degree.empty();degree.resize(fd,4);fd.totalMin=.8;fd.upperMin=.8;fd.termLimit=.8;for(const [code,credits] of [['EX 301',.1],['EX 302',.7]])Object.assign(degree.addCourse(fd),{code,credits,level:'Upper division',placement:'Term',term:0});Object.assign(degree.addGroup(fd),{mode:'Minimum selection',minCredits:.8,members:fd.courses.map(c=>c.id)});assert.equal(degree.analyze(fd).conflicts,0);fd.totalMin=.81;assert(degree.analyze(fd).issues.some(i=>i.category==='Degree credits'&&i.level==='Conflict'));
const fr=rotation.empty();rotation.resize(fr,4);fr.creditLimit=.3;const fp=rotation.addPool(fr);fp.available=[.3,0,0,0];for(const [code,credits] of [['EX 101',.1],['EX 102',.2]]){const c=Object.assign(rotation.addCourse(fr),{code,credits,term:0,rulesReviewed:true,primaryUnits:credits,supportUnits:0});c.offerings.forEach(o=>o.sections=0);Object.assign(c.offerings[0],{sections:1,seats:10,demand:10,primary:fp.id});}assert.equal(rotation.evaluate(fr).conflicts,0);fp.available[0]=.29;assert(rotation.evaluate(fr).issues.some(i=>i.category==='Resources'&&i.level==='Conflict'));
console.log('Repeatable-credit, linked-selection, prohibited-overlap, migration and fractional-boundary checks passed.');

/* Academic calendars: explicit ordered slots, legacy migration and protected data. */
const calendarD=degree.empty();degree.resize(calendarD,9);
const calendarLabels=['Fall Y1','Spring Y1','Fall Y2','Spring Y2','Field session (dates unconfirmed)','Fall Y3','Spring Y3','Fall Y4','Spring Y4'];
degree.setTermLabels(calendarD,calendarLabels);
const fieldCourse=Object.assign(degree.addCourse(calendarD),{code:'EX 375',credits:6,level:'Upper division',placement:'Term',term:4});
const finalCourse=Object.assign(degree.addCourse(calendarD),{code:'EX 490',credits:3,level:'Upper division',placement:'Term',term:8});
Object.assign(degree.addGroup(calendarD),{name:'Field and capstone work',members:[fieldCourse.id,finalCourse.id]});
calendarD.totalMin=9;
assert.deepEqual(degree.terms(degree.validate(calendarD)).map(t=>t.label),calendarLabels);
assert.equal(degree.analyze(calendarD).termRows[4].known,6);
assert.equal(degree.analyze(calendarD).termRows[8].known,3);
assert.equal(degree.analyze(calendarD).unplaced.known,0);
assert.throws(()=>degree.resize(calendarD,8));assert.equal(calendarD.horizon,9);
assert.throws(()=>degree.setTermLabels(calendarD,Array(9).fill('Same')));
assert.throws(()=>degree.setTermLabels(calendarD,['Too short']));
assert.deepEqual(calendarD.termLabels,calendarLabels);
const calendarR=degree.rotationStarter(calendarD,rotation);
assert.deepEqual(calendarR.termLabels,calendarLabels);assert.equal(calendarR.courses[1].term,8);
assert.equal(rotation.evaluate(calendarR).path[4].credits,6);
assert.equal(rotation.evaluate(calendarR).path[8].credits,3);
assert.throws(()=>rotation.resize(calendarR,8));
degree.resize(calendarD,10);assert.equal(calendarD.termLabels[9],'Additional slot 10');assert.equal(calendarD.courses[1].term,8);
rotation.resize(calendarR,10);assert.equal(calendarR.termLabels[9],'Additional slot 10');assert.equal(calendarR.courses[0].offerings.length,10);
assert.throws(()=>rotation.resize(calendarR,17));assert.throws(()=>degree.resize(calendarD,0));
const legacyCalendarD=degree.empty();legacyCalendarD.version=2;delete legacyCalendarD.termLabels;
assert.equal(degree.validate(legacyCalendarD).version,3);assert.deepEqual(degree.validate(legacyCalendarD).termLabels,[]);
const legacyCalendarR=rotation.empty();legacyCalendarR.version=2;delete legacyCalendarR.termLabels;
assert.equal(rotation.validate(legacyCalendarR).version,4);assert.deepEqual(rotation.validate(legacyCalendarR).termLabels,[]);
assert(degreeHtml.includes('id="degree-term-labels"')&&degreeHtml.includes('id="degree-apply-labels"'));
assert(rotationHtml.includes('id="rot-term-labels"')&&rotationHtml.includes('id="rot-apply-labels"'));
console.log('Flexible slot structure, custom labels, migration and protected placements passed.');

/* Source snapshots and zero-credit attendance: preserve rather than infer. */
const linkedDegree=degree.empty();degree.resize(linkedDegree,9);degree.setTermLabels(linkedDegree,Array.from({length:9},(_,i)=>'Source slot '+(i+1)));
const attendance=Object.assign(degree.addCourse(linkedDegree),{code:'EX 1000',credits:0,placement:'Term',term:0,repeatLimit:0,repeatBasis:'Fictional recurring attendance requirement',extraEnrollments:Array.from({length:5},(_,i)=>({term:i+1,credits:0}))});
const namedOption=Object.assign(degree.addCourse(linkedDegree),{code:'EX 301',credits:3,placement:'Term',term:8,level:'Upper division'});
const unselectedOption=Object.assign(degree.addCourse(linkedDegree),{code:'EX 302',credits:3,placement:'Not selected',term:null,level:'Upper division'});
const provisional=Object.assign(degree.addCourse(linkedDegree),{kind:'Credit block',title:'Unresolved elective category',credits:3,placement:'Term',term:7});
Object.assign(degree.addGroup(linkedDegree),{name:'Attendance',members:[attendance.id]});
Object.assign(degree.addGroup(linkedDegree),{name:'Choice',mode:'Minimum selection',minCount:1,members:[namedOption.id,unselectedOption.id]});
Object.assign(degree.addGroup(linkedDegree),{name:'Electives',members:[provisional.id]});
linkedDegree.totalMin=6;
const linkedAnalysis=degree.analyze(linkedDegree);assert.equal(linkedAnalysis.total.known,6);assert.equal(linkedAnalysis.conflicts,0);assert.equal(linkedAnalysis.groupRows[2].status,'Review');
const linkedRotation=degree.rotationStarter(linkedDegree,rotation),linkedMap=degree.mapStarter(linkedDegree,mapping);
assert.deepEqual(linkedRotation.degreeContext,degree.validate(linkedDegree));assert.deepEqual(linkedMap.degreeContext,degree.validate(linkedDegree));
assert.equal(linkedRotation.courses.length,2);assert.equal(linkedMap.courses.length,3);
assert.deepEqual(linkedRotation.termLabels,linkedDegree.termLabels);
assert.equal(rotation.evaluate(linkedRotation).path[5].courses,1);assert.equal(rotation.evaluate(linkedRotation).path[5].credits,0);assert.equal(rotation.evaluate(linkedRotation).path[7].credits,0);assert.equal(rotation.evaluate(linkedRotation).path[8].credits,3);
assert(rotation.evaluate(linkedRotation).issues.some(i=>i.category==='Unresolved requirement'&&i.course===provisional.title));
assert.deepEqual(rotation.validate(JSON.parse(JSON.stringify(linkedRotation))),linkedRotation);assert.deepEqual(mapping.validate(JSON.parse(JSON.stringify(linkedMap))),linkedMap);
linkedDegree.courses[3].title='Edited source';assert.equal(linkedMap.degreeContext.courses[3].title,'Unresolved elective category');assert.equal(linkedRotation.degreeContext.courses[3].title,'Unresolved elective category');
assert.throws(()=>rotation.validate({...linkedRotation,degreeContext:{version:999}}));assert.throws(()=>mapping.validate({...linkedMap,degreeContext:{version:999}}));
attendance.extraEnrollments[0].credits=1;assert(degree.analyze(linkedDegree).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));attendance.extraEnrollments[0].credits=0;
linkedRotation.courses[0].extraEnrollments[0].credits=1;assert(rotation.evaluate(linkedRotation).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'));linkedRotation.courses[0].extraEnrollments[0].credits=0;
const oldMap=mapping.empty();oldMap.version=1;delete oldMap.degreeContext;assert.equal(mapping.validate(oldMap).version,2);assert.equal(mapping.validate(oldMap).degreeContext,null);
const oldRot=rotation.empty();oldRot.version=3;delete oldRot.degreeContext;assert.equal(rotation.validate(oldRot).version,4);assert.equal(rotation.validate(oldRot).degreeContext,null);
for(const [page,script,view] of [[rotationHtml,'rotation-model.js','rot-degree-context'],[mapHtml,'curriculum-map-model.js','map-degree-context']]){assert(page.indexOf('src="degree-design-model.js"')>=0);assert(page.indexOf('src="degree-design-model.js"')<page.indexOf('src="'+script+'"'));assert(page.includes('src="degree-context.js"'));assert(page.includes('id="'+view+'"'));}
assert(fs.readFileSync(root+'/rotation-feasibility.js','utf8').includes('AtlasDegreeContext.render'));assert(fs.readFileSync(root+'/curriculum-map.js','utf8').includes('AtlasDegreeContext.render'));
console.log('Source degree context, unresolved requirements, repeatable zero-credit attendance and schema migration passed.');

/* Persistent baseline/proposal comparison, without inferring course equivalencies. */
const baseRecord=degree.validate(linkedDegree), proposalRecord=degree.validate(linkedDegree);
proposalRecord.courses[1].credits=4;proposalRecord.courses[1].term=7;proposalRecord.groups[1].minCredits=4;
let differences=degree.changeDetails(baseRecord,proposalRecord);
assert(differences.some(c=>c.category==='Course / requirement'&&c.identity==='EX 301'&&c.change==='Changed'));
assert(differences.some(c=>c.category==='Requirement group'&&c.identity==='Choice'&&c.change==='Changed'));
assert.equal(degree.compare(baseRecord,proposalRecord).rows[0][1],6);assert.equal(degree.compare(baseRecord,proposalRecord).rows[0][2],7);
const savedComparison=degree.comparisonRecord(baseRecord,proposalRecord);
assert.deepEqual(degree.validateComparison(JSON.parse(JSON.stringify(savedComparison))),savedComparison);
proposalRecord.courses[1].code='EX 303';assert.equal(savedComparison.proposal.courses[1].code,'EX 301');
differences=degree.changeDetails(baseRecord,proposalRecord);
assert(differences.some(c=>c.identity==='EX 301'&&c.change==='Removed'));
assert(differences.some(c=>c.identity==='EX 303'&&c.change==='Added'));
assert.throws(()=>degree.validateComparison({...savedComparison,version:999}));
assert.throws(()=>degree.validateComparison({...savedComparison,proposal:{version:999}}));
assert.equal(degree.changeDetails(baseRecord,baseRecord).length,0);
assert(degreeHtml.includes('id="degree-save-comparison"')&&degreeHtml.includes('id="degree-changes"'));
console.log('Persistent baseline/proposal comparison and explicit change review passed.');

/* Integrated project review: independent model validation and preserved source records. */
{
 const P=require(root+'/project-review-model.js');
 const p=P.blank();
 p.title='Fictional program redesign';p.notes='Confirm prerequisites and consult affected unit.';
 const workingText=' Faculty decision: retain experiential learning.\n';
 p.artifacts.workbench=P.parse('workbench',workingText);
 p.artifacts.evidence='Dated evidence and known limitations.';
 p.artifacts.degree=savedComparison;
 p.artifacts.mapping=degree.mapStarter(savedComparison.proposal,mapping);
 p.artifacts.rotation=degree.rotationStarter(savedComparison.proposal,rotation);
 const o=mapping.addOutcome(p.artifacts.mapping);o.label='Example outcome';o.statement='Apply a disciplinary method.';
 mapping.setCell(p.artifacts.mapping,p.artifacts.mapping.courses[0].id,o.id,'D','Candidate student portfolio');
 const q=P.review(p);
 assert.equal(q.degree.total.known,7);
 assert(q.changes.some(c=>c.identity==='EX 301'));
 assert.equal(q.mapping[0].evidence[0].artifact,'Candidate student portfolio');
 assert(!q.issues.some(i=>/snapshot differs|absent from the local scenario|required-course role differs|credits differ|placement differs|repeat-enrollment assumptions differ/.test(i.message)));
 const combined=P.brief(p);
 for(const value of ['Fictional program redesign','Candidate student portfolio','Faculty decision: retain experiential learning.','Dated evidence and known limitations.','Confirm prerequisites and consult affected unit.','EX 301'])assert(combined.includes(value),value);
 assert.equal(P.validate(p).artifacts.workbench,workingText);
 assert.deepEqual(P.parseBundle(JSON.stringify(p)),P.validate(p));
 assert.throws(()=>P.parseBundle(JSON.stringify({...p,version:999})));
 assert.throws(()=>P.parse('mapping','{"version":999}'));
 assert.throws(()=>P.parse('degree','not JSON'));
 assert.equal(P.parse('evidence','  '),null);
 const changed=P.validate(p);
 changed.artifacts.rotation.courses[1].credits=8;
 changed.artifacts.rotation.courses[1].term=0;
 changed.artifacts.rotation.courses[0].role='Selected elective';
 changed.artifacts.rotation.degreeContext=degree.validate(baseRecord);
 changed.artifacts.mapping.courses.pop();
 const findings=P.review(changed).issues.map(i=>i.message);
 for(const fragment of ['snapshot differs','absent from the local scenario','required-course role differs','credits differ','placement differs'])assert(findings.some(s=>s.includes(fragment)),fragment);
 assert.deepEqual(P.review(P.blank()).issues,[]);
 assert.equal(p.artifacts.rotation.courses[1].credits,4);
 const projectHtml=fs.readFileSync(root+'/project-review.html','utf8');
 for(const [,href] of projectHtml.matchAll(/href="((?!https?:|#|mailto:)[^"#]+)(?:#[^"]*)?"/g))assert(fs.existsSync(root+'/'+href),'Missing local resource: '+href);
 assert(legacyTools.includes('href="#view=reviewers"'));
 assert(projectHtml.indexOf('src="degree-design-model.js"')<projectHtml.indexOf('src="project-review-model.js"'));
 console.log('Project bundle validation, source preservation, comparison, mapping artifacts and reconciliation findings passed.');
}

/* Planning summary: narrative-first projects, legacy records and bounded version 3 state. */
{
 const P=require(root+'/project-review-model.js'),W=require(root+'/design-model.js'),E=require(root+'/evidence-model.js');
 const legacy=JSON.parse(fs.readFileSync(root+'/examples/pilot-aligned.json','utf8'));
 legacy.artifacts.workbench=' Original faculty note.\nKeep the second line and trailing space. \n';
 legacy.artifacts.evidence='Original evidence note.\nNo inferred conclusions.';
 const legacyText=JSON.stringify(legacy),imported=P.parseBundle(legacyText);
 assert.equal(imported.version,3);assert.deepEqual(imported.summary,{change:'',rationale:'',decisions:''});
 assert.equal(imported.title,legacy.title);assert.equal(imported.notes,legacy.notes);assert.deepEqual(imported.artifacts,legacy.artifacts);
 assert.equal(JSON.stringify(legacy),legacyText,'Legacy import must not mutate the source record');
 const legacyTyped=JSON.parse(legacyText);legacyTyped.version=2;
 legacyTyped.artifacts.workbench=W.record({unit:'Fictional unit'},{diagnose:{evidence:'Original typed evidence\nSecond line'}});
 legacyTyped.artifacts.evidence=E.record({question:'Original typed question',finding:'Original typed finding'});
 const typedSource=JSON.stringify(legacyTyped),typed=P.parseBundle(typedSource);
 assert.equal(typed.version,3);assert.deepEqual(typed.artifacts,legacyTyped.artifacts);assert.deepEqual(typed.summary,{change:'',rationale:'',decisions:''});
 assert.equal(typed.notes,legacyTyped.notes);assert.equal(JSON.stringify(legacyTyped),typedSource);
 const p=P.blank();p.title='Fictional planning conversation';
 p.summary={change:'Explore a field experience.\nKeep the existing pathway as an option.',rationale:'Faculty entered rationale.\nEvidence is still being discussed.',decisions:'Consult the teaching team.\nNo decision has been recorded yet.'};
 p.notes='Cait will arrange a discussion.\nConfirm the next meeting date.';
 const before=JSON.stringify(p),short=P.summary(p),full=P.brief(p);
 assert(short.startsWith('CURRICULUM ATLAS AT UNM | PLANNING SUMMARY'));
 for(const v of [p.title,...Object.values(p.summary),p.notes]){assert(short.includes(v));assert(full.includes(v));}
 assert(short.indexOf(p.summary.change)<short.indexOf(p.summary.rationale));assert(short.indexOf(p.summary.rationale)<short.indexOf(p.summary.decisions));assert(short.indexOf(p.summary.decisions)<short.indexOf(p.notes));
 for(const absent of ['SUPPORTING RECORDS','Not attached','Not entered','No artifact attached'])assert(!short.includes(absent),absent);
 assert.deepEqual(P.review(p).issues,[]);assert.deepEqual(P.parseBundle(before),p);assert.equal(JSON.stringify(p),before);
 const sparse=P.blank();sparse.summary.change='One entered change';const sparseSummary=P.summary(sparse);
 assert(sparseSummary.includes('PROPOSED CHANGE'));for(const absent of ['WHY THIS CHANGE MATTERS','DECISIONS AND OPEN QUESTIONS','NEXT STEPS & CONSULTATION','SUPPORTING RECORDS'])assert(!sparseSummary.includes(absent),absent);
 assert.throws(()=>P.validate({...p,summary:null}));assert.throws(()=>P.validate({...p,summary:{change:'',rationale:''}}));
 assert.throws(()=>P.validate({...p,summary:{...p.summary,unexpected:'Not a supported field'}}));
 for(const [key] of P.summaryFields){
  for(const invalid of [null,[],20,'x'.repeat(P.summaryLimit+1)])assert.throws(()=>P.validate({...p,summary:{...p.summary,[key]:invalid}}));
  const boundary={...p,summary:{...p.summary,[key]:'x'.repeat(P.summaryLimit)}};assert.equal(P.validate(boundary).summary[key].length,P.summaryLimit);
 }
 assert.equal(JSON.stringify(p),before,'Rejected summary records must not alter the current source state');
 const supported=P.parseBundle(legacyText);supported.summary={...p.summary};supported.notes=p.notes;
 const sourceBefore=JSON.stringify(supported),compact=P.summary(supported),detailed=P.brief(supported);
 assert(compact.includes('SUPPORTING RECORDS')&&compact.includes('120 known selected credits')&&compact.includes('learning outcomes'));
 for(const original of [legacy.artifacts.workbench,legacy.artifacts.evidence]){assert(!compact.includes(original),'Summary must not concatenate source notes');assert(detailed.includes(original),'Detailed report preserves exact source notes');}
 assert.equal(JSON.stringify(supported),sourceBefore,'Review and exports must not alter supporting records');
 const standalone=P.blank();standalone.artifacts.mapping=legacy.artifacts.mapping;
 assert(!P.review(standalone).issues.some(i=>/No artifact attached|No primary degree scenario attached/.test(i.message)),'Optional supporting worksheets must not require other attachments');
 console.log('Planning summary narrative, legacy v1/v2 migration, version 3 bounds, optional records and exact source preservation passed.');
}

/* Fictional faculty pilot: verify the facilitator's expected findings against the same models used in the tools. */
{
 const P=require(root+'/project-review-model.js');
 const fixture=name=>P.parseBundle(fs.readFileSync(root+'/examples/pilot-'+name+'.json','utf8'));
 const a=fixture('aligned'),b=fixture('challenge'),aq=P.review(a),bq=P.review(b);
 assert(a.title.startsWith('Fictional')&&b.title.startsWith('Fictional'));
 assert.equal(aq.degree.total.known,120);
 assert.equal(aq.degree.prior.known,60);
 assert.equal(aq.degree.planned.known,60);
 assert.equal(aq.degree.upper.known,60);
 assert.equal(aq.degree.conflicts,0);
 assert.deepEqual(aq.degree.termRows.map(t=>t.known),[15,15,15,15]);
 assert.deepEqual(aq.rotation.path.map(t=>t.credits),[6,6,6,6]);
 assert.equal(aq.rotation.conflicts,0);
 assert(aq.rotation.issues.some(i=>i.category==='Unresolved requirement'));
 assert(aq.changes.some(c=>c.identity==='PILT 310'&&c.change==='Removed'));
 assert(aq.changes.some(c=>c.identity==='PILT 315'&&c.change==='Added'));
 assert(aq.mapping.every(o=>o.requiredArtifacts>0));
 assert.equal(aq.issues.length,0);
 assert(bq.issues.some(i=>/snapshot differs/.test(i.message)));
 assert(bq.issues.some(i=>i.area==='Learning map'&&/SLO 2.*no demonstration/.test(i.message)));
 assert.equal(bq.mapping.find(o=>o.label==='SLO 2').requiredArtifacts,0);
 assert(bq.rotation.issues.some(i=>i.course==='PILT 410'&&i.category==='Prerequisites'&&i.level==='Conflict'));
 assert(bq.rotation.issues.some(i=>i.course==='PILT 410'&&i.category==='Seats'&&i.level==='Conflict'&&i.message.includes('8 projected enrollments')));
 assert.equal(bq.rotation.conflicts,2);
 assert.deepEqual(P.parseBundle(JSON.stringify(a)),a);
 assert.deepEqual(P.parseBundle(JSON.stringify(b)),b);
 const pilot=fs.readFileSync(root+'/faculty-pilot.html','utf8');
 for(const [,href] of pilot.matchAll(/href="((?!https?:|#|mailto:)[^"#]+)(?:#[^"]*)?"/g))assert(fs.existsSync(root+'/'+href),'Missing pilot resource: '+href);
 assert(html.includes('href="faculty-pilot.html"'));
 assert(fs.readFileSync(root+'/project-review.html','utf8').includes('href="faculty-pilot.html"'));
 console.log('Faculty pilot fixtures passed: credit accounting, choices, course changes, assessment evidence, sequencing, capacity and source-version findings.');
}

/* All five source tools now support editable records in a project bundle. */
{
 const W=require(root+'/design-model.js'),E=require(root+'/evidence-model.js'),P=require(root+'/project-review-model.js');
 const w=W.record({unit:'Fictional unit',scope:'Fictional curriculum',meeting:'2027-01-10'},{diagnose:{status:'Decision documented',evidence:'Evidence line 1\nEvidence line 2',decision:'Revise requirements',action:'Consult the fictional unit'}},{outcome:'Fictional learning outcome',date:'2027-02-15'});
 const e=E.record({question:'What should change?',source:'Fictional source',uncertainty:'Unknown',finding:'Illustrative finding\nSecond line'});
 assert.deepEqual(W.parseRecord(JSON.stringify(w)),w);
 assert.deepEqual(E.parseRecord(JSON.stringify(e)),e);
 assert.equal(w.records.purpose.status,'Not started');
 assert.equal(w.session.date,'2027-02-15');
 assert.throws(()=>W.validateRecord({...w,version:999}));
 assert.throws(()=>W.validateRecord({...w,session:{...w.session,date:'2027-02-30'}}));
 assert.throws(()=>W.validateRecord({...w,records:{}}));
 assert.throws(()=>E.validateRecord({...e,values:{}}));
 assert.throws(()=>E.record({finding:'x'.repeat(E.FIELD_LIMIT+1)}));
 assert.throws(()=>W.record({}, {diagnose:{status:'Approved'}}));
 const p=P.parseBundle(fs.readFileSync(root+'/examples/pilot-aligned.json','utf8'));
 p.artifacts.workbench=P.parse('workbench',JSON.stringify(w),'json');
 p.artifacts.evidence=P.parse('evidence',JSON.stringify(e),'json');
 const q=P.validate(p);
 assert.equal(q.version,3);
 assert.deepEqual(P.parseBundle(JSON.stringify(q)),q);
 assert.deepEqual(q.artifacts.workbench,w);
 assert.deepEqual(q.artifacts.evidence,e);
 const b=P.brief(q);
 for(const value of ['Fictional curriculum','Evidence line 1\nEvidence line 2','Revise requirements','Fictional source','Illustrative finding\nSecond line'])assert(b.includes(value),value);
 assert.equal(P.parse('workbench','{"literal":"note"}','text'),'{"literal":"note"}');
 assert.throws(()=>P.parse('evidence',JSON.stringify(w),'json'));
 assert.throws(()=>P.parse('workbench','{"version":999}','json'));
 const navPages=['landscape.html','history.html','requirements.html','unit-profiles.html','design-workbench.html','evidence-guide.html','evidence-note.html','curriculum-map.html','rotation-feasibility.html','degree-design.html','project-review.html','faculty-pilot.html','start-here.html'];
 const destinations=['index.html','index.html#view=explore','index.html#view=plan','index.html#view=collaboration','index.html#view=reviewers','index.html#view=resources','start-here.html'];
 for(const page of navPages){
  const content=fs.readFileSync(root+'/'+page,'utf8'),nav=content.match(/<nav\b[\s\S]*?<\/nav>/)?.[0];
  assert(nav,page+' missing primary navigation');
  const actualNav=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  if(page==='history.html')assert.deepEqual(actualNav,['landscape.html','requirements.html','index.html#view=reviewers'],page+' compatibility navigation');
  else{
   assert.deepEqual(actualNav.slice(0,5),destinations.slice(0,5),page+' retains the five main work areas');
   assert(actualNav.slice(5).every(href=>destinations.slice(5).includes(href)),page+' optional compatibility navigation');
   assert.equal(new Set(actualNav).size,actualNav.length,page+' has duplicate navigation actions');
  }
  for(const [,href] of content.matchAll(/(?:href|src)="((?!https?:|#|mailto:)[^"#]+)(?:#[^"]*)?"/g))assert(fs.existsSync(root+'/'+href.split('?')[0]),'Missing local resource '+page+': '+href);
 }
 console.log('Full worksheet round trip passed: typed workbench/evidence records, legacy note compatibility, validation and consistent navigation.');
}

/* Five consistent primary views retain the data while optional tools stay secondary. */
{
 const boundaries=[...html.matchAll(/<div\b[^>]*\bclass="[^"]*\bhub-view\b[^"]*"[^>]*>/g)];
 const section=view=>{const i=boundaries.findIndex(m=>new RegExp('\\bid="hub-'+view+'"').test(m[0]));assert(i>=0,'Missing view '+view);return html.slice(boundaries[i].index,boundaries[i+1]?.index??html.indexOf('</main>',boundaries[i].index));};
 const home=section('home'),explore=section('explore'),collaborate=section('collaboration');
 assert(home.includes('<div id="av-trend-panel"></div>')&&home.includes('<div id="av-campus-panel"></div>'),'History and campus comparisons are directly visible on Home');
 assert(!home.includes('id="av-connections-panel"')&&collaborate.indexOf('id="av-connections-panel"')<collaborate.indexOf('id="programConnections"')&&collaborate.includes('id="av-connections-panel"'),'One matrix leads Collaborate');
 assert(home.includes('id="homeCampus"')&&home.includes('id="av-treemap-panel"'),'Home retains the interactive curricular landscape');
 for(const removed of ['id="homeMetrics"','id="homeSummary"','id="homeChartStatus"','Counts and alternative bar charts','<summary>About the data</summary>','class="atlas-support-links"'])assert(!home.includes(removed),'Home omits the requested supplementary content: '+removed);
 assert(explore.includes('id="publicStats"')&&explore.includes('id="publicCampusBars"')&&explore.includes('id="publicLevelBars"'),'Detailed counts and bar charts remain in Explore');
 for(const route of ['profiles','history','sources'])assert(explore.includes('href="#view='+route+'"'),'Explore retains the supporting '+route+' destination');
 assert(section('sources').includes('How counts are defined')&&section('sources').includes('Counts use parent program, credential and pathway records in the 2026–2027 published catalog inventory.'),'Counting guidance remains in Sources');
 assert(!home.includes('atlas-card-marker')&&!home.includes('Faculty preview')&&!home.includes('Use CEDAR to understand'));
 assert(!home.includes('class="atlas-home-pathways"'),'Home does not repeat the primary navigation as a second workflow menu');
 for(const [view,label] of [['home','Home'],['explore','Explore'],['plan','Design'],['collaboration','Collaborate'],['reviewers','Review']]){
  assert(new RegExp('<header class="atlas-view-heading">[\\s\\S]*?<h1\\b[^>]*id="hub-'+view+'-heading"[^>]*>'+label+'</h1>').test(section(view)),'Shared heading structure for '+label);
 }
 for(const id of ['collab-course-map','explore-filters','explore-more','design-tools','design-settings','design-pathway-details','review-planning-notes']){
  const tag=html.match(new RegExp('<details\\b[^>]*\\bid="'+id+'"[^>]*>'))?.[0];assert(tag,'Optional content has a native disclosure: '+id);assert(!/\bopen(?:\s|=|>)/.test(tag),'Optional content starts closed: '+id);
 }
 assert(explore.includes('id="publicQ"')&&explore.includes('id="publicResults"'),'Explore contains the actual searchable program directory');
 assert(html.includes('id="atlas-release" data-release="20261214-universal-onboarding-1"')&&html.includes('Interface updated December 14, 2026'),'The visible release marker identifies the tested interface');
 for(const path of ['design-workbench.html','degree-design.html','curriculum-map.html','rotation-feasibility.html','project-review.html','evidence-note.html'])assert(!home.includes('href="'+path+'"'),'Home opens a work area rather than an earlier worksheet: '+path);
 assert(home.includes('href="landscape.html"'),'The static homepage retains a usable exploration link');
 assert.deepEqual([...nav.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(m=>m[1]),['Home','Explore','Design','Collaborate','Review']);
 assert(/<section\b[^>]*id="review-approval"/.test(html),'Approval process is visible above the guided worksheet');
 assert(section('reviewers').indexOf('id="review-approval"')<section('reviewers').indexOf('id="proposal-guide"'));
 for(const view of ['map','outcomes','pathway'])assert(section('plan').includes('data-design-view="'+view+'"'),'Visible Design view: '+view);
 console.log('Five consistent primary headings, three Design views, visible approval guidance, release identity and retained visual data passed.');
}

require('./verify-workspace-routing.cjs');
require('./verify-project-store.cjs');
require('./verify-program-map.cjs');
require('./verify-proposal-guide.cjs');
require('./verify-catalog-integration.cjs');
require('./verify-planning-integration.cjs');
require('./verify-degree-identity.cjs');

// Run a real browser smoke test when a compatible installed browser is available.
require('./verify-visuals.cjs');
require('./verify-connection-evidence.cjs');
require('./verify-connection-analysis.cjs');
require('./verify-connection-matrix.cjs');
require('./verify-organization.cjs');
require('./verify-program-connections.cjs');
/* Current academic-unit dashboard: source identities, coverage and exact evidence. */
{
 const U=require(root+'/unit-profile-model.js'),H=require(root+'/program-hierarchy.js'),V=require(root+'/atlas-visual-model.js'),ctx={window:{}};
 for(const f of ['program-directory-data.js','atlas-connections-data.js','history-inventory-data.js'])vm.runInNewContext(fs.readFileSync(root+'/'+f,'utf8'),ctx);
 const h=H.build(ctx.window.AtlasProgramDirectory),i=U.index(h,ctx.window.AtlasVisualCourseReferences),scopes=U.scopes(h.parents);
 const campuses=scopes.filter(s=>s.kind==='campus'),groups=scopes.filter(s=>s.kind==='group'),departments=scopes.filter(s=>s.kind==='department');
 assert.equal(h.parents.length,598);assert.equal(ctx.window.AtlasProgramDirectory.length,978);assert.equal(i.byParent.size,598);assert.equal(i.codes.length,3993);
 assert.equal(campuses.reduce((n,s)=>n+s.rows.length,0),598);assert.equal(groups.reduce((n,s)=>n+s.rows.length,0),598);assert.equal(departments.reduce((n,s)=>n+s.rows.length,0),459);
 assert.equal(campuses.reduce((n,s)=>n+U.summary(s,i).children,0),378);assert.equal(campuses.reduce((n,s)=>n+U.summary(s,i).covered,0),539);
 assert.equal(campuses.find(s=>s.campus==='UNM-Gallup').rows.length,40);
 const g=departments.find(s=>s.department==='Geography & Environmental Studies');
 assert.deepEqual(U.summary(g,i),{parents:7,children:2,codes:35,covered:g.rows.filter(r=>i.byParent.get(r.id).all.size).length,mapped:7});
 for(const c of U.rankedCodes(g.rows,i)){const hits=U.hits(g.rows,i,c.id);assert.equal(hits.length,c.n);assert(hits.every(x=>x.direct||x.children.length));}
 for(const p of U.peers(g,h.parents,i)){assert(p.rows.every(r=>!g.rows.includes(r)));const a=U.combined(g.rows,i),b=U.combined(p.rows,i);assert.equal(p.shared.length,[...a].filter(x=>b.has(x)).length);}
 const hist=U.cohort(g,ctx.window.AtlasHistoricalInventory,V);assert.equal(hist.series.length,4);assert(hist.series.every(s=>s.n<=hist.denominator));
 for(const s of campuses){const t=U.cohort(s,ctx.window.AtlasHistoricalInventory,V);assert.equal(t.series[t.series.length-1].n,s.rows.length);}
 const ph=fs.readFileSync(root+'/unit-profiles.html','utf8');assert(ph.includes('id="up-impact-code"')&&ph.includes('id="up-scope"'));assert.equal(new Set([...ph.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])).size,[...ph.matchAll(/\bid="([^"]+)"/g)].length);
 console.log('Academic-unit profiles: current scope partition, concentration nesting, exact references, peer intersections and historical cohort evidence passed.');
}

require('node:child_process').execFileSync(process.execPath,[root+'/tests/verify-browser.cjs'],{cwd:root,stdio:'inherit',timeout:180000});

require('./verify-program-directory.cjs');
