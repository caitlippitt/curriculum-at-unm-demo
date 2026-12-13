const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),M=require('../atlas-visual-model.js'),H=require('../program-hierarchy.js');
const ctx={window:{}};for(const file of ['program-directory-data.js','history-inventory-data.js','atlas-connections-data.js'])vm.runInNewContext(fs.readFileSync(file,'utf8'),ctx);
const h=H.build(ctx.window.AtlasProgramDirectory),rows=h.parents,d=ctx.window.AtlasHistoricalInventory,p=ctx.window.AtlasVisualCourseReferences;
assert.equal(rows.length,598);assert.equal(h.parentById.size,378);assert.equal(p.records.length,978);assert.equal(p.codes.length,3993);
require('node:child_process').execFileSync(process.execPath,['scripts/build-visual-connections.cjs','--check'],{stdio:'inherit'});
assert.deepEqual(M.categoryCounts(rows).map(x=>x.n),[163,143,125,122,45]);
assert.deepEqual(M.campusComposition(rows).map(x=>x.n),[459,40,27,32,40]);
for(const scope of ['',...M.campuses]){
 const r=rows.filter(x=>!scope||x.campus===scope),rects=M.treemap(M.categoryCounts(r));
 assert(Math.abs(rects.reduce((s,x)=>s+x.w*x.h,0)-10000)<.00001);
 for(const x of rects){assert(Math.abs(x.w*x.h/10000-x.n/r.length)<.0000001);assert(x.x>=0&&x.y>=0&&x.x+x.w<=100.000001&&x.y+x.h<=100.000001);}
 assert.equal(M.historicalSeries(d,scope).at(-1).n,r.length);
 assert.equal(M.historicalSeries(d,scope).at(-1).n,M.categoryCounts(r).reduce((s,x)=>s+x.n,0));
 for(const c of M.categories)assert.equal(M.historicalSeries(d,scope,c.key).at(-1).n,r.filter(x=>x.level===c.key).length);
 const groups=M.connectionAreas(r,h,p,scope);for(const g of groups)for(const [code,rs] of g.codes){assert(Number.isInteger(code)&&code>=0&&code<p.codes.length);assert.equal(new Set(rs.map(x=>x.r.id)).size,rs.length);assert(rs.every(x=>H.isOffering(x.r)));}
 if(groups.length>1){const [a,b]=groups;const k=M.sharedCodes(a,b);assert(k.every(c=>a.codes.has(c)&&b.codes.has(c)));assert.equal(new Set(k).size,k.length);assert.equal(k.length,M.sharedCodes(b,a).length);}
}
assert.deepEqual(M.historicalSeries(d).map(x=>x.n),[585,594,593,598]);
assert.deepEqual(M.pathwayGroups(rows).map(x=>x.records.length),[27,18]);
console.log('Interactive visual models: proportional area, all campus and category totals, historical parity, named-course evidence and pathway counts passed.');
