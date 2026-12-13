/* Named-course intersections and explicitly sourced disciplinary relationships. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasProgramConnectionsModel=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const defaultId='868266ab8d980aa6';
  function create(directory,projection,hierarchy,curated){
    const programs=hierarchy.parents.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.campus.localeCompare(b.campus));
    const byId=new Map(programs.map(p=>[p.id,p]));
    const own=new Map((projection.records||[]).map(([id,indices])=>[id,new Set(indices.map(i=>projection.codes[i]))]));
    const courseSets=new Map(programs.map(p=>[p.id,new Set([...(own.get(p.id)||[]),...hierarchy.childrenOf(p).flatMap(c=>[...(own.get(c.id)||[])])])]));
    function program(id){return byId.get(id)||hierarchy.parentById.get(id);}
    function shared(a,b){const left=courseSets.get(program(a)?.id),right=courseSets.get(program(b)?.id);return left&&right?[...left].filter(code=>right.has(code)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})):[];}
    function viaConcentrations(a,b,codes){return codes.some(code=>!own.get(a)?.has(code)||!own.get(b)?.has(code));}
    function related(id){
      const focus=program(id);if(!focus)return [];
      const result=[],seen=new Set([focus.id]);
      for(const link of curated.links||[]){
        const targetId=link.a===focus.id?link.b:link.b===focus.id?link.a:null,target=byId.get(targetId);
        if(!target||seen.has(target.id))continue;
        const codes=shared(focus.id,target.id);
        result.push({program:target,kind:link.kind,discipline:link.discipline,label:link.label,reason:link.reason,compare:link.compare,sources:link.sources,shared:codes,viaConcentrations:viaConcentrations(focus.id,target.id,codes)});seen.add(target.id);
      }
      const candidates=programs.filter(p=>!seen.has(p.id)&&p.campus===focus.campus&&p.level===focus.level).map(p=>({program:p,shared:shared(focus.id,p.id)})).filter(x=>x.shared.length).sort((a,b)=>b.shared.length-a.shared.length||a.program.name.localeCompare(b.program.name));
      for(const item of candidates){
        if(result.length>=6)break;
        const n=item.shared.length;
        result.push({...item,kind:'course',discipline:'',label:n+' named course'+(n===1?'':'s')+' in common',reason:'Both published program records name '+n+' of the same course code'+(n===1?'':'s')+'. These references can include required courses, choices and concentration options.',compare:'Compare how each course is used, the remaining requirements and any concentration choices. A shared reference does not establish an equivalent degree requirement.',sources:[{title:focus.name+' · official catalog',url:focus.catalog},{title:item.program.name+' · official catalog',url:item.program.catalog}],viaConcentrations:viaConcentrations(focus.id,item.program.id,item.shared)});
      }
      return result.slice(0,6);
    }
    return {defaultId,programs,program,related,shared};
  }
  return {create,defaultId};
});
