const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const sb={window:{}};vm.runInNewContext(fs.readFileSync('history-data.js','utf8'),sb);const d=sb.window.CurriculumHistory;
const {compare,key,filter}=require('../history-app.js');
const a=d.snapshots['2021'],b=d.snapshots['2022'];assert(a&&b);
assert.equal(new Set(a.map(key)).size,a.length);assert.equal(new Set(b.map(key)).size,b.length);
const diff=compare(a,b);assert.equal(diff.filter(r=>r.change==='appeared').length,12);assert.equal(diff.filter(r=>r.change==='absent').length,4);
assert.equal(b.length-a.length,8);assert.equal(filter(a,'','','Geography').filter(r=>r.title==='Geography').length,4);
assert(b.some(r=>r.title==='Health Equity Sciences'&&r.award==='Ph.D.'));assert(!a.some(r=>r.title==='Health Equity Sciences'));
for(const s of d.sources)assert.equal(Object.hasOwn(d.snapshots,String(s.year)),s.status==='extracted');
const html=fs.readFileSync('history-summary.html','utf8'),app=fs.readFileSync('history-app.js','utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);for(const [,id] of app.matchAll(/\$\('([A-Za-z][\w-]*)'\)/g))assert(ids.includes(id),'Missing DOM ID: '+id);
console.log('Historical coverage, matching, filters and DOM checks passed.');

require('./verify-historical-inventory.cjs');
