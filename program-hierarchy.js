/* Published catalog hierarchy: concentrations are children, not credentials. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasProgramHierarchy=api;})(typeof window==='object'?window:globalThis,function hierarchyFactory(){
  'use strict';
  const campusLabel=value=>/^Main\s*(?:\+|and|&)\s*North(?:\s+Campus)?$|^Main Campus$/i.test(String(value??''))?'Albuquerque':String(value??'');
  const normalize=s=>String(s??'').replace(/\s+/g,' ').trim().toLowerCase();
  const isConcentration=r=>r.level==='Concentrations';
  const isFramework=r=>r.level==='Other catalog records';
  const isOffering=r=>!isConcentration(r)&&!isFramework(r);
  const order=['Undergraduate degrees','Graduate & professional degrees','Minors','Certificates','Shared-credit & dual-degree pathways'];
  function build(records){
    const parents=records.filter(isOffering),frameworks=records.filter(isFramework),children=new Map(),parentById=new Map(),unmatched=[];
    const index=new Map();
    for(const r of [...parents,...frameworks]){
      const key=JSON.stringify([r.campus,normalize(r.name)]);
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(r);
    }
    for(const r of records.filter(isConcentration)){
      const candidates=index.get(JSON.stringify([r.campus,normalize(r.parent)]))||[];
      const exact=candidates.filter(p=>p.catalog===r.catalog);
      const matches=exact.length===1?exact:candidates;
      if(matches.length!==1){unmatched.push(r);continue;}
      const parent=matches[0];parentById.set(r.id,parent);
      if(!children.has(parent.id))children.set(parent.id,[]);
      children.get(parent.id).push(r);
    }
    for(const list of children.values())list.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
    const childrenOf=r=>children.get(r.id)||[];
    const searchText=r=>[r.name,r.award,r.level,r.campus,campusLabel(r.campus),r.unit,r.department,r.parent].join(' ');
    const fold=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
    function matches(r,query){
      const words=fold(query).split(' ').filter(Boolean);
      return [r,...childrenOf(r)].some(x=>words.every(w=>fold(searchText(x)+' '+(x===r?'':searchText(r))).includes(w)));
    }
    function filter(f={}){
      return parents.filter(r=>(!f.campus||r.campus===f.campus)&&(!f.unit||r.unit===f.unit)&&(!f.department||r.department===f.department)&&(!f.level||r.level===f.level)&&matches(r,f.q));
    }
    return {parents,frameworks,children,parentById,unmatched,childrenOf,matches,filter};
  }
  return {build,isOffering,isConcentration,isFramework,order,campusLabel};
});
