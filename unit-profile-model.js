/* Current unit profiles: preserve source identities, scope and evidence semantics. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasUnitProfileModel=api;})(typeof window==='object'?window:globalThis,function profileModel(){
 'use strict';
 const key=(kind,campus,group='',dept='')=>JSON.stringify([kind,campus,group,dept]);
 const split=s=>String(s??'').split(';').map(x=>x.trim()).filter(Boolean);
 const fold=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const codeText=s=>String(s??'').trim().toUpperCase().replace(/\s+/g,' ');
 const sorted=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y));
 function scopes(parents){
  const by=new Map();
  function add(kind,r,group='',dept=''){
   const k=key(kind,r.campus,group,dept);
   if(!by.has(k))by.set(k,{key:k,kind,campus:r.campus,group,department:dept,label:dept||group||r.campus,rows:[]});
   by.get(k).rows.push(r);
  }
  for(const r of parents){add('campus',r);add('group',r,r.unit);if(r.department)add('department',r,r.unit,r.department);}
  return [...by.values()].sort((a,b)=>a.label.localeCompare(b.label)||a.campus.localeCompare(b.campus)||a.group.localeCompare(b.group));
 }
 function index(hierarchy,projection){
  const raw=new Map(projection.records), codes=projection.codes, byParent=new Map();
  for(const r of hierarchy.parents){
   const direct=new Set(raw.get(r.id)||[]),children=hierarchy.childrenOf(r).map(record=>({record,refs:new Set(raw.get(record.id)||[])}));
   const all=new Set([...direct,...children.flatMap(c=>[...c.refs])]);
   byParent.set(r.id,{record:r,direct,children,all});
  }
  const named=new Map(codes.map((code,i)=>[codeText(code),i]));
  return {codes,raw,byParent,named};
 }
 function combined(rows,i){return new Set(rows.flatMap(r=>[...(i.byParent.get(r.id)?.all||[])]));}
 function hits(rows,i,code){return rows.flatMap(r=>{const e=i.byParent.get(r.id);return e?.all.has(code)?[{record:r,direct:e.direct.has(code),children:e.children.filter(c=>c.refs.has(code)).map(c=>c.record)}]:[];});}
 function summary(scope,i){const rows=scope.rows;return {parents:rows.length,children:rows.reduce((s,r)=>s+(i.byParent.get(r.id)?.children.length||0),0),codes:combined(rows,i).size,covered:rows.filter(r=>i.byParent.get(r.id)?.all.size).length,mapped:rows.filter(r=>r.department).length};}
 function filter(rows,hierarchy,level='',query=''){const q=fold(query);return rows.filter(r=>(!level||r.level===level)&&(!q||hierarchy.matches(r,query)));}
 function rankedCodes(rows,i,q=''){const term=codeText(q);const counts=new Map();for(const r of rows)for(const c of i.byParent.get(r.id)?.all||[])counts.set(c,(counts.get(c)||0)+1);return [...counts].filter(([c])=>!term||codeText(i.codes[c]).includes(term)).sort((a,b)=>b[1]-a[1]||i.codes[a[0]].localeCompare(i.codes[b[0]])).map(([id,n])=>({id,n,code:i.codes[id]}));}
 function peers(scope,parents,i){
  const selected=new Set(scope.rows.map(r=>r.id)),own=combined(scope.rows,i),groups=new Map();
  for(const r of parents){
   if(selected.has(r.id))continue;
   const kind=scope.kind==='campus'?'campus':scope.kind==='group'||!r.department?'group':'department';
   const group=kind==='campus'?'':r.unit,dept=kind==='department'?r.department:'';
   const k=key(kind,r.campus,group,dept);
   if(!groups.has(k))groups.set(k,{key:k,kind,campus:r.campus,group,department:dept,label:dept||group||r.campus,rows:[]});
   groups.get(k).rows.push(r);
  }
  return [...groups.values()].map(g=>{const ref=combined(g.rows,i);return {...g,shared:[...own].filter(c=>ref.has(c)).sort((a,b)=>i.codes[a].localeCompare(i.codes[b]))};}).filter(g=>g.shared.length).sort((a,b)=>b.shared.length-a.shared.length||a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
 }
 function pathways(scope,parents){const own=scope.rows.filter(r=>r.level==='Shared-credit & dual-degree pathways');const ids=new Set(own.map(r=>r.id));const related=scope.kind==='campus'?[]:parents.filter(r=>r.campus===scope.campus&&r.level==='Shared-credit & dual-degree pathways'&&!ids.has(r.id)&&(scope.kind==='department'?split(r.department).includes(scope.department):split(r.unit).includes(scope.group)));return {own,related};}
 // Direct catalog IDs only; no title-based attribution to a historical department.
 function cohort(scope,data,visual){
  if(scope.kind==='campus')return {type:'campus',denominator:null,series:visual.historicalSeries(data,scope.campus).map(r=>({...r,records:[]}))};
  const eligible=scope.rows.filter(r=>r.direct&&r.catalog.includes('#/programs/'));
  const ids=new Map();for(const r of eligible){const k=r.catalog.split('#/programs/')[1];if(!ids.has(k))ids.set(k,[]);ids.get(k).push(r);}
  const unique=eligible.filter(r=>ids.get(r.catalog.split('#/programs/')[1]).length===1);
  const exact=new Map(unique.map(r=>[r.catalog.split('#/programs/')[1],r]));
  const series=Object.keys(data.years).sort().map(year=>{
   const seen=new Map();for(const j of data.years[year].listings){const row=data.rows[j],r=exact.get(row[4]);if(!r||data.campuses[row[0]]!==scope.campus||!visual.historicalCategory(data.categories[row[1]]))continue;if(!seen.has(row[4]))seen.set(row[4],[]);seen.get(row[4]).push(row);}
   const records=[...seen].filter(([,a])=>a.length===1).map(([id,a])=>({current:exact.get(id),historicalTitle:a[0][2],historicalCategory:data.categories[a[0][1]]})).sort((a,b)=>a.current.name.localeCompare(b.current.name));
   return {year,label:year+'–'+String(Number(year)+1).slice(-2),n:records.length,records};
  });
  return {type:'cohort',denominator:unique.length,series};
 }
 return {key,scopes,index,combined,hits,summary,filter,rankedCodes,peers,pathways,cohort,codeText};
});
