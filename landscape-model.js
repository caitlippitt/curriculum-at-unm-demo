/* Transparent, title-based exploratory classification. Not CIP or course overlap. */
(function(root){
'use strict';
const TOPICS=[
 {id:'earth',label:'Earth, environment & sustainability',terms:['earth','planetary','environment','environmental','ecology','sustainability','water resources','geology','geoscience','atmospheric']},
 {id:'spatial',label:'Spatial science, planning & built environment',terms:['geography','geographic','gis','giscience','geospatial','spatial','architecture','regional planning','urban','construction','landscape']},
 {id:'data',label:'Data, computing & information',terms:['data','analytics','computer','computational','computing','statistics','artificial intelligence','ai','cybersecurity','information technology','information science','information systems','informatics','game design','information and learning sciences']},
 {id:'life',label:'Biological & life sciences',terms:['biology','biological','biochemistry','biomedical','biotechnology','ecology','genetics','nanoscience']},
 {id:'physical',label:'Physical sciences & mathematics',terms:['physics','astrophysics','astronomy','chemistry','chemical biology','mathematics','statistics','quantum','optical science','earth and planetary sciences']},
 {id:'eng',label:'Engineering & applied technology',terms:['engineering','technology','manufacturing','automotive','welding','electrical trades','plumbing','hvacr','nuclear','3d printing']},
 {id:'health',label:'Health, medicine & human performance',terms:['health','medicine','medical','nursing','dental','pharmacy','pharmaceutical','radiologic','therapy','clinical','anesthesia','physician','exercise','athletic','nutrition','speech language pathology','communication sciences and disorders','emergency medical','massage']},
 {id:'edu',label:'Education & human development',terms:['education','educational','teaching','teacher','learning','curriculum','instruction','counseling','family and child','childhood','literacy','behavior analysis','sports administration']},
 {id:'soc',label:'Society, culture & identity',terms:['anthropology','archaeology','sociology','social','cultural','culture','africana','american studies','chicana','chicano','native american','indigenous','gender','sexuality','latin american','international studies','asian studies','medieval','borderland','human values']},
 {id:'gov',label:'Public policy, law & security',terms:['policy','political','law','legal','criminal justice','criminology','public administration','security','public health','peace','governance','leadership','human services']},
 {id:'biz',label:'Business, management & economics',terms:['business','economics','accounting','finance','marketing','management','entrepreneurship','leadership','markets','administration']},
 {id:'lang',label:'Languages, communication & writing',terms:['language','languages','linguistics','communication','journalism','writing','literature','english','french','german','spanish','portuguese','russian','arabic','chinese','japanese','latin','greek','navajo','interpreting','literacy']},
 {id:'arts',label:'Arts, design & creative practice',terms:['art','arts','music','dance','theatre','theater','film','design','photography','ceramics','printmaking','painting','drawing','sculpture','creative writing','performance','culinary','museum']},
 {id:'human',label:'History, philosophy & humanities',terms:['history','historical','philosophy','religious','religion','classical','classics','humanities','liberal arts','medieval','ethics','ethical']}
];
const norm=v=>String(v??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
function classify(title){const s=' '+norm(title)+' ';return TOPICS.map(t=>({id:t.id,label:t.label,terms:t.terms.filter(term=>s.includes(' '+norm(term)+' '))})).filter(t=>t.terms.length);}
function entityKey(r,mode){return mode==='department'?(r.department?JSON.stringify([r.campus,r.unit,r.department]):null):JSON.stringify([r.campus,r.unit]);}
function unitLabel(r,mode){return mode==='department'?r.department:r.unit;}
function filterRows(rows,f={}){return rows.filter(r=>(!f.campus||r.campus===f.campus)&&(!f.unit||r.unit===f.unit)&&(!f.level||r.level===f.level)&&norm(f.q).split(' ').filter(Boolean).every(w=>norm([r.name,r.award,r.unit,r.department,r.campus].join(' ')).includes(w)));}
function entities(rows,mode){const m=new Map();for(const r of rows){const key=entityKey(r,mode);if(key===null)continue;if(!m.has(key))m.set(key,{key,label:unitLabel(r,mode),unit:r.unit,campus:r.campus,rows:[]});m.get(key).rows.push(r);}return [...m.values()].sort((a,b)=>a.label.localeCompare(b.label)||a.campus.localeCompare(b.campus)||a.unit.localeCompare(b.unit));}
function groupCounts(rows,field){const m=new Map();for(const r of rows)m.set(r[field],(m.get(r[field])||0)+1);return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
function topicRows(rows,topic){return rows.filter(r=>classify(r.name).some(t=>t.id===topic));}
function topicSummary(rows){return TOPICS.map(t=>({...t,count:topicRows(rows,t.id).length}));}
function compare(a,b){const x=new Map(topicSummary(a).map(t=>[t.id,t.count])),y=new Map(topicSummary(b).map(t=>[t.id,t.count]));const names=new Set(a.map(r=>norm(r.name)));const sharedTitles=[...new Set(b.map(r=>norm(r.name)).filter(n=>names.has(n)))].sort();return {sharedTopics:TOPICS.map(t=>({...t,a:x.get(t.id),b:y.get(t.id)})).filter(t=>t.a>0&&t.b>0),sharedTitles};}
// Denominator is every published listing in the unit's selected scope, including unmatched titles.
function compareTopicComposition(a,b,{includeAll=false}={}){
 const left=topicSummary(a),right=topicSummary(b);
 return left.map((t,i)=>({id:t.id,label:t.label,a:t.count,b:right[i].count,totalA:a.length,totalB:b.length,shareA:a.length?t.count/a.length:null,shareB:b.length?right[i].count/b.length:null}))
  .filter(t=>includeAll?t.a>0||t.b>0:t.a>0&&t.b>0);
}
const api={TOPICS,norm,classify,entityKey,filterRows,entities,groupCounts,topicRows,topicSummary,compare,compareTopicComposition};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CurriculumLandscape=api;
})(typeof window==='undefined'?globalThis:window);
