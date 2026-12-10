const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),M=require('../requirements-model.js');
const s={window:{}};vm.runInNewContext(fs.readFileSync('requirements-data.js','utf8'),s);const d=s.window.CurriculumRequirements,r=d.records,get=id=>r.find(x=>x.id===id);
assert.equal(r.length,11);assert.equal(M.byYear(r,2022).length,9);assert.equal(M.byYear(r,2021).length,2);
for(const p of r){assert(d.sources[p.source]);assert.equal(new Set(p.required).size,p.required.length);for(const c of p.required)assert(/^[A-Z]+ \d{3,4}[A-Z]*$/.test(c));assert(p.other.length);}
const g=M.compare(get('geog-ba-22'),get('geog-bs-22'));assert.equal(g.shared.length,7);assert.equal(g.aShare,1);assert.equal(g.bShare,7/9);assert.equal(g.jaccard,7/9);
const e=M.compare(get('eps-bs-22'),get('envs-bs-22'));assert.equal(e.shared.length,10);assert.equal(e.a,17);assert.equal(e.b,17);
assert(!get('epd-ba-22').required.includes('MATH 1350'));assert(!get('epd-ba-22').required.includes('CRP 482'));assert(!get('geog-minor-22').required.includes('GEOG 381L'));
const y=M.compare(get('geog-ba-21'),get('geog-ba-22'));assert.equal(y.shared.length,6);assert(y.onlyA.includes('GEOG 471'));assert(y.onlyB.includes('GEOG 419'));
const html=fs.readFileSync('requirements.html','utf8'),app=fs.readFileSync('requirements-app.js','utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);for(const [,id] of app.matchAll(/\$\('([A-Za-z][\w-]*)'\)/g))assert(ids.includes(id),'Missing DOM ID: '+id);
console.log('Historical course requirement, choice exclusion, comparison, source and DOM checks passed.');
