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
assert(html.includes('Fred Gibbs'));assert(html.includes('Content-Security-Policy'));assert(!/<input[^>]+type="file"/i.test(html));
console.log('Public source, disclosure and DOM checks passed: '+d.records.length+' published listings.');

// Atlas navigation, reachable views and attribution
assert(html.includes('Curriculum Atlas at UNM')&&html.includes('Mapping connections, pathways and possibilities.'));
const nav=html.match(/<nav id="hub-nav"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...nav.matchAll(/data-hub="([^"]+)"/g)].map(m=>m[1]),['home','explore','plan','collaboration','reviewers','resources','sources']);
for(const [,view] of html.matchAll(/data-hub="([^"]+)"/g)){assert(ids.includes('hub-'+view),'Missing hub: '+view);assert(ids.includes('hub-'+view+'-heading'),'Missing heading: '+view);}
for(const [,href] of html.matchAll(/href="((?!https?:|#|mailto:)[^"#]+)(?:#[^"]*)?"/g))assert(fs.existsSync(root+'/'+href),'Missing local resource: '+href);
for(const view of ['explore','collaboration'])assert(html.includes('id="hub-'+view+'"'));
assert(html.includes('Copyright (c) 2025 Cedar Project Contributors'));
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
assert(html.split('href="design-workbench.html"').length>=3);
console.log('Design workbench model, local export and navigation passed.');

/* Action-oriented resources, route integrity, and evidence worksheet. */
const atlasRoutes=require(root+'/atlas-navigation.js');
for(const view of atlasRoutes.views){assert.equal(atlasRoutes.fromHash(atlasRoutes.hash(view)),view);assert(ids.includes('hub-'+view));}
assert.equal(atlasRoutes.fromHash('#main-content'),null);
assert.equal(atlasRoutes.parent('navigator'),'reviewers');
assert(app.includes("window.addEventListener('hashchange',applyRoute)")&&app.includes("window.addEventListener('popstate',applyRoute)"));
assert(html.includes('id="atlas-breadcrumb"')&&html.indexOf('src="atlas-navigation.js"')<html.indexOf('src="catalog-app.js"'));
const atlasEvidence=require(root+'/evidence-model.js');
assert.equal(atlasEvidence.groups.length,7);assert.equal(atlasEvidence.fields.length,15);assert.equal(atlasEvidence.completeness({}).total,8);
assert.equal(atlasEvidence.completeness({uncertainty:'Unknown'}).documented,0);
assert(atlasEvidence.note({evaluation:'Reassess after implementation'}).includes('Reassess after implementation'));
assert.equal(fs.readFileSync(root+'/EVIDENCE_NOTE_TEMPLATE.txt','utf8').trimEnd(),atlasEvidence.note({}).trimEnd());
const atlasTaskPages={'evidence-guide.html':'Use CEDAR to Inform Curricular Planning &amp; Review','evidence-note.html':'Document the Evidence and Rationale for Curricular Change','design-workbench.html':'Guide Your Department Through Curricular Redesign','unit-profiles.html':"Explore Your Department's Curriculum &amp; Academic Offerings",'requirements.html':'Explore Shared Course Requirements Across Academic Programs','history.html':"Examine How UNM's Curriculum Has Evolved"};
for(const [path,title] of Object.entries(atlasTaskPages)){const page=fs.readFileSync(root+'/'+path,'utf8');assert(page.includes('<h1>'+title+'</h1>'),path);}
assert(html.includes('Identify the Appropriate Curricular Approval Process')&&html.includes('Develop Effective Curricular Proposals in Kuali'));
assert(fs.readFileSync(root+'/unit-profiles.html','utf8').includes('<h2>Identify Programs &amp; Courses Affected by Curricular Changes</h2>'));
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
assert.throws(()=>mapping.validate({...ms,version:2}));
assert.throws(()=>mapping.validate({...ms,cells:{'c999:o1':{stage:'D',artifact:'Example'}}}));
assert.throws(()=>mapping.validate({...ms,courses:[mc,mc]}));
mc.code='=1+1';assert(mapping.csv(ms).includes("\"'=1+1\""));mc.code='EX 101';mc.title='Example, "quoted" title';assert(mapping.csv(ms).includes('"Example, ""quoted"" title"'));
assert.equal(mapping.csv(ms).trim().split('\r\n').length,5);
const mapHtml=fs.readFileSync(root+'/curriculum-map.html','utf8'), mapApp=fs.readFileSync(root+'/curriculum-map.js','utf8');
assert(mapHtml.indexOf('src="curriculum-map-model.js"')<mapHtml.indexOf('src="curriculum-map.js"'));
assert(html.split('href="curriculum-map.html"').length>=3);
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
assert(html.split('href="rotation-feasibility.html"').length>=3);
assert(fs.readFileSync(root+'/design-model.js','utf8').includes('"rotation-feasibility.html"'));
assert(rotationHtml.includes("connect-src 'none'"));
console.log('Rotation feasibility scenarios, unknowns, prerequisite timing, resource capacity, exports and integration checks passed.');
