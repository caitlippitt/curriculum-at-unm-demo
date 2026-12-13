/* Atlas: faculty-authored prospective degree structures; not a degree audit. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasDegreeDesign=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const MAX_COURSES=200,MAX_GROUPS=100,HORIZONS=Array.from({length:16},(_,i)=>i+1),STAGES=['General education','Shared foundations','Intermediate development','Advanced study','Specialization','Experiential / culminating learning','Free electives','Other'],LEVELS=['Unknown','Lower division','Upper division','Other / not upper division'],PLACEMENTS=['Not selected','Unplaced','Prior credit'],MODES=['All listed','Minimum selection'];
const empty=()=>({version:3,unit:'',program:'',edition:'',route:'',assumptions:'',horizon:8,termLabels:[],startYear:2027,startSeason:'Fall',totalMin:null,upperMin:null,termLimit:null,overlapNotes:'',courses:[],groups:[]});
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const str=(v,n)=>{if(typeof v!=='string'||v.length>n)throw Error('Invalid or excessively long text.');return v;};
const num=(v,max,int=false)=>{if(v===null)return null;if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>max||(int&&!Number.isInteger(v)))throw Error('Invalid numeric requirement.');return v;};
// Comparisons ignore rounding differences below one millionth of a credit.
const below=(a,b)=>b-a>0.000001;
const above=(a,b)=>below(b,a);
const fmt=n=>String(Number(n.toFixed(6)));
const norm=v=>String(v??'').trim().toUpperCase().replace(/\s+/g,' ');
const codeValid=v=>/^[A-Z][A-Z0-9]{1,11} [0-9]{2,5}[A-Z]{0,4}$/.test(v);
// c-numbers are editor row labels and may be reused after deletion. A creationId
// identifies the authored row across renames, saves and exports. Legacy imports
// retain the absence of this optional field instead of changing their source shape.
const creationSeed=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);let creationSerial=0;
function courseCreationId(s){const used=new Set(s.courses.map(c=>c.creationId).filter(Boolean));let id;do{const uuid=typeof globalThis.crypto?.randomUUID==='function'?globalThis.crypto.randomUUID():creationSeed;id='course:'+uuid+':'+(++creationSerial).toString(36);}while(used.has(id));return id;}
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
function addCourse(s){if(s.courses.length>=MAX_COURSES)throw Error('Course/block limit reached.');const r={id:nextId(s.courses,'c'),creationId:courseCreationId(s),kind:'Course',code:'',title:'',credits:null,level:'Unknown',stage:'Shared foundations',placement:'Unplaced',term:null,notes:'',bundle:'',repeatLimit:null,repeatBasis:'',extraEnrollments:[]};s.courses.push(r);return r;}
function addGroup(s){if(s.groups.length>=MAX_GROUPS)throw Error('Requirement group limit reached.');const r={id:nextId(s.groups,'g'),name:'Requirement group '+(s.groups.length+1),mode:'All listed',minCount:null,minCredits:null,members:[],notes:'',countUnit:'Entries',exclusiveWith:[]};s.groups.push(r);return r;}
function remove(s,id){s.courses=s.courses.filter(c=>c.id!==id);s.groups=s.groups.filter(g=>g.id!==id);for(const g of s.groups){g.members=g.members.filter(x=>x!==id);g.exclusiveWith=g.exclusiveWith.filter(x=>x!==id);}}
function resize(s,n){if(!HORIZONS.includes(n))throw Error('Choose between 1 and 16 planning slots.');if(s.courses.some(c=>(c.placement==='Term'&&c.term>=n)||c.extraEnrollments.some(e=>e.term!==null&&e.term>=n)))throw Error('Move courses out of later terms before shortening the horizon.');s.termLabels=resizedLabels(s,n);s.horizon=n;}
function validate(raw){
 if(!obj(raw)||![1,2,3].includes(raw.version)||!HORIZONS.includes(raw.horizon)||!Array.isArray(raw.courses)||!Array.isArray(raw.groups)||raw.courses.length>MAX_COURSES||raw.groups.length>MAX_GROUPS)throw Error('Not a supported Atlas degree-design scenario (version 1, 2 or 3).');
 if(!Number.isInteger(raw.startYear)||raw.startYear<1900||raw.startYear>2190||!['Fall','Spring'].includes(raw.startSeason))throw Error('Invalid starting term.');
 const s=empty();for(const k of ['unit','program','edition','route'])s[k]=str(raw[k],240);for(const k of ['assumptions','overlapNotes'])s[k]=str(raw[k],4000);
 s.horizon=raw.horizon;s.termLabels=readTermLabels(raw.termLabels,s.horizon);s.startYear=raw.startYear;s.startSeason=raw.startSeason;s.totalMin=num(raw.totalMin,300);s.upperMin=num(raw.upperMin,300);s.termLimit=num(raw.termLimit,100);
 const ids=new Set(),creationIds=new Set();
 for(const c of raw.courses){
  if(!obj(c)||typeof c.id!=='string'||!/^c[1-9]\d{0,5}$/.test(c.id)||ids.has(c.id)||!['Course','Credit block'].includes(c.kind)||!LEVELS.includes(c.level)||!STAGES.includes(c.stage)||![...PLACEMENTS,'Term'].includes(c.placement))throw Error('Invalid course or credit block.');
  if(c.placement==='Term'?(!Number.isInteger(c.term)||c.term<0||c.term>=s.horizon):c.term!==null)throw Error('Invalid placement.');
  const creationId=str(c.creationId??'',80);if(creationId&&(!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(creationId)||creationIds.has(creationId)))throw Error('Invalid or duplicate course creation identity.');if(creationId)creationIds.add(creationId);
  ids.add(c.id);s.courses.push({id:c.id,...(creationId?{creationId}:{}),kind:c.kind,code:str(c.code,48),title:str(c.title,240),credits:num(c.credits,100),level:c.level,stage:c.stage,placement:c.placement,term:c.term,notes:str(c.notes,2000),bundle:str(c.bundle??'',80),...readRepeat(c,s.horizon)});
  if(c.kind==='Credit block'&&(s.courses.at(-1).extraEnrollments.length||s.courses.at(-1).bundle.trim()))throw Error('Credit blocks cannot have repeat enrollments or linked course selection keys.');
 }
 for(const g of raw.groups){if(!obj(g)||typeof g.id!=='string'||!/^g[1-9]\d{0,5}$/.test(g.id)||ids.has(g.id)||!MODES.includes(g.mode)||!Array.isArray(g.members)||new Set(g.members).size!==g.members.length||g.members.some(id=>!ids.has(id)||!s.courses.some(c=>c.id===id)))throw Error('Invalid requirement group membership.');
 ids.add(g.id);s.groups.push({id:g.id,name:str(g.name,160),mode:g.mode,minCount:num(g.minCount,MAX_COURSES,true),minCredits:num(g.minCredits,300),members:[...g.members],notes:str(g.notes,2000),countUnit:g.countUnit??'Entries',exclusiveWith:g.exclusiveWith??[]});}
 for(const g of s.groups){if(!['Entries','Linked selections'].includes(g.countUnit)||!Array.isArray(g.exclusiveWith)||new Set(g.exclusiveWith).size!==g.exclusiveWith.length||g.exclusiveWith.some(id=>id===g.id||!s.groups.some(x=>x.id===id)))throw Error('Invalid requirement overlap or selection-count rule.');g.exclusiveWith=[...g.exclusiveWith];}
 return s;
}

/* Repeat enrollments are additional registrations of one course identity, not duplicate course rows. */
function readRepeat(c,h){
 const list=c.extraEnrollments??[];
 if(!Array.isArray(list)||list.length>8)throw Error('At most eight additional enrollments per course.');
 return {repeatLimit:num(c.repeatLimit??null,300),repeatBasis:str(c.repeatBasis??'',1000),extraEnrollments:list.map(e=>{
  if(!obj(e)||(e.term!==null&&(!Number.isInteger(e.term)||e.term< -1||e.term>=h)))throw Error('Invalid additional enrollment placement.');
  return {term:e.term,credits:num(e.credits,100)};
 })};
}
function repeatInfo(c,term){
 const entries=[{term,credits:c.credits},...c.extraEnrollments],errors=[],reviews=[];
 if(c.extraEnrollments.length){
  if(c.repeatLimit===null||!c.repeatBasis.trim())errors.push('Additional enrollment requires an explicit cumulative credit limit (zero for verified zero-credit participation) and repeatability basis.');
  if(new Set(entries.map(e=>e.term)).size!==entries.length)errors.push('More than one enrollment is placed in the same term or unresolved placement; reconcile the entries.');
 }
 const known=entries.reduce((n,e)=>n+(e.credits??0),0);
 if(c.repeatLimit!==null&&above(known,c.repeatLimit))errors.push('Entered enrollment credits '+fmt(known)+' exceed the repeatable-credit limit '+fmt(c.repeatLimit)+'.');
 if(c.extraEnrollments.length&&entries.some(e=>e.credits===null))reviews.push('Unknown enrollment credits prevent a complete repeatable-credit check.');
 return {entries:errors.length?[entries[0]]:entries,errors,reviews};
}

const selected=c=>c.placement!=='Not selected';
const baseTerm=c=>c.placement==='Prior credit'?-1:c.placement==='Term'?c.term:null;
function analyze(raw){
 const s=validate(raw),ts=terms(s),issues=[],byCode=new Map(),duplicates=new Set();
 const add=(level,category,message)=>issues.push({level,category,message});
 const label=c=>c.kind==='Credit block'?(c.title.trim()||'Unnamed credit block '+c.id):norm(c.code)||c.title.trim()||c.id;
 for(const c of s.courses){if(c.kind==='Course'){const k=norm(c.code);if(!codeValid(k)){if(selected(c))add('Review','Course identity','Confirm an exact course code for '+label(c)+'.');continue;}if(!byCode.has(k))byCode.set(k,[]);byCode.get(k).push(c);}}
 for(const [k,rows] of byCode)if(rows.length>1){rows.forEach(c=>duplicates.add(c.id));add('Conflict','Course identity','Duplicate course code '+k+'. Duplicate rows are excluded from credit and requirement counts until reconciled.');}
 const chosen=s.courses.filter(selected),countable=chosen.filter(c=>!duplicates.has(c.id));
 const repeats=new Map();
 for(const c of countable){const r=repeatInfo(c,baseTerm(c));repeats.set(c.id,r);for(const msg of r.errors)add('Conflict','Repeat enrollment',label(c)+': '+msg+' Additional credits are excluded pending resolution.');for(const msg of r.reviews)add('Review','Repeat enrollment',label(c)+': '+msg);}
 const instances=rows=>rows.flatMap(c=>repeats.get(c.id).entries.map(e=>({...e,id:c.id})));
 const tally=rows=>({count:rows.length,known:rows.reduce((n,e)=>n+(e.credits??0),0),unknown:rows.filter(e=>e.credits===null).length});
 const amounts=rows=>({...tally(instances(rows)),count:rows.length});
 const enrollments=instances(countable);
 const total=amounts(countable),prior=tally(enrollments.filter(e=>e.term===-1)),planned=tally(enrollments.filter(e=>e.term!==null&&e.term>=0)),unplaced=tally(enrollments.filter(e=>e.term===null)),upper=amounts(countable.filter(c=>c.level==='Upper division')),levelUnknown=countable.filter(c=>c.level==='Unknown').length;
 const bundleKey=c=>c.kind==='Course'?c.bundle.trim().toUpperCase():'';
 const bundles=new Map();
 for(const c of s.courses){const k=bundleKey(c);if(k){if(!bundles.has(k))bundles.set(k,[]);bundles.get(k).push(c);}}
 const groupRows=[],memberships=new Map();
 if(!s.courses.length)add('Review','Degree structure','No courses or credit blocks have been entered.');
 if(!s.groups.length)add('Review','Degree structure','No requirement groups have been defined.');
 for(const g of s.groups){
  const all=s.courses.filter(c=>g.members.includes(c.id)),chosenRows=all.filter(c=>selected(c)&&!duplicates.has(c.id)),excluded=all.filter(c=>duplicates.has(c.id)),missing=all.filter(c=>!selected(c));
  for(const c of chosenRows){if(!memberships.has(c.id))memberships.set(c.id,[]);memberships.get(c.id).push(g.name||g.id);}
  const issuesBefore=issues.length,n=g.name.trim()||g.id;
  let counted=chosenRows,candidates=all.length,selectedCount=chosenRows.length;
  if(g.countUnit==='Linked selections'){
   const units=new Map();
   for(const c of all){const k=bundleKey(c)?'bundle:'+bundleKey(c):'entry:'+c.id;if(!units.has(k))units.set(k,[]);units.get(k).push(c);}
   candidates=0;selectedCount=0;counted=[];
   for(const [k,members] of units){
    const linked=k.startsWith('bundle:'),full=linked?bundles.get(k.slice(7)):members;
    const chosen=members.filter(c=>selected(c)&&!duplicates.has(c.id));
    if(linked&&(full.length<2||full.some(c=>!g.members.includes(c.id)))){add('Review','Linked selection',n+': linked selection '+k.slice(7)+' is incomplete in the requirement inventory or group; it is excluded from the selection count.');continue;}
    candidates++;
    if(chosen.length===members.length){selectedCount++;counted.push(...chosen);}
    else if(chosen.length)add('Conflict','Linked selection',n+': select every component of '+(linked?k.slice(7):members.map(label).join(', '))+' or leave the selection unchosen.');
   }
  }
  const a=amounts(counted);a.count=selectedCount;
  const unplacedRows=chosenRows.filter(c=>repeats.get(c.id).entries.some(e=>e.term===null));
  if(chosenRows.some(c=>repeats.get(c.id).errors.length))add('Conflict','Requirement group',n+': selected coursework has unresolved repeat-enrollment conflicts.');
  if(chosenRows.some(c=>repeats.get(c.id).reviews.length))add('Review','Requirement group',n+': selected repeat-enrollment credit eligibility remains incomplete.');
  if(!all.length)add('Review','Requirement group',n+': no candidate courses or blocks assigned.');
  if(excluded.length)add('Review','Requirement group',n+': duplicate course identity prevents complete accounting.');
  if(g.mode==='All listed'){if(missing.length)add('Conflict','Requirement group',n+': required entries not selected: '+missing.map(label).join(', ')+'.');}
  else{
   if(g.minCount===null&&g.minCredits===null)add('Review','Requirement group',n+': enter a minimum number of entries and/or minimum credits.');
   if(g.minCount!==null&&g.minCount>candidates)add('Conflict','Requirement group',n+': minimum selection count exceeds the available complete candidates.');
   if(g.minCount!==null&&a.count<g.minCount)add(excluded.length?'Review':'Conflict','Requirement group',n+': selected count '+a.count+' is below '+g.minCount+'.');
   if(g.minCredits!==null&&below(a.known,g.minCredits))add(a.unknown||excluded.length?'Review':'Conflict','Requirement group',n+': known selected credits '+fmt(a.known)+' are below '+g.minCredits+(a.unknown?' with unknown credits remaining.':'.'));
  }
  if(unplacedRows.length)add('Review','Requirement group',n+': '+unplacedRows.length+' selected entry or entries are not placed in the pathway.');
  if(a.unknown)add('Review','Requirement group',n+': '+a.unknown+' selected credit value(s) are unknown.');
  if(chosenRows.some(c=>c.kind==='Credit block'))add('Review','Requirement group',n+': provisional credit blocks retain planned credits but do not establish course eligibility or requirement satisfaction.');
  const local=issues.slice(issuesBefore);
  groupRows.push({id:g.id,name:n,mode:g.mode,candidates,selected:a.count,knownCredits:a.known,unknownCredits:a.unknown,minCount:g.mode==='All listed'?candidates:g.minCount,minCredits:g.mode==='All listed'?null:g.minCredits,status:local.some(x=>x.level==='Conflict')?'Conflict':local.length?'Review':'No modeled shortfall'});
 }
 // A restriction declared by either group is enforced symmetrically.
 const seenPairs=new Set();for(const g of s.groups)for(const otherId of g.exclusiveWith){const other=s.groups.find(x=>x.id===otherId),key=[g.id,otherId].sort().join(':');if(seenPairs.has(key))continue;seenPairs.add(key);const common=countable.filter(c=>g.members.includes(c.id)&&other.members.includes(c.id));if(common.length){add('Conflict','Prohibited overlap',(g.name||g.id)+' and '+(other.name||other.id)+' must use distinct entries: '+common.map(label).join(', ')+'.');for(const row of groupRows)if(row.id===g.id||row.id===other.id)row.status='Conflict';}}
 const overlaps=[];for(const c of countable){const groups=memberships.get(c.id)||[];if(groups.length>1)overlaps.push({course:label(c),groups,credits:amounts([c]).unknown?null:amounts([c]).known});if(!groups.length)add('Review','Requirement group',label(c)+' is selected but not assigned to a requirement group.');}
 if(overlaps.length)add('Review','Overlap',overlaps.length+' selected entry or entries appear in multiple requirement groups. Degree credits are counted once; verify whether overlap is permitted.'+(s.overlapNotes.trim()?' An explanation is recorded, but policy has not been verified.':' Document the intended overlap.'));
 for(const c of countable){if(repeats.get(c.id).entries.some(e=>e.credits===null))add('Review','Credit accounting',label(c)+': credit value is unknown.');if(repeats.get(c.id).entries.some(e=>e.term===null))add('Conflict','Pathway',label(c)+': selected but not placed in a term or prior credit.');if(c.kind==='Credit block')add('Review','Credit block',label(c)+': placeholder credit block; confirm exact courses, eligibility and any restrictions.');}
 if(s.totalMin===null)add('Review','Degree credits','No degree-credit minimum entered.');else if(below(total.known,s.totalMin))add(total.unknown||duplicates.size?'Review':'Conflict','Degree credits','Known unique selected credits '+fmt(total.known)+' are below the entered minimum '+s.totalMin+'.');
 if(s.upperMin!==null&&below(upper.known,s.upperMin))add(upper.unknown||levelUnknown||duplicates.size?'Review':'Conflict','Upper division','Known upper-division credits '+fmt(upper.known)+' are below the entered minimum '+s.upperMin+'.');
 if(levelUnknown)add('Review','Upper division',levelUnknown+' selected entry or entries have an unknown credit level.');
 const termRows=ts.map(t=>{const a=tally(enrollments.filter(e=>e.term===t.index));if(s.termLimit!==null&&above(a.known,s.termLimit))add('Conflict','Term load',t.label+': known credits '+fmt(a.known)+' exceed the entered limit '+s.termLimit+'.');else if(s.termLimit!==null&&a.unknown)add('Review','Term load',t.label+': unknown credits prevent a complete limit check.');return {...t,...a};});
 const stageRows=STAGES.map(stage=>({stage,...amounts(countable.filter(c=>c.stage===stage))}));
 return {total,prior,planned,unplaced,upper,levelUnknown,excludedDuplicates:duplicates.size,groupRows,overlaps,termRows,stageRows,issues,conflicts:issues.filter(x=>x.level==='Conflict').length,reviews:issues.filter(x=>x.level==='Review').length};
}
function compare(baseline,current){const a=analyze(baseline),b=analyze(current);return {baseline:validate(baseline),current:validate(current),rows:[['Unique selected credits (known)',a.total.known,b.total.known],['Unknown credit entries',a.total.unknown,b.total.unknown],['Prior credits (known)',a.prior.known,b.prior.known],['Planned term credits (known)',a.planned.known,b.planned.known],['Unplaced credits (known)',a.unplaced.known,b.unplaced.known],['Upper-division credits (known)',a.upper.known,b.upper.known],['Requirement group conflicts',a.groupRows.filter(x=>x.status==='Conflict').length,b.groupRows.filter(x=>x.status==='Conflict').length],['All modeled conflicts',a.conflicts,b.conflicts],['Review items',a.reviews,b.reviews]]};}
/* Explicit baseline/proposal records; compare exact identities, never inferred equivalencies. */
function comparisonRecord(baseline,proposal){return {kind:'atlas-degree-comparison',version:1,baseline:validate(baseline),proposal:validate(proposal)};}
function validateComparison(raw){if(!obj(raw)||raw.kind!=='atlas-degree-comparison'||raw.version!==1)throw Error('Not a supported degree comparison record.');return comparisonRecord(raw.baseline,raw.proposal);}
function changeDetails(baseline,proposal){
 const a=validate(baseline),b=validate(proposal),out=[];
 const entryLabel=c=>c.kind==='Course'?(norm(c.code)||'Unnamed course'):(c.title.trim()||'Unnamed requirement');
 const placement=(s,c)=>c.placement==='Term'?terms(s)[c.term].label:c.placement;
 const describe=(s,c)=>({title:c.title,credits:c.credits,level:c.level,stage:c.stage,placement:placement(s,c),repeatLimit:c.repeatLimit,repeatBasis:c.repeatBasis,extra:c.extraEnrollments.map(e=>({placement:e.term===-1?'Prior credit':e.term===null?'Unplaced':terms(s)[e.term].label,credits:e.credits})),linked:c.bundle,notes:c.notes});
 const summary=v=>v?JSON.stringify(v):'Not recorded';
 function grouped(rows,key){const m=new Map();for(const r of rows){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return m;}
 function compareSets(left,right,category,label,desc){for(const k of new Set([...left.keys(),...right.keys()])){const x=left.get(k)||[],y=right.get(k)||[];const name=label(k,x,y);if(x.length>1||y.length>1){out.push({category,identity:name,change:'Review identity',baseline:x.map(desc[0]).map(summary).join('; '),proposal:y.map(desc[1]).map(summary).join('; ')});continue;}const p=x[0]?desc[0](x[0]):null,q=y[0]?desc[1](y[0]):null;if(JSON.stringify(p)!==JSON.stringify(q))out.push({category,identity:name,change:!p?'Added':!q?'Removed':'Changed',baseline:summary(p),proposal:summary(q)});}}
 compareSets(grouped(a.courses,c=>c.kind+':'+entryLabel(c)),grouped(b.courses,c=>c.kind+':'+entryLabel(c)),'Course / requirement',k=>k.slice(k.indexOf(':')+1),[c=>describe(a,c),c=>describe(b,c)]);
 const groupDescription=(s,g)=>({mode:g.mode,countUnit:g.countUnit,minCount:g.minCount,minCredits:g.minCredits,members:g.members.map(id=>{const c=s.courses.find(x=>x.id===id);return c.kind+':'+entryLabel(c);}).sort(),exclusiveWith:g.exclusiveWith.map(id=>s.groups.find(x=>x.id===id).name).sort(),notes:g.notes});
 compareSets(grouped(a.groups,g=>g.name.trim()),grouped(b.groups,g=>g.name.trim()),'Requirement group',k=>k||'Unnamed group',[g=>groupDescription(a,g),g=>groupDescription(b,g)]);
 for(const k of ['unit','program','edition','route','totalMin','upperMin','termLimit','assumptions','overlapNotes'])if(a[k]!==b[k])out.push({category:'Scenario scope / rule',identity:k,change:'Changed',baseline:String(a[k]??'Unknown'),proposal:String(b[k]??'Unknown')});
 const at=terms(a).map(t=>t.label),bt=terms(b).map(t=>t.label);if(JSON.stringify(at)!==JSON.stringify(bt))out.push({category:'Planning calendar',identity:'Ordered slots',change:'Changed',baseline:at.join(' | '),proposal:bt.join(' | ')});
 return out;
}
function quote(v){let t=String(v??'');if(/^[\s\uFEFF]*[=+\-@]/.test(t)||/^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function csv(raw){const s=validate(raw),ts=terms(s);const rows=[['Academic unit','Program','Working version','Route','Entry kind','Course code','Title','Credits','Credit level','Educational function','Placement','Requirement groups (memberships)','Notes','Overlap assumptions','Scenario assumptions','Linked selection key','Repeat-credit limit','Repeatability basis','Additional enrollments (JSON)','Requirement rule details (JSON)']];for(const c of s.courses)rows.push([s.unit,s.program,s.edition,s.route,c.kind,c.code,c.title,c.credits,c.level,c.stage,c.placement==='Term'?ts[c.term].label:c.placement,s.groups.filter(g=>g.members.includes(c.id)).map(g=>g.name).join('; '),c.notes,s.overlapNotes,s.assumptions,c.bundle,c.repeatLimit,c.repeatBasis,JSON.stringify(c.extraEnrollments),JSON.stringify(s.groups.filter(g=>g.members.includes(c.id)).map(g=>({name:g.name,countUnit:g.countUnit,exclusiveWith:g.exclusiveWith.map(id=>s.groups.find(x=>x.id===id).name)})))]);return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';}
function rotationStarter(raw,R){const s=validate(raw);if(analyze(s).issues.some(i=>i.category==='Repeat enrollment'&&i.level==='Conflict'))throw Error('Resolve repeat-enrollment conflicts before exporting to rotation.');const chosen=s.courses.filter(selected),courses=chosen.filter(c=>c.kind==='Course');if(courses.length>R.MAX_COURSES)throw Error('Selected courses exceed the rotation planner limit. Separate the scenario; no courses were silently omitted.');const codes=courses.map(c=>norm(c.code));if(codes.some(x=>!codeValid(x))||new Set(codes).size!==codes.length)throw Error('Resolve missing or duplicate selected course codes before exporting to rotation.');const out=R.empty();out.degreeContext=validate(s);R.resize(out,s.horizon);out.unit=s.unit;out.scope=(s.program+' | '+s.route).slice(0,240);out.edition=s.edition;out.startYear=s.startYear;out.startSeason=s.startSeason;R.setTermLabels(out,s.termLabels);out.creditLimit=s.termLimit;out.assumptions=('Starter from Atlas degree design. The named-course totals exclude provisional credits; full source degree retained in the source snapshot. Credit blocks omitted from scheduled course rows (omitted credit blocks): '+(chosen.filter(c=>c.kind==='Credit block').map(c=>c.title+' ('+(c.credits??'unknown')+' credits)').join('; ')||'none')+'. Verify all prerequisites, offerings and resources. '+s.assumptions).slice(0,4000);
 const compulsory=new Set(s.groups.filter(g=>g.mode==='All listed').flatMap(g=>g.members));for(const c of courses){const r=R.addCourse(out);r.code=norm(c.code);r.title=c.title;r.role=compulsory.has(c.id)?'Required':'Selected elective';r.credits=c.credits;r.term=baseTerm(c);r.repeatLimit=c.repeatLimit;r.repeatBasis=c.repeatBasis;r.extraEnrollments=c.extraEnrollments.map(e=>({...e}));r.notes=(c.stage+'; '+c.notes).slice(0,2000);}return R.validate(out);}
function mapStarter(raw,M){const s=validate(raw),courses=s.courses.filter(c=>c.kind==='Course'&&selected(c));if(courses.length>M.MAX_COURSES)throw Error('Selected named courses exceed the learning map limit; separate by pathway or scope.');const codes=courses.map(c=>norm(c.code));if(codes.some(x=>!codeValid(x))||new Set(codes).size!==codes.length)throw Error('Resolve missing or duplicate selected course codes before exporting to learning alignment.');const out=M.empty();out.degreeContext=validate(s);out.unit=s.unit;out.program=(s.program+' | '+s.route).slice(0,240);out.edition=s.edition;const required=new Set(s.groups.filter(g=>g.mode==='All listed').flatMap(g=>g.members));for(const c of courses){const r=M.addCourse(out);r.code=norm(c.code);r.title=c.title;r.role=required.has(c.id)?'Required':s.groups.some(g=>g.members.includes(c.id))?'Choice or elective':'Undecided';r.pathway=(s.groups.filter(g=>g.members.includes(c.id)).map(g=>g.name).join('; ')+' | '+c.stage).slice(0,240);}return M.validate(out);}
return {MAX_COURSES,MAX_GROUPS,HORIZONS,STAGES,LEVELS,PLACEMENTS,MODES,empty,terms,setTermLabels,addCourse,addGroup,remove,resize,validate,analyze,compare,comparisonRecord,validateComparison,changeDetails,csv,rotationStarter,mapStarter};
});
