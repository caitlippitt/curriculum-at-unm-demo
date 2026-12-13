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
assert(html.includes('public-requirements.js?v=20261212-3')&&html.includes('id="selected-requirements"'));assert(js.includes('AtlasPublicRequirements.render'));
console.log('All 978 public requirement records, structured rule groups, and Geography credit summary validated.');

const publicViewer=fs.readFileSync('workspace/public-requirements.js','utf8'),visualViewer=fs.readFileSync('workspace/visual-app.js','utf8');assert(!publicViewer.includes("+' cr'")&&!visualViewer.includes("+' cr'"));assert(!publicViewer.includes('structured summary from the December'));assert(fs.readFileSync('index.html','utf8').includes('About program requirements'));

assert(html.includes('workspace.js?v=20261212-3')&&html.includes('../index.html?v=20261212-3'));assert(fs.readFileSync('catalog-app.js','utf8').includes('workspace/?v=20261212-3#program='));
