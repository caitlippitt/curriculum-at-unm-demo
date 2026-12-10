const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.cwd(), html=fs.readFileSync(root+'/index.html','utf8'), code=fs.readFileSync(root+'/catalog-data.js','utf8'), app=fs.readFileSync(root+'/catalog-app.js','utf8');
const sandbox={window:{}};vm.runInNewContext(code,sandbox,{timeout:2000});const d=sandbox.window.CurriculumCatalog;
assert(d.records.length>200);assert.equal(new Set(d.records.map(r=>r.id)).size,d.records.length);
assert.equal(new Set(d.records.map(r=>r.campus)).size,5);
assert(d.records.some(r=>r.name==='Geography'&&r.award==='BA'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='BS'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='MS'));assert(d.records.some(r=>r.name==='Geography'&&r.award==='PhD'));
for(const r of d.records){assert(r.name&&r.award&&r.level&&r.campus&&r.unit);assert(d.sources[r.source]);assert(r.id.startsWith('public-listing-'));assert(!('student_count' in r)&&!('status' in r));const u=new URL(d.sources[r.source][1]);assert(u.protocol==='https:'&&(/(^|\.)unm\.edu$/).test(u.hostname));if(r.departmentSource)assert(d.sources[r.departmentSource]);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
for(const [,id] of app.matchAll(/\$\('([A-Za-z][\w-]*)'\)/g))assert(ids.includes(id), 'Missing DOM ID: '+id);
assert(!/const fullPacked=|demo-family-|fictional milestones|working group|project confirmation|Academic Council/i.test(html+app+code));
assert(html.includes('Fred Gibbs'));assert(html.includes('Content-Security-Policy'));assert(!/<input[^>]+type="file"/i.test(html));
console.log('Public source, disclosure and DOM checks passed: '+d.records.length+' published listings.');
