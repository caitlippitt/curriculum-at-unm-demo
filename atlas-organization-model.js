/* Source-backed organizational navigation, independent of curricular evidence. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AtlasOrganization=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const nodeId=(type,...parts)=>type+':'+parts.map(part=>encodeURIComponent(String(part??''))).join('/');
 const text=value=>String(value??'').trim();
 function build(parentRows,metadata={}){
  const nodes=new Map(),rootId='institution:unm',sources=new Map((metadata.sources||[]).map(source=>[source.id,source]));
  const collegeMappings=new Map();
  for(const mapping of metadata.colleges||[]){
   const key=JSON.stringify([mapping.campus,mapping.college]);
   if(collegeMappings.has(key))throw Error('Duplicate college organization mapping: '+mapping.college);
   const divisions=new Map(),assignments=new Map();
   for(const division of mapping.divisions||[]){
    if(!division.id||divisions.has(division.id))throw Error('Duplicate or missing division identity: '+mapping.college);
    divisions.set(division.id,division);
   }
   for(const assignment of mapping.assignments||[]){
    if(!divisions.has(assignment.division))throw Error('Unknown division for '+assignment.department);
    if(assignments.has(assignment.department))throw Error('Duplicate division assignment: '+assignment.department);
    for(const sourceId of assignment.sourceIds||[])if(!sources.has(sourceId))throw Error('Unknown organizational source: '+sourceId);
    assignments.set(assignment.department,assignment);
   }
   collegeMappings.set(key,{...mapping,divisions,assignments});
  }
  function add(type,label,parentId,parts,extra={}){
   const id=nodeId(type,...parts);
   if(nodes.has(id))return nodes.get(id);
   const parent=nodes.get(parentId);
   const node={id,label,type,parentId:parentId||null,childIds:[],rows:[],campus:parent?.campus||'',college:parent?.college||'',division:parent?.division||'',unit:'',mappingStatus:'catalog',sourceIds:[],...extra};
   nodes.set(id,node);if(parent)parent.childIds.push(id);return node;
  }
  const institution={id:rootId,label:'UNM',type:'institution',parentId:null,childIds:[],rows:[],campus:'',college:'',division:'',unit:'',mappingStatus:'catalog',sourceIds:[]};
  nodes.set(rootId,institution);
  const seen=new Set();
  for(const record of parentRows){
   if(!record.id||seen.has(record.id))throw Error('Missing or duplicate program identity in organization: '+record.id);
   seen.add(record.id);
   const campus=text(record.campus)||'Campus not recorded',college=text(record.unit)||'College or school not recorded';
   const campusNode=add('campus',campus,rootId,[campus],{campus});
   // Keep published joint affiliations together. Splitting a compound label
   // would invent ownership and duplicate the same program in comparisons.
   const collegeNode=add('college',college,campusNode.id,[campus,college],{college,joint:college.includes(';')});
   const mapping=collegeMappings.get(JSON.stringify([campus,college]));
   let unitParent=collegeNode;
   const department=text(record.department)||'Unit not recorded';
   let assignment=null;
   if(mapping){
    collegeNode.sourceIds=mapping.sourceIds||[];
    for(const division of mapping.divisions.values())add('division',division.label,collegeNode.id,[campus,college,division.id],{division:division.id,sourceIds:division.sourceIds||mapping.sourceIds||[],mappingStatus:'published',order:[...mapping.divisions.keys()].indexOf(division.id)});
    assignment=mapping.assignments.get(department);
    if(assignment){
     unitParent=nodes.get(nodeId('division',campus,college,assignment.division));
    }else{
     unitParent=add('unassigned','Division not yet confirmed',collegeNode.id,[campus,college],{mappingStatus:'unconfirmed',sourceIds:mapping.sourceIds||[],order:999});
    }
   }
   const unresolved=(mapping?.unresolved||[]).find(item=>item.department===department);
   const unitNode=add('unit',department,unitParent.id,[campus,college,department],{
    unit:department,division:assignment?.division||'',joint:department.includes(';'),
    mappingStatus:mapping?(assignment?(assignment.mappingStatus||'published'):'unconfirmed'):'catalog',
    sourceIds:assignment?.sourceIds||unresolved?.sourceIds||[],basis:assignment?.basis||'',sourceDate:assignment?.sourceDate||unresolved?.sourceDate||'',
    organizationNote:assignment?.note||unresolved?.note||''
   });
   const programNode=add('program',record.name,unitNode.id,[record.id],{record,unit:department,division:unitNode.division,mappingStatus:unitNode.mappingStatus,sourceIds:unitNode.sourceIds});
   let node=programNode;
   while(node){node.rows.push(record);node=nodes.get(node.parentId);}
  }
  const campusOrder=['Main + North Campus','UNM-Gallup','UNM-Los Alamos','UNM-Taos','UNM-Valencia'];
  for(const node of nodes.values())node.childIds.sort((left,right)=>{
   const a=nodes.get(left),b=nodes.get(right);
   if(a.type==='campus'&&b.type==='campus'){
    const ai=campusOrder.indexOf(a.campus),bi=campusOrder.indexOf(b.campus);
    if(ai!==bi)return (ai<0?999:ai)-(bi<0?999:bi);
   }
   if(Number.isFinite(a.order)||Number.isFinite(b.order))return (a.order??999)-(b.order??999)||a.label.localeCompare(b.label);
   return a.label.localeCompare(b.label)||a.id.localeCompare(b.id);
  });
  const get=id=>nodes.get(typeof id==='object'?id?.id:id)||null;
  const children=id=>(get(id)?.childIds||[]).map(child=>nodes.get(child));
  function ancestors(id){const result=[];let node=get(id);while(node){result.unshift(node);node=get(node.parentId);}return result;}
  function find(query={}){
   const type=query.programId?'program':query.unit?'unit':query.division?'division':query.college?'college':query.campus?'campus':'institution';
   return [...nodes.values()].find(node=>node.type===type&&(!query.campus||node.campus===query.campus)&&(!query.college||node.college===query.college)&&(!query.division||node.division===query.division||node.label===query.division)&&(!query.unit||node.unit===query.unit)&&(!query.programId||node.record?.id===query.programId))||null;
  }
  return {rootId,nodes,sources,metadata,get,children,ancestors,find};
 }
 function evidenceGroups(tree,ids,projection,analysis,options={}){
  const indices=new Map((projection.codes||[]).map((code,index)=>[code,index])),profiles=new Map();
  return [...new Set(ids.map(item=>typeof item==='object'?item.id:item))].map(id=>{
   const node=tree.get(id);if(!node)throw Error('Unknown organization node: '+id);
   const group={key:node.id,nodeId:node.id,label:node.label,type:node.type,n:node.rows.length,withRefs:0,codes:new Map(),node};
   for(const record of node.rows){
    if(!profiles.has(record.id)){
     const profile=analysis.profile(record.id,{includeGeneralEducation:Boolean(options.includeGeneralEducation)});
     const courses=profile?.courses instanceof Map?[...profile.courses.values()]:(profile?.courses||[]);
     profiles.set(record.id,courses.filter(course=>indices.has(course.code)));
    }
    const courses=profiles.get(record.id);if(courses.length)group.withRefs++;
    const seen=new Set();
    for(const course of courses){
     const index=indices.get(course.code);if(seen.has(index))continue;seen.add(index);
     if(!group.codes.has(index))group.codes.set(index,[]);
     group.codes.get(index).push({r:record,course,concentrationOnly:Boolean(course.concentrationDependent),required:Boolean(course.requiredInScope)});
    }
   }
   return group;
  });
 }
 return {build,evidenceGroups,nodeId};
});
