/* Data-backed visual models. All offerings are parent records; shared references are not mandatory-course determinations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasVisualModel=api;})(typeof window==='object'?window:globalThis,function visualModel(){
 'use strict';
 const categories=[
  {key:'Undergraduate degrees',short:'Undergraduate',color:'#17645f',ink:'#fff'},
  {key:'Graduate & professional degrees',short:'Graduate & professional',color:'#397e78',ink:'#fff'},
  {key:'Minors',short:'Minors',color:'#a4c8be',ink:'#163b37'},
  {key:'Certificates',short:'Certificates',color:'#e5c98d',ink:'#3b2f17'},
  {key:'Shared-credit & dual-degree pathways',short:'Shared & dual pathways',color:'#677d8c',ink:'#fff'}];
 const campuses=['Main + North Campus','UNM-Gallup','UNM-Los Alamos','UNM-Taos','UNM-Valencia'];
 const count=(a,key)=>{const m=new Map();for(const r of a){const k=key(r);m.set(k,(m.get(k)||0)+1);}return m;};
 const area=r=>r.unit.includes(';')?'Cross-unit affiliations':r.unit;
 const shortArea=s=>s.replace(/^College of /,'').replace(/^School of /,'').replace(/^The James and Gail Ellis School of Business Leadership$/,'Ellis Business').replace(/^Interdepartmental Shared Credit and Dual Degrees$/,'Shared-credit and dual-degree programs').replace(/^University Libraries & Learning Sciences$/,'Libraries & learning sciences').replace(/^Main \+ North Campus$/,'Albuquerque').replace(/^UNM-/,'');
 function categoryCounts(rows){const counts=count(rows,r=>r.level);return categories.map(c=>({...c,n:counts.get(c.key)||0}));}
 function campusComposition(rows){return campuses.map(campus=>{const scoped=rows.filter(r=>r.campus===campus);return {campus,n:scoped.length,parts:categoryCounts(scoped)};});}
 function portfolioComposition(rows){
  const groups=new Map();
  for(const row of rows){const key=JSON.stringify([row.campus,row.unit]);if(!groups.has(key))groups.set(key,{key,campus:row.campus,unit:row.unit,rows:[]});groups.get(key).rows.push(row);}
  return [...groups.values()].map(group=>({...group,n:group.rows.length,parts:categoryCounts(group.rows)})).sort((a,b)=>b.n-a.n||a.unit.localeCompare(b.unit)||a.campus.localeCompare(b.campus));
 }
 // Recursive balanced partition: each rectangle's area is proportional to its weight.
 function treemap(items,width=1000,height=540){const sorted=items.filter(x=>x.n>0).slice().sort((a,b)=>b.n-a.n||a.key.localeCompare(b.key)),result=[];
  function split(a,x,y,w,h){if(!a.length)return;const total=a.reduce((s,r)=>s+r.n,0);if(a.length===1){result.push({...a[0],x:x/width*100,y:y/height*100,w:w/width*100,h:h/height*100});return;}let left=a[0].n,i=1;while(i<a.length-1&&Math.abs(total/2-(left+a[i].n))<Math.abs(total/2-left)){left+=a[i].n;i++;}const f=left/total;if(w>=h){split(a.slice(0,i),x,y,w*f,h);split(a.slice(i),x+w*f,y,w*(1-f),h);}else{split(a.slice(0,i),x,y,w,h*f);split(a.slice(i),x,y+h*f,w,h*(1-f));}}
  split(sorted,0,0,width,height);return result;
 }
 function historicalCategory(c){if(c==='Associate degree'||c==='Bachelor’s degree')return categories[0].key;if(c==='Graduate/professional degree'||c==='Education specialist')return categories[1].key;if(c.includes('minor'))return categories[2].key;if(c.includes('certificate'))return categories[3].key;if(c.includes('pathway'))return categories[4].key;return null;}
 function historicalSeries(d,campus='',metric='all'){return Object.keys(d.years).sort().map(y=>{const selected=d.years[y].listings.map(i=>d.rows[i]).filter(r=>!campus||d.campuses[r[0]]===campus).filter(r=>{const k=historicalCategory(d.categories[r[1]]);return k&&(metric==='all'||k===metric);});return {year:y,label:y+'–'+String(Number(y)+1).slice(-2),n:selected.length};});}
 // College histories use the currently recorded affiliation and exact unique direct catalog IDs.
 const affiliations=r=>[...new Set(String(r.unit||'').split(';').map(s=>s.trim()).filter(Boolean))];
 function collegeNames(rows){return [...new Set(rows.filter(r=>r.campus==='Main + North Campus').flatMap(affiliations))].filter(s=>/\b(?:College|School)\b/.test(s)).sort((a,b)=>a.localeCompare(b));}
 function collegeHistory(d,parents,college,metric='all'){
  const main=parents.filter(r=>r.campus==='Main + North Campus');
  const scope=main.filter(r=>affiliations(r).includes(college));
  const directId=r=>r.direct&&String(r.catalog).includes('#/programs/')?String(r.catalog).split('#/programs/')[1]:null;
  const multiplicity=count(main.filter(directId),directId);
  const ids=new Set(scope.filter(r=>directId(r)&&multiplicity.get(directId(r))===1).map(directId));
  const ci=d.campuses.indexOf('Main + North Campus');
  const series=Object.keys(d.years).sort().map(y=>{
   const seen=new Map();
   for(const j of d.years[y].listings){const r=d.rows[j];if(r[0]!==ci||!ids.has(r[4])||!historicalCategory(d.categories[r[1]]))continue;if(!seen.has(r[4]))seen.set(r[4],[]);seen.get(r[4]).push(r);}
   const n=[...seen.values()].filter(a=>a.length===1&&(metric==='all'||historicalCategory(d.categories[a[0][1]])===metric)).length;
   return {year:y,label:y+'–'+String(Number(y)+1).slice(-2),n:ids.size?n:null};
  });
  return {series,matchedIds:ids.size,currentOfferings:scope.length};
 }
 function connectionDepartments(rows,hierarchy,projection,college){
  // A compound affiliation/department string does not identify which department belongs to which college.
  const scoped=rows.filter(r=>r.campus==='Main + North Campus'&&r.unit===college&&r.department&&!r.department.includes(';'));
  return connectionAreas(scoped,hierarchy,projection,'Main + North Campus',r=>r.department);
 }
 function connectionAreas(rows,hierarchy,projection,campus='',groupKey=null){
  const refs=new Map(projection.records),groups=new Map();
  const useDepartments=!!campus&&campus!=='Main + North Campus'&&new Set(rows.map(r=>r.department).filter(Boolean)).size>1;
  for(const r of rows){const key=groupKey?groupKey(r):useDepartments?(r.department||'Academic unit not recorded'):area(r);if(!groups.has(key))groups.set(key,{key,n:0,withRefs:0,codes:new Map()});const g=groups.get(key);g.n++;const own=new Set(refs.get(r.id)||[]),combined=new Set(own);for(const child of hierarchy.childrenOf(r))for(const code of refs.get(child.id)||[])combined.add(code);if(combined.size)g.withRefs++;for(const code of combined){if(!g.codes.has(code))g.codes.set(code,[]);g.codes.get(code).push({r,concentrationOnly:!own.has(code)});}}
  return [...groups.values()].filter(g=>g.withRefs>0).sort((a,b)=>b.withRefs-a.withRefs||a.key.localeCompare(b.key));
 }
 function sharedCodes(a,b){if(!a||!b||a.key===b.key)return [];return [...a.codes.keys()].filter(k=>b.codes.has(k)).sort((x,y)=>(a.codes.get(y).length+b.codes.get(y).length)-(a.codes.get(x).length+b.codes.get(x).length)||x-y);}
 // The institutional matrix uses the same role-sensitive profiles as the
 // program explorer. A required code in a unit means at least one program,
 // never that the entire unit requires the course.
 function connectionEvidenceAreas(rows,projection,analysis,options={}){
  const scoped=rows.filter(r=>(!options.campus||r.campus===options.campus)&&(!options.college||(r.unit===options.college&&r.department&&!r.department.includes(';'))));
  const indices=new Map(projection.codes.map((code,i)=>[code,i])),groups=new Map();
  const departments=Boolean(options.college)||(options.campus&&options.campus!=='Main + North Campus');
  for(const r of scoped){
   const label=departments?(r.department||r.unit):area(r);
   const key=(!options.campus?String(r.campus)+' · ':'')+label+(departments&&!options.college&&r.department?' · '+r.unit:'');
   if(!groups.has(key))groups.set(key,{key,n:0,withRefs:0,codes:new Map()});
   const group=groups.get(key);group.n++;
   const profile=analysis.profile(r.id,{includeGeneralEducation:Boolean(options.includeGeneralEducation)}),courses=profile?.courses instanceof Map?[...profile.courses.values()]:(profile?.courses||[]);
   if(courses.length)group.withRefs++;
   for(const course of courses){const index=indices.get(course.code);if(index===undefined)continue;if(!group.codes.has(index))group.codes.set(index,[]);group.codes.get(index).push({r,course,concentrationOnly:Boolean(course.concentrationDependent),required:Boolean(course.requiredInScope)});}
  }
  return [...groups.values()].filter(g=>g.withRefs>0).sort((a,b)=>b.withRefs-a.withRefs||a.key.localeCompare(b.key));
 }
 function connectionRole(a,b,code){
  const left=a?.codes.get(code)||[],right=b?.codes.get(code)||[];if(!left.length||!right.length)return '';
  const required=refs=>refs.some(ref=>ref.required),optional=refs=>refs.some(ref=>['choice','elective'].includes(ref.course?.role)&&!ref.concentrationOnly);
  if(required(left)&&required(right))return 'required';
  const known=refs=>{const direct=refs.filter(ref=>!ref.concentrationOnly),relevant=direct.length?direct:refs;return relevant.some(ref=>ref.required||['required','choice','elective'].includes(ref.course?.role));};
  if(!known(left)||!known(right))return 'unresolved';
  if(left.every(ref=>ref.concentrationOnly)||right.every(ref=>ref.concentrationOnly))return 'concentration';
  if((required(left)&&optional(right))||(required(right)&&optional(left)))return 'requiredOptional';
  if(optional(left)&&optional(right))return 'optional';
  return 'unresolved';
 }
 function sharedRoleCodes(a,b,role='all'){return sharedCodes(a,b).filter(code=>role==='all'||connectionRole(a,b,code)===role);}
 function pathwayGroups(rows){const pathways=rows.filter(r=>r.level===categories[4].key);return [{key:'shared',label:'Shared-credit pathways',records:pathways.filter(r=>r.award==='Shared Credit')},{key:'dual',label:'Dual-degree pathways',records:pathways.filter(r=>r.award==='Dual Degree')}];}
 return {categories,campuses,categoryCounts,campusComposition,portfolioComposition,count,area,shortArea,treemap,historicalCategory,historicalSeries,collegeNames,collegeHistory,connectionDepartments,connectionAreas,sharedCodes,connectionEvidenceAreas,connectionRole,sharedRoleCodes,pathwayGroups};
});
