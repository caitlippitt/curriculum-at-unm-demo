const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const sb={window:{}};vm.runInNewContext(fs.readFileSync('program-directory-data.js','utf8'),sb);const r=sb.window.AtlasProgramDirectory;assert.equal(r.length,978);assert.equal(new Set(r.map(x=>x.id)).size,978);assert.equal(r.filter(x=>x.level==='Concentrations').length,378);assert.equal(r.filter(x=>x.level==='Minors').length,125);assert.equal(new Set(r.map(x=>x.campus)).size,5);for(const x of r){assert(/^[a-f0-9]{16}$/.test(x.id));assert.deepEqual(Object.keys(x).sort(),['award','campus','catalog','department','direct','id','level','name','parent','unit'].sort());assert(new URL(x.catalog).hostname.endsWith('.unm.edu'));}const bs=r.find(x=>x.id==='868266ab8d980aa6');assert.equal(bs.catalog,'https://catalog.unm.edu/#/programs/rJxaQlQci5');assert.equal(bs.level,'Undergraduate degrees');const app=fs.readFileSync('catalog-app.js','utf8'),html=fs.readFileSync('index.html','utf8');assert(!app.includes('data-compare=')&&!html.includes('id="compareView"'));assert(html.includes('id="publicProgram"'));console.log('Published program directory, catalog link, coverage and direct navigation checks passed.');

const H=require('../program-hierarchy.js'),tree=H.build(r);
assert.equal(tree.parents.length,598);
assert.equal(tree.frameworks.length,2);
assert.equal(tree.parentById.size,378);
assert.equal(tree.unmatched.length,0);
assert.equal(tree.parents.length+tree.frameworks.length+tree.parentById.size,r.length);
for(const child of r.filter(H.isConcentration)){const p=tree.parentById.get(child.id);assert(p&&tree.childrenOf(p).some(x=>x.id===child.id));assert(tree.matches(p,child.name));}
assert.equal(tree.parents.filter(x=>x.level==='Undergraduate degrees').length,163);
assert.equal(tree.parents.filter(x=>x.level==='Graduate & professional degrees').length,143);
assert.equal(tree.parents.filter(x=>x.level==='Certificates').length,122);
assert.equal(tree.parents.filter(x=>x.level==='Minors').length,125);
assert.equal(tree.parents.filter(x=>x.level==='Shared-credit & dual-degree pathways').length,45);
assert.equal(tree.filter({level:'Concentrations'}).length,0);
assert.equal(tree.filter({level:'Other catalog records'}).length,0);
const master=r.find(x=>x.name==='Master of Science in Geography');
assert(tree.childrenOf(master).some(c=>c.name==='Geographic Information Science'));
assert(tree.filter({q:'Geographic Information Science'}).some(p=>p.id===master.id));
vm.runInNewContext(fs.readFileSync('history-inventory-data.js','utf8'),sb);
const inv=sb.window.AtlasHistoricalInventory,latest=inv.years['2026'].listings.map(i=>inv.rows[i]);
const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
const key=x=>JSON.stringify([x.campus,norm(x.name),norm(x.parent),H.isConcentration(x),x.direct?new URL(x.catalog).hash.replace(/^#\/programs\//,''):'']);
const oldkey=x=>JSON.stringify([inv.campuses[x[0]],norm(x[2]),norm(x[3]),inv.categories[x[1]]==='Concentration',inv.campuses[x[0]]==='Main + North Campus'?x[4]:'']);
assert.deepEqual(Array.from(r,key).sort(),Array.from(latest,oldkey).sort());
console.log('Parent-only counts, all concentration links, search and current/historical catalog identity consistency passed.');
