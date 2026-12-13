/* Curriculum Atlas: locally authored learning alignment maps, not institutional records. */
(function(root,factory){'use strict';const api=factory(typeof module==='object'&&module.exports?require('./degree-design-model.js'):root.AtlasDegreeDesign);if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasCurriculumMap=api;})(typeof window==='object'?window:globalThis,function(D){
'use strict';
const MAX_COURSES=200,MAX_OUTCOMES=12;
const roles=['Required','Choice or elective','Undecided'],stages=['','I','R','D'];
const stageNames={'':'Not mapped',I:'Introduce',R:'Reinforce',D:'Demonstrate'};
const empty=()=>({version:2,degreeContext:null,unit:'',program:'',edition:'',courses:[],outcomes:[],cells:{}});
const str=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Invalid or excessively long text field.');return v;};
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const key=(c,o)=>c+':'+o;
function validate(raw){
 if(!obj(raw)||![1,2].includes(raw.version)||!Array.isArray(raw.courses)||!Array.isArray(raw.outcomes)||!obj(raw.cells))throw Error('This is not an Atlas curriculum map, version 1 or 2.');
 if(raw.courses.length>MAX_COURSES||raw.outcomes.length>MAX_OUTCOMES)throw Error('The map exceeds the course or outcome limit.');
 const state=empty();if(raw.degreeContext!=null){if(!D)throw Error('Degree-design context model is unavailable.');state.degreeContext=D.validate(raw.degreeContext);}for(const k of ['unit','program','edition'])state[k]=str(raw[k],240);
 const ids=new Set();
 for(const row of raw.courses){if(!obj(row)||!/^c[1-9][0-9]{0,5}$/.test(row.id)||ids.has(row.id)||!roles.includes(row.role))throw Error('Invalid or duplicate course row.');ids.add(row.id);state.courses.push({id:row.id,code:str(row.code,48),title:str(row.title,240),role:row.role,pathway:str(row.pathway,240)});}
 for(const row of raw.outcomes){if(!obj(row)||!/^o[1-9][0-9]{0,5}$/.test(row.id)||ids.has(row.id))throw Error('Invalid or duplicate outcome row.');ids.add(row.id);state.outcomes.push({id:row.id,label:str(row.label,80),statement:str(row.statement,1500)});}
 const cs=new Set(state.courses.map(c=>c.id)),os=new Set(state.outcomes.map(o=>o.id));
 for(const [k,v] of Object.entries(raw.cells)){const [c,o,...rest]=k.split(':');if(rest.length||!cs.has(c)||!os.has(o)||!obj(v)||!stages.includes(v.stage))throw Error('Invalid map cell.');const artifact=str(v.artifact,500);if(v.stage)state.cells[k]={stage:v.stage,artifact:v.stage==='D'?artifact:''};}
 return state;
}
function idFor(rows,prefix){let n=1;const ids=new Set(rows.map(x=>x.id));while(ids.has(prefix+n))n++;return prefix+n;}
function addCourse(s){if(s.courses.length>=MAX_COURSES)throw Error('Course limit reached.');const row={id:idFor(s.courses,'c'),code:'',title:'',role:'Undecided',pathway:''};s.courses.push(row);return row;}
function addOutcome(s){if(s.outcomes.length>=MAX_OUTCOMES)throw Error('Outcome limit reached.');const row={id:idFor(s.outcomes,'o'),label:'SLO '+(s.outcomes.length+1),statement:''};s.outcomes.push(row);return row;}
function remove(s,id){s.courses=s.courses.filter(x=>x.id!==id);s.outcomes=s.outcomes.filter(x=>x.id!==id);for(const k of Object.keys(s.cells))if(k.split(':').includes(id))delete s.cells[k];}
function cell(s,c,o){return s.cells[key(c,o)]||{stage:'',artifact:''};}
function setCell(s,c,o,stage,artifact=''){if(!s.courses.some(x=>x.id===c)||!s.outcomes.some(x=>x.id===o)||!stages.includes(stage))throw Error('Unknown course, outcome or stage.');const k=key(c,o);if(!stage)delete s.cells[k];else s.cells[k]={stage,artifact:stage==='D'?str(artifact,500):''};}
function summarize(s){return s.outcomes.map(o=>{const all={I:0,R:0,D:0},required={I:0,R:0,D:0},optional={I:0,R:0,D:0},unknown={I:0,R:0,D:0};let artifacts=0,requiredArtifacts=0;for(const c of s.courses){const v=cell(s,c.id,o.id);if(!v.stage)continue;all[v.stage]++;const group=c.role==='Required'?required:c.role==='Choice or elective'?optional:unknown;group[v.stage]++;if(v.stage==='D'&&v.artifact.trim()){artifacts++;if(c.role==='Required')requiredArtifacts++;}}return {id:o.id,label:o.label,all,required,optional,unknown,artifacts,requiredArtifacts};});}
function quote(v){let t=String(v??'');if(/^[\s\uFEFF]*[=+\-@]/.test(t)||/^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function csv(s){const v=validate(s);const rows=[['Academic unit','Program or pathway scope','Catalog edition or working version','Course code','Course title','Course role in scope','Course pathway / notes','Outcome label','Outcome statement','Mapping stage','Demonstration evidence']];for(const c of v.courses)for(const o of v.outcomes){const a=cell(v,c.id,o.id);rows.push([v.unit,v.program,v.edition,c.code,c.title,c.role,c.pathway,o.label,o.statement,stageNames[a.stage],a.artifact]);}return rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';}
return {MAX_COURSES,MAX_OUTCOMES,roles,stages,stageNames,empty,validate,addCourse,addOutcome,remove,cell,setCell,summarize,csv};
});
