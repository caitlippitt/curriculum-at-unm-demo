const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const html=fs.readFileSync('workspace/index.html','utf8'),js=fs.readFileSync('workspace/workspace.js','utf8');
for(const name of ['visual-model.js','visual-guidance.js','visual-app.js','bridge.js']){
 const hash='sha256-'+crypto.createHash('sha256').update(fs.readFileSync('workspace/'+name,'utf8').replace(/\r\n?/g,'\n')).digest('base64');assert(html.includes(hash),'Parent CSP lacks the current child script hash: '+name);
}
assert(html.includes('id="selected-program"')&&html.includes('id="selected-catalog"'));
assert(js.includes("window.addEventListener('hashchange',routeProgram)")&&js.includes('selectionPanel()'));
assert(js.includes("a91e99e446768e4276e4fd9d5021bd21563c42408ce66f9267fd6a89131e3a09"));
assert(!html.match(/script-src[^;]*unsafe-inline/));
console.log('Workspace route controls, exact child script authorization and pinned archive checks passed.');

const vm=require('node:vm'),sandbox={window:{}};vm.runInNewContext(fs.readFileSync('program-directory-data.js','utf8'),sandbox);
const ids=new Set(sandbox.window.AtlasProgramDirectory.map(x=>x.id)),seen=new Set();let namedCourses=0,ruleCount=0;
for(const prefix of '0123456789abcdef'){
 const shard=JSON.parse(fs.readFileSync('workspace/public-requirements/'+prefix+'.json','utf8'));assert.equal(shard.schema,1);assert.equal(shard.edition,'2026–2027');
 for(const [id,item] of Object.entries(shard.records)){
  assert(id.startsWith(prefix)&&ids.has(id)&&!seen.has(id));seen.add(id);assert.deepEqual(Object.keys(item).sort(),['credits','groups','parent','unresolved']);assert(item.parent===null||ids.has(item.parent));assert.equal(typeof item.unresolved,'boolean');
  for(const [label,value] of item.credits){assert(['Degree hours','Minimum major hours','Emphasis hours'].includes(label));assert(/^(?:(?:a minimum of|at least) )?\d{1,3}(?:\.\d)?(?:\s*[-–]\s*\d{1,3}(?:\.\d)?)?(?:\s*(?:credits?|credit hours?|hours?))?$|^(?:varies|varies by program of study)$/i.test(value));}
  for(const [label,rows] of item.groups){assert(['Certificate requirements','Concentration requirements','Emphasis rules','Graduation requirements','Minor requirements','Program requirements'].includes(label));for(const row of rows){assert(Number.isInteger(row[0])&&row[0]>=0&&row[0]<=20);assert(['rule','course','note'].includes(row[1]));if(row[1]==='course'){assert.equal(row.length,4);assert(/^[A-Z][A-Z&]{1,14} \d{2,4}[A-Z]{0,3}$/.test(row[2]));assert(/^\d{1,2}(?:\.\d)?(?:\s*[-–]\s*\d{1,2}(?:\.\d)?)?$|^$/.test(row[3]));namedCourses++;}else if(row[1]==='rule'){assert.equal(row.length,3);assert(!/[<>@]/.test(row[2]));ruleCount++;}else assert.equal(row.length,2);}}
 }
}
assert.equal(seen.size,978);assert.equal(namedCourses,11550);assert.equal(ruleCount,7613);
const geo=JSON.parse(fs.readFileSync('workspace/public-requirements/8.json','utf8')).records['868266ab8d980aa6'];
assert(geo.credits.some(r=>r[0]==='Degree hours'&&r[1]==='120'));assert(geo.credits.some(r=>r[0]==='Minimum major hours'&&r[1]==='34'));assert(geo.groups.some(g=>g[1].some(r=>r[2]==='GEOG 1115')));
assert(html.includes('public-requirements.js?v=20261212-4')&&html.includes('id="selected-requirements"'));assert(js.includes('AtlasPublicRequirements.render'));
console.log('All 978 public requirement records, structured rule groups, and Geography credit summary validated.');

const publicViewer=fs.readFileSync('workspace/public-requirements.js','utf8'),visualViewer=fs.readFileSync('workspace/visual-app.js','utf8');assert(!publicViewer.includes("+' cr'")&&!visualViewer.includes("+' cr'"));assert(!publicViewer.includes('structured summary from the December'));assert(fs.readFileSync('index.html','utf8').includes('About program requirements'));

assert(html.includes('workspace.js?v=20261213-connections-1')&&html.includes('../index.html?v=20261212-4'));assert(fs.readFileSync('catalog-app.js','utf8').includes('workspace/?v=20261212-4#program='));
assert(html.includes('id="selected-connections"')&&js.includes("connectionsFor='+encodeURIComponent(r.id)+'#view=collaboration'"),'Selected program has an identity-preserving connections route');

const expectedFields=['Admissions Requirements','Certificate Requirements','Concentration Description','Concentration Required','Concentration Requirements','Degree Hours','Emphasis Hours','Emphasis Rules','Graduation Requirements','Minimum Major Hours','Minor Requirements','Program Description','Requirements'];
const fullSeen=new Set(),full=new Map(),expectedChildren={};let fullFields=0,fullValues=0,fullLines=0,fullMissing=0,fullDescriptions=0;
for(const prefix of '0123456789abcdef'){
 const d=JSON.parse(fs.readFileSync('workspace/public-requirements-full/'+prefix+'.json','utf8'));assert.equal(d.schema,2);assert.equal(d.edition,'2026–2027');assert.deepEqual(d.fieldNames,expectedFields);
 assert(d.lines.every(x=>typeof x==='string'&&!/<(?:script|iframe|object|embed|form|input|svg|img)\b|javascript\s*:/i.test(x)));
 for(const [id,r] of Object.entries(d.records)){assert(id.startsWith(prefix)&&ids.has(id)&&!fullSeen.has(id));fullSeen.add(id);assert.deepEqual(Object.keys(r).sort(),['fields','parent']);assert(r.parent===null||ids.has(r.parent));if(r.parent)(expectedChildren[r.parent]??=[]).push(id);
  const f=new Map();for(const [k,vals] of r.fields){assert(Number.isInteger(k)&&k>=0&&k<13);fullFields++;const v=vals.map(a=>{fullValues++;return a.map(i=>{assert(Number.isInteger(i)&&i>=0&&i<d.lines.length);fullLines++;return d.lines[i];}).join('\n');});f.set(k,[...(f.get(k)||[]),...v]);}
  const has=k=>f.get(k)?.some(x=>x.trim());if(![1,4,7,10,12].some(has))fullMissing++;if([2,11].some(has))fullDescriptions++;full.set(id,f);
 }
}
assert.equal(fullSeen.size,978);assert.equal(fullFields,3695);assert.equal(fullValues,3884);assert.equal(fullLines,30715);assert.equal(fullMissing,23);assert.equal(fullDescriptions,969);
const index=JSON.parse(fs.readFileSync('workspace/public-requirements-full/concentrations.json','utf8'));assert.equal(index.schema,1);const ordered=x=>Object.entries(x).map(([k,v])=>[k,v.slice().sort()]).sort((a,b)=>a[0].localeCompare(b[0]));assert.deepEqual(ordered(index.children),ordered(expectedChildren));assert.equal(Object.values(index.children).flat().length,378);
const geography=full.get('868266ab8d980aa6'),geographyRules=geography.get(12).join('\n');for(const phrase of ['Four upper-division courses from any elective group. One course may be replaced with GEOG 491, GEOG 493, or GEOG 499, with department approval.','Human Geography electives group: Courses numbered in the 360s, 370s, 460s, or 470s','Natural Resources electives group: Courses numbered in the 340s, 350s, 440s, or 450s','Geographic Information Science electives group: Courses numbered in the 320s, 380s, 420s, or 480s','One upper-division course from any one elective group not selected above.','Earn at least 86 credits from the following types of courses:',"all undergraduate students are required to fulfill UNM's General Education Program requirements",'GEOG1115 - Maps and GIScience (3)'])assert(geographyRules.includes(phrase),phrase);
assert(geography.get(11).join('\n').includes('Departmental Honors'));assert(geography.get(0).join('\n').includes('A minimum of 26 credit hours'));assert.equal(geography.get(5)[0],'120');assert.equal(geography.get(9)[0],'34');assert(publicViewer.includes('public-requirements-full/')&&!publicViewer.includes('Additional details in the official catalog.'));console.log('Full catalog field inventory, 378 concentration links and Geography elective language verified.');
