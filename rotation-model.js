/* Curriculum Atlas: scenario-based rotation and resource checks. No institutional data. */
(function(root,factory){'use strict';const api=factory(typeof module==='object'&&module.exports?require('./degree-design-model.js'):root.AtlasDegreeDesign);if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasRotation=api;})(typeof window==='object'?window:globalThis,function(D){
'use strict';
const MAX_COURSES=200,MAX_POOLS=12,HORIZONS=Array.from({length:16},(_,i)=>i+1),ROLES=['Required','Selected elective','Other offering'];
const arr=(n,make)=>Array.from({length:n},(_,i)=>make(i));
const blankOffering=()=>({sections:null,seats:null,demand:null,primary:'',support:''});
const empty=()=>({version:4,degreeContext:null,unit:'',scope:'',edition:'',assumptions:'',startYear:2027,startSeason:'Fall',horizon:8,termLabels:[],creditLimit:null,prior:'',loadUnit:'Section equivalents',courses:[],pools:[]});
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Invalid or excessively long text.');return v;};
const num=(v,max,integer=false)=>{if(v===null)return null;if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>max||(integer&&!Number.isInteger(v)))throw Error('Invalid numeric value.');return v;};
// Ignore numerical noise below one millionth of a credit or workload unit.
const above=(a,b)=>a-b>0.000001;
const fmt=n=>String(Number(n.toFixed(6)));
const code=v=>String(v??'').trim().toUpperCase().replace(/\s+/g,' ');
const codeValid=v=>/^[A-Z][A-Z0-9]{1,11} [0-9]{2,5}[A-Z]{0,4}$/.test(v);
// Consecutive regular terms. Spring start needs Spring Y, Fall Y, Spring Y+1.
// A planning horizon is an ordered set of nonoverlapping slots, not inferred calendar dates.
// An empty label list generates regular Fall/Spring labels. Custom labels are positional.
function readTermLabels(raw,n){
 if(raw===undefined)return [];
 if(!Array.isArray(raw))throw Error('Term labels must be a list.');
 if(!raw.length)return [];
 if(raw.length!==n)throw Error('Enter exactly one label for each planning slot.');
 const labels=raw.map(v=>{if(typeof v!=='string'||v.length>100||/[\r\n\t]/.test(v)||!v.trim())throw Error('Each planning slot needs a nonempty single-line label of at most 100 characters.');return v.trim();});
 if(new Set(labels.map(v=>v.toLowerCase())).size!==n)throw Error('Planning slot labels must be distinct.');
 return labels;
}
function terms(s){
 const labels=readTermLabels(s.termLabels,s.horizon);
 return Array.from({length:s.horizon},(_,i)=>{const spring=s.startSeason==='Spring';return {index:i,label:labels.length?labels[i]:((spring?i%2===0:i%2===1)?'Spring':'Fall')+' '+(s.startYear+Math.floor((i+(spring?0:1))/2))};});
}
function setTermLabels(s,labels){s.termLabels=readTermLabels(labels,s.horizon);}
function resizedLabels(s,n){
 const labels=readTermLabels(s.termLabels,s.horizon);
 if(!labels.length)return [];
 const out=labels.slice(0,n),used=new Set(out.map(x=>x.toLowerCase()));
 while(out.length<n){let v='Additional slot '+(out.length+1),i=1;while(used.has(v.toLowerCase()))v='Additional slot '+(out.length+1)+' ('+(i++)+')';used.add(v.toLowerCase());out.push(v);}
 return out;
}
function nextId(rows,prefix){const used=new Set(rows.map(r=>r.id));let i=1;while(used.has(prefix+i))i++;return prefix+i;}
function addCourse(s){if(s.courses.length>=MAX_COURSES)throw Error('Course limit reached.');const row={id:nextId(s.courses,'c'),code:'',title:'',role:'Required',credits:null,term:null,rulesReviewed:false,pre:'',preOrCo:'',co:'',primaryUnits:null,supportUnits:null,notes:'',repeatLimit:null,repeatBasis:'',extraEnrollments:[],offerings:arr(s.horizon,blankOffering)};s.courses.push(row);return row;}
function addPool(s){if(s.pools.length>=MAX_POOLS)throw Error('Resource pool limit reached.');const row={id:nextId(s.pools,'p'),label:'Resource pool '+(s.pools.length+1),kind:'Primary teaching',available:arr(s.horizon,()=>null),notes:''};s.pools.push(row);return row;}
function remove(s,id){s.courses=s.courses.filter(c=>c.id!==id);s.pools=s.pools.filter(p=>p.id!==id);for(const c of s.courses)for(const o of c.offerings){if(o.primary===id)o.primary='';if(o.support===id)o.support='';}}
function resize(s,n){if(!HORIZONS.includes(n))throw Error('Choose between 1 and 16 planning slots.');const dropped=s.courses.some(c=>(c.term!==null&&c.term>=n)||c.extraEnrollments.some(e=>e.term!==null&&e.term>=n)||c.offerings.slice(n).some(o=>Object.values(o).some(v=>v!==null&&v!=='')))||s.pools.some(p=>p.available.slice(n).some(v=>v!==null));if(dropped&&n<s.horizon)throw Error('Shortening would discard placed courses or entered rotation/resource data. Save a separate copy, then clear the affected later terms first.');for(const c of s.courses){c.offerings=c.offerings.slice(0,n);while(c.offerings.length<n)c.offerings.push(blankOffering());}for(const p of s.pools){p.available=p.available.slice(0,n);while(p.available.length<n)p.available.push(null);}s.termLabels=resizedLabels(s,n);s.horizon=n;}
function validate(raw){
 if(!obj(raw)||![1,2,3,4].includes(raw.version)||!HORIZONS.includes(raw.horizon)||!Array.isArray(raw.courses)||!Array.isArray(raw.pools)||raw.courses.length>MAX_COURSES||raw.pools.length>MAX_POOLS)throw Error('Not a supported Atlas rotation scenario (version 1, 2, 3 or 4).');
 if(!Number.isInteger(raw.startYear)||raw.startYear<1900||raw.startYear>2190||!['Fall','Spring'].includes(raw.startSeason))throw Error('Invalid starting term.');
 const s=empty();if(raw.degreeContext!=null){if(!D)throw Error('Degree-design context model is unavailable.');s.degreeContext=D.validate(raw.degreeContext);}for(const k of ['unit','scope','edition','loadUnit'])s[k]=text(raw[k],240);for(const k of ['assumptions','prior'])s[k]=text(raw[k],4000);
 s.startYear=raw.startYear;s.startSeason=raw.startSeason;s.horizon=raw.horizon;s.termLabels=readTermLabels(raw.termLabels,s.horizon);s.creditLimit=num(raw.creditLimit,100);
 const ids=new Set();
 for(const p of raw.pools){if(!obj(p)||typeof p.id!=='string'||!/^p[1-9]\d{0,5}$/.test(p.id)||ids.has(p.id)||!['Primary teaching','Instructional support'].includes(p.kind)||!Array.isArray(p.available)||p.available.length!==s.horizon)throw Error('Invalid resource pool.');ids.add(p.id);s.pools.push({id:p.id,label:text(p.label,160),kind:p.kind,available:p.available.map(v=>num(v,100000)),notes:text(p.notes,2000)});}
 const poolById=new Map(s.pools.map(p=>[p.id,p]));
 for(const c of raw.courses){if(!obj(c)||typeof c.id!=='string'||!/^c[1-9]\d{0,5}$/.test(c.id)||ids.has(c.id)||!ROLES.includes(c.role)||typeof c.rulesReviewed!=='boolean'||!Array.isArray(c.offerings)||c.offerings.length!==s.horizon)throw Error('Invalid course row.');ids.add(c.id);
 if(c.term!==null&&(!Number.isInteger(c.term)||c.term< -1||c.term>=s.horizon))throw Error('Invalid pathway term.');
 if(c.role==='Other offering'&&c.term!==null)throw Error('Other offerings cannot be placed in the student pathway.');
 const row={id:c.id,code:text(c.code,48),title:text(c.title,240),role:c.role,credits:num(c.credits,100),term:c.term,rulesReviewed:c.rulesReviewed,pre:text(c.pre,2000),preOrCo:text(c.preOrCo,2000),co:text(c.co,2000),primaryUnits:num(c.primaryUnits,1000),supportUnits:num(c.supportUnits,1000),notes:text(c.notes,2000),...readRepeat(c,s.horizon),offerings:[]};
 if(c.role==='Other offering'&&row.extraEnrollments.length)throw Error('Other offerings cannot have student enrollments.');
 for(const o of c.offerings){if(!obj(o)||typeof o.primary!=='string'||typeof o.support!=='string'||(o.primary&&poolById.get(o.primary)?.kind!=='Primary teaching')||(o.support&&poolById.get(o.support)?.kind!=='Instructional support'))throw Error('Invalid resource assignment.');
 row.offerings.push({sections:num(o.sections,10000,true),seats:num(o.seats,100000,true),demand:num(o.demand,100000,true),primary:o.primary,support:o.support});}
 s.courses.push(row);
 }
 return s;
}
function readRepeat(c,h){
 const list=c.extraEnrollments??[];if(!Array.isArray(list)||list.length>8)throw Error('At most eight additional enrollments per course.');
 return {repeatLimit:num(c.repeatLimit??null,300),repeatBasis:text(c.repeatBasis??'',1000),extraEnrollments:list.map(e=>{if(!obj(e)||(e.term!==null&&(!Number.isInteger(e.term)||e.term< -1||e.term>=h)))throw Error('Invalid additional enrollment placement.');return {term:e.term,credits:num(e.credits,100)};})};
}
function repeatInfo(c){
 const entries=[{term:c.term,credits:c.credits},...c.extraEnrollments],errors=[],reviews=[];
 if(c.extraEnrollments.length){if(c.repeatLimit===null||!c.repeatBasis.trim())errors.push('Additional enrollment requires an explicit cumulative credit limit (zero for verified zero-credit participation) and repeatability basis.');if(new Set(entries.map(e=>e.term)).size!==entries.length)errors.push('More than one enrollment is placed in the same term or unresolved placement; reconcile entries.');}
 const known=entries.reduce((n,e)=>n+(e.credits??0),0);if(c.repeatLimit!==null&&above(known,c.repeatLimit))errors.push('Entered enrollment credits '+fmt(known)+' exceed the repeatable-credit limit '+fmt(c.repeatLimit)+'.');
 if(c.extraEnrollments.length&&entries.some(e=>e.credits===null))reviews.push('Unknown enrollment credits prevent a complete repeatable-credit check.');
 return {entries:errors.length?[entries[0]]:entries,errors,reviews};
}
function parseRules(textValue){const rows=String(textValue??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);return rows.map(line=>{const parts=line.split('|').map(code);if(parts.some(v=>!codeValid(v)))throw Error('Use exact course codes, one AND group per line; separate OR options with |.');return [...new Set(parts)];});}
function evaluate(raw){
 const s=validate(raw),ts=terms(s),issues=[],path=ts.map(t=>({term:t.index,label:t.label,courses:0,credits:0,unknownCredits:0,sections:0,unknownOfferings:0})),pools=s.pools.map(p=>({id:p.id,label:p.label,kind:p.kind,terms:ts.map((t,i)=>({term:i,label:t.label,knownLoad:0,unknownLoad:0,available:p.available[i]}))}));
 const add=(level,category,course,term,message)=>issues.push({level,category,course,term:term===null?'':ts[term]?.label??'',message});
 const name=c=>code(c.code)||c.title.trim()||'Unnamed '+c.id;
 if(s.degreeContext){const source=s.degreeContext,report=D.analyze(source),unresolved=source.courses.filter(c=>c.kind==='Credit block'&&c.placement!=='Not selected');add('Review','Source degree context','',null,'Source degree structure is retained as a separate snapshot, not a live link. Reconcile named courses, selections, rules and placements before interpreting this rotation as a whole-degree plan.');for(const c of unresolved){const slot=c.placement==='Prior credit'?'Prior credit':c.placement==='Term'?D.terms(source)[c.term]?.label:'Unplaced';add('Review','Unresolved requirement',c.title||'Unnamed requirement',null,'Source placement: '+slot+'; '+(c.credits===null?'credit value unknown':c.credits+' credit(s)')+'. Not included in the named-course workload or student-credit totals. Confirm how this requirement is met.');}if(report.conflicts)add('Review','Source degree context','',null,report.conflicts+' source degree conflict(s) remain recorded; resolve them in the source design rather than assuming this rotation resolves them.');}
 const byCode=new Map(),prior=new Set();
 for(const token of s.prior.split(/[\r\n,;]+/).map(code).filter(Boolean)){if(codeValid(token))prior.add(token);else add('Review','Prerequisites','',null,'Unrecognized prior-completion entry: '+token);}
 for(const c of s.courses){const k=code(c.code);if(!codeValid(k)){add('Review','Course identity',name(c),null,'Enter or confirm the exact course code.');continue;}if(!byCode.has(k))byCode.set(k,[]);byCode.get(k).push(c);}
 for(const [k,rows] of byCode)if(rows.length>1)add('Conflict','Course identity',k,null,'Duplicate course codes; distinguish or consolidate these rows before interpreting the pathway or workload.');
 const poolTotals=new Map(pools.map(p=>[p.id,p]));
 const selected=c=>c.role!=='Other offering';
 if(!s.courses.length)add('Review','Pathway','',null,'No courses have been entered.');
 if(!s.courses.some(selected))add('Review','Pathway','',null,'No courses have been identified for the student pathway.');
 const repeats=new Map();for(const c of s.courses.filter(selected)){const r=repeatInfo(c);repeats.set(c.id,r);for(const msg of r.errors)add('Conflict','Repeat enrollment',name(c),null,msg+' Additional credits excluded pending resolution.');for(const msg of r.reviews)add('Review','Repeat enrollment',name(c),null,msg);}
 function timing(k,kind,t,self){
 if(k===code(self.code))return 'bad';
 const rows=byCode.get(k);if(rows&&rows.length!==1)return 'unknown';
 if(prior.has(k)&&rows&&selected(rows[0])&&rows[0].term!==null&&rows[0].term>=0&&!rows[0].extraEnrollments.length)return 'unknown';
 if(kind!=='co'&&prior.has(k))return 'ok';
 if(!rows)return prior.has(k)&&kind==='co'?'bad':'unknown';
 const p=rows[0];if(!selected(p))return 'unknown';
 const info=repeats.get(p.id);if(info.errors.length)return 'unknown';
 const known=info.entries.filter(e=>e.term!==null);
 const ok=known.some(e=>kind==='pre'?e.term<t:kind==='preOrCo'?e.term<=t:e.term===t);
 return ok?'ok':info.entries.some(e=>e.term===null)?'unknown':'bad';
}
 for(const c of s.courses){
  const n=name(c);const k=code(c.code);
  if(selected(c)&&prior.has(k)&&c.term!==null&&c.term>=0)add('Review','Pathway',n,c.term,'Also listed as completed before entry. Reconcile the duplicate timing assumptions.');
  if(selected(c))for(const enrollment of repeats.get(c.id).entries){
   if(enrollment.term===null){add('Conflict','Pathway',n,null,'Required or selected course has no planned term or prior-completion placement.');continue;}
   if(enrollment.term<0)continue;
   const t=enrollment.term,summary=path[t];summary.courses++;if(enrollment.credits===null)summary.unknownCredits++;else summary.credits+=enrollment.credits;
   const o=c.offerings[t];if(o.sections===null)add('Review','Rotation',n,t,'Offering count is unknown in the term this pathway requires the course.');else if(o.sections===0)add('Conflict','Rotation',n,t,'No planned section in the term this pathway requires the course.');
   if(enrollment.credits===null)add('Review','Credit load',n,t,'Student credit value has not been entered.');
   if(!c.rulesReviewed)add('Review','Prerequisites',n,t,'Prerequisite and corequisite rules have not been confirmed for this scenario.');
   for(const [field,kind] of [['pre','prerequisite'],['preOrCo','prerequisite or concurrent'],['co','strict same-term corequisite']]){
    let groups;try{groups=parseRules(c[field]);}catch(e){add('Review','Prerequisites',n,t,kind+': '+e.message);continue;}
    for(const g of groups){const results=g.map(k=>timing(k,field,t,c));if(results.includes('ok'))continue;const desc=kind+': '+g.join(' OR ');if(results.includes('unknown'))add('Review','Prerequisites',n,t,'Cannot verify '+desc+' from this scenario.');else add('Conflict','Prerequisites',n,t,'Planned timing does not satisfy '+desc+'.');}
   }
  }
  for(let t=0;t<s.horizon;t++){const o=c.offerings[t];if(o.sections===null){path[t].unknownOfferings++;if(o.seats!==null||o.demand!==null||o.primary||o.support)add('Review','Rotation',n,t,'Offering count is unknown despite other entered planning assumptions.');continue;}
   path[t].sections+=o.sections;
   if(o.sections===0){if(o.seats!==null&&o.seats>0)add('Conflict','Seats',n,t,'Positive seat capacity with zero planned sections.');if(o.demand!==null&&o.demand>0)add('Conflict','Seats',n,t,'Projected demand is positive but no section is planned.');if(o.primary||o.support)add('Review','Resources',n,t,'Resource assignment is present with zero planned sections.');continue;}
   if(o.seats===null||o.demand===null)add('Review','Seats',n,t,'Enter comparable total seat capacity and projected demand, or keep the gap explicitly unknown.');
   if(o.seats!==null&&o.demand!==null&&o.demand>o.seats)add('Conflict','Seats',n,t,(o.demand-o.seats)+' projected enrollments exceed planned seats.');
   if(o.seats===0)add('Conflict','Seats',n,t,'Positive planned section count with zero planned seats.');
   for(const [slot,units,required] of [['primary',c.primaryUnits,true],['support',c.supportUnits,false]]){
    const pid=o[slot];if(!required&&!pid&&units===null){add('Review','Resources',n,t,'Support requirement unknown; enter zero per section if no support is needed.');continue;}if(!required&&!pid&&units===0)continue;
    if(!pid){add('Review','Resources',n,t,'No '+(required?'primary teaching':'instructional support')+' pool assigned.');continue;}
    const q=poolTotals.get(pid).terms[t];if(units===null){q.unknownLoad++;add('Review','Resources',n,t,'Load per section is unknown for the assigned '+slot+' pool.');}else q.knownLoad+=o.sections*units;
   }
  }
 }
 for(const row of path){if(s.creditLimit!==null){if(above(row.credits,s.creditLimit))add('Conflict','Credit load','',row.term,'Known student credit load ('+fmt(row.credits)+') exceeds the entered term limit ('+s.creditLimit+').');else if(row.unknownCredits)add('Review','Credit load','',row.term,'Unknown course credits prevent a complete term-load check.');}if(row.unknownOfferings)add('Review','Rotation','',row.term,row.unknownOfferings+' course offering count(s) remain unknown; section totals and resource use are incomplete.');}
 for(const p of pools)for(const t of p.terms){const label=p.label.trim()||p.id;if(t.available===null&&(t.knownLoad>0||t.unknownLoad))add('Review','Resources',label,t.term,'Available workload budget is unknown.');if(t.available!==null&&above(t.knownLoad,t.available))add('Conflict','Resources',label,t.term,'Known allocated load exceeds the entered budget by '+Number((t.knownLoad-t.available).toFixed(6))+' '+(s.loadUnit||'load units')+'.');if(t.unknownLoad)add('Review','Resources',label,t.term,'Assigned offering(s) with unknown load prevent a complete budget check.');}
 return {terms:ts,issues,path,pools,conflicts:issues.filter(x=>x.level==='Conflict').length,reviews:issues.filter(x=>x.level==='Review').length};
}
function quote(v){let t=String(v??'');if(/^[\s\uFEFF]*[=+\-@]/.test(t)||/^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function csv(s){s=validate(s);const labels=terms(s).map(t=>t.label),pool=new Map(s.pools.map(p=>[p.id,p.label])),rows=[['Academic unit','Pathway scope','Working version','Course','Title','Role','Credits','Pathway placement','Offering term','Planned sections','Total seats','Projected total demand','Primary pool','Primary units per section','Support pool','Support units per section','Load unit','Rules reviewed','Prerequisite AND groups / OR choices','Pre-or-corequisite groups','Strict same-term corequisite groups','Course notes','Scenario assumptions','Prior completion assumptions','Repeat-credit limit','Repeatability basis','Additional enrollments (JSON)']];
 for(const c of s.courses)for(let i=0;i<s.horizon;i++){const o=c.offerings[i];rows.push([s.unit,s.scope,s.edition,c.code,c.title,c.role,c.credits,c.term===-1?'Prior to entry':c.term===null?'Not placed':labels[c.term],labels[i],o.sections,o.seats,o.demand,pool.get(o.primary)||'',c.primaryUnits,pool.get(o.support)||'',c.supportUnits,s.loadUnit,c.rulesReviewed?'Yes':'No',c.pre,c.preOrCo,c.co,c.notes,s.assumptions,s.prior,c.repeatLimit,c.repeatBasis,JSON.stringify(c.extraEnrollments)]);}
 return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';}
function findingsCsv(s){s=validate(s);const e=evaluate(s),rows=[['Scope','Working version','Issue level','Category','Course / pool','Term','Finding','Scenario assumptions']];for(const i of e.issues)rows.push([s.scope,s.edition,i.level,i.category,i.course,i.term,i.message,s.assumptions]);return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';}
return {MAX_COURSES,MAX_POOLS,HORIZONS,ROLES,empty,terms,setTermLabels,blankOffering,addCourse,addPool,remove,resize,validate,parseRules,evaluate,csv,findingsCsv};
});
