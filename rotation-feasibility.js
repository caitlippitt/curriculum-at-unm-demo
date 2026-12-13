(function(){'use strict';
const embedded=document.documentElement.dataset.atlasHub==='true',root=embedded?document.getElementById('hub-rotation'):document;
if(!root||root.dataset?.atlasRotationBound)return;if(embedded)root.dataset.atlasRotationBound='true';
const M=window.AtlasRotation,dynamicId=id=>embedded?'rot-'+id:id,$=id=>embedded?(root.querySelector('[id="'+id+'"]')||root.querySelector('[id="'+dynamicId(id)+'"]')):document.getElementById(id);
let state=M.empty(),courseLabels=[],poolSelects=[],projectBinding=null;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
function button(txt,fn){const n=el('button',txt);n.type='button';n.addEventListener('click',fn);return n;}
function label(txt,id){const n=el('label',txt);n.htmlFor=id;return n;}
function status(txt){$('rot-status').textContent=txt;}
function field(id,title,value,opts,change){
 const wrap=el('div',null,'rotation-field'),n=el(opts.multi?'textarea':'input');n.id=dynamicId(id);n.value=value??'';
 if(opts.multi){n.rows=opts.rows||3;n.maxLength=opts.maxLength||2000;}else if(opts.number){n.type='number';n.min=opts.min??0;n.max=opts.max??100000;n.step=opts.integer?'1':'any';n.placeholder='Unknown';}else{n.type='text';n.maxLength=opts.maxLength||240;}
 if(opts.number){const parsed=()=>n.value.trim()===''?null:Number(n.value),valid=v=>v===null||(Number.isFinite(v)&&v>=Number(n.min)&&v<=Number(n.max)&&(!opts.integer||Number.isInteger(v)));n.addEventListener('input',()=>{const v=parsed();if(n.validity.badInput||!valid(v))return;value=v;change(v);});n.addEventListener('change',()=>{const v=parsed();if(n.validity.badInput||!valid(v)){n.value=value??'';status('Invalid number for '+title+'. Previous value retained.');return;}value=v;change(v);renderResults();});}
 else {n.addEventListener('input',()=>change(n.value));n.addEventListener('change',renderResults);}
 wrap.append(label(title,n.id),n);return wrap;
}
function selectField(id,title,options,value,change){
 const wrap=el('div',null,'rotation-field'),n=el('select');n.id=dynamicId(id);for(const [v,txt] of options){const o=el('option',txt);o.value=v;n.append(o);}n.value=value??'';
 n.addEventListener('change',()=>change(n.value,n));wrap.append(label(title,n.id),n);return wrap;
}
const courseName=c=>[c.code.trim(),c.title.trim()].filter(Boolean).join(' · ')||'Unnamed course '+c.id.slice(1);
const poolName=p=>p.label.trim()||'Unnamed pool '+p.id.slice(1);
function refreshCourseNames(){for(const x of courseLabels)x.node.textContent=courseName(x.course);}
function poolOptions(kind){return [['','Not assigned'],...state.pools.filter(p=>p.kind===kind).map(p=>[p.id,poolName(p)])];}
function refreshPoolOptions(){for(const {node,kind,offering,slot} of poolSelects){node.replaceChildren();for(const [v,txt] of poolOptions(kind)){const o=el('option',txt);o.value=v;node.append(o);}node.value=offering[slot];}}
function syncMeta(){const map={'unit':'unit','scope':'scope','edition':'edition','year':'startYear','season':'startSeason','horizon':'horizon','credit':'creditLimit','unit-load':'loadUnit','prior':'prior','assumptions':'assumptions'};for(const [id,k] of Object.entries(map))$('rot-'+id).value=state[k]??'';$('rot-term-labels').value=state.termLabels.join('\n');$('rot-year').disabled=state.termLabels.length>0;$('rot-season').disabled=state.termLabels.length>0;}
for(const [id,key] of [['unit','unit'],['scope','scope'],['edition','edition'],['unit-load','loadUnit'],['prior','prior'],['assumptions','assumptions']]){$('rot-'+id).addEventListener('input',e=>{state[key]=e.target.value;});$('rot-'+id).addEventListener('change',renderResults);}
$('rot-year').addEventListener('change',()=>{const n=$('rot-year'),v=Number(n.value);if(!Number.isInteger(v)||v<1900||v>2190){n.value=state.startYear;status('Enter a valid starting year.');return;}state.startYear=v;renderAll();});
$('rot-year').addEventListener('input',()=>{const n=$('rot-year'),v=Number(n.value);if(!n.validity.badInput&&Number.isInteger(v)&&v>=1900&&v<=2190)state.startYear=v;});
$('rot-season').addEventListener('change',()=>{state.startSeason=$('rot-season').value;renderAll();});
$('rot-horizon').addEventListener('change',()=>{try{M.resize(state,Number($('rot-horizon').value));syncMeta();renderAll();}catch(e){$('rot-horizon').value=String(state.horizon);status(e.message);}});
$('rot-credit').addEventListener('change',()=>{const n=$('rot-credit'),v=n.value.trim()===''?null:Number(n.value);if(v!==null&&(!Number.isFinite(v)||v<0||v>100)){n.value=state.creditLimit??'';status('Invalid credit limit. Previous value retained.');return;}state.creditLimit=v;renderResults();});
$('rot-credit').addEventListener('input',()=>{const n=$('rot-credit'),v=n.value.trim()===''?null:Number(n.value);if(!n.validity.badInput&&(v===null||(Number.isFinite(v)&&v>=0&&v<=100)))state.creditLimit=v;});
$('rot-apply-labels').addEventListener('click',()=>{try{const raw=$('rot-term-labels').value.trim(),labels=raw?raw.split(/\r?\n/):[];const changed=JSON.stringify(labels.map(x=>x.trim()))!==JSON.stringify(state.termLabels);if(changed&&(state.courses.length||state.pools.length)&&!window.confirm('Changing labels changes the meaning of existing placements, offerings and resource budgets. Review those assumptions before continuing.'))return;M.setTermLabels(state,labels);syncMeta();renderAll();status('Planning slot labels applied. Review the chronological order and assumptions.');}catch(e){status(e.message);}});
function repeatEditor(c,placements){
 const box=el('details',null,'rotation-rule-box');box.append(el('summary','Repeatable enrollment (optional)'));box.open=c.extraEnrollments.length>0;
 box.append(el('p','Use one course identity and one offering row per term. Additional enrollment credits affect the student pathway, not the number of instructional sections. Confirm the applicable repeat-credit limit and source before adding another enrollment.','muted'));
 const g=el('div',null,'rotation-fields');g.append(field(c.id+'-repeat-limit','Cumulative credit limit',c.repeatLimit,{number:true,max:300},v=>c.repeatLimit=v),field(c.id+'-repeat-basis','Repeatability rule or approval source',c.repeatBasis,{maxLength:1000},v=>c.repeatBasis=v));box.append(g);
 c.extraEnrollments.forEach((e,i)=>{const row=el('div',null,'rotation-fields');row.append(selectField(c.id+'-repeat-term-'+i,'Additional enrollment '+(i+1)+' placement',placements,String(e.term??''),v=>{e.term=v===''?null:Number(v);renderResults();}),field(c.id+'-repeat-credits-'+i,'Additional credits',e.credits,{number:true,max:100},v=>e.credits=v),button('Remove enrollment '+(i+1),()=>{c.extraEnrollments.splice(i,1);renderAll();}));box.append(row);});
 const add=button('Add another enrollment',()=>{c.extraEnrollments.push({term:null,credits:null});renderAll();$(c.id+'-repeat-term-'+(c.extraEnrollments.length-1)).focus();});add.disabled=c.extraEnrollments.length>=8;box.append(add);return box;
}
function renderCourses(){
 const host=$('rot-courses');host.replaceChildren();const ts=M.terms(state);
 for(const c of state.courses){const d=el('details',null,'rotation-editor'),sum=el('summary',courseName(c));d.open=true;courseLabels.push({node:sum,course:c});d.append(sum);const g=el('div',null,'rotation-fields');
 g.append(field(c.id+'-code','Course code',c.code,{maxLength:48},v=>{c.code=v;refreshCourseNames();}),field(c.id+'-title','Course title',c.title,{},v=>{c.title=v;refreshCourseNames();}),selectField(c.id+'-role','Role in this pathway',M.ROLES.map(x=>[x,x]),c.role,(v)=>{if(v==='Other offering'&&c.extraEnrollments.length&&!window.confirm('Changing to Other offering removes all student enrollment placements for this course. Continue?')){renderAll();$(c.id+'-role').focus();return;}c.role=v;if(v==='Other offering'){c.term=null;c.extraEnrollments=[];}renderAll();$(c.id+'-role').focus();}),field(c.id+'-credits','Student credits',c.credits,{number:true,max:100},v=>c.credits=v));
 const placements=[['','Not placed'],['-1','Completed before entry'],...ts.map(t=>[String(t.index),t.label])];
 const placement=selectField(c.id+'-term','Student pathway placement',placements,c.term===null?'':String(c.term),(v)=>{c.term=v===''?null:Number(v);renderResults();});placement.querySelector('select').disabled=c.role==='Other offering';g.append(placement,field(c.id+'-primaryUnits','Primary workload units per section',c.primaryUnits,{number:true,max:1000},v=>c.primaryUnits=v),field(c.id+'-supportUnits','Support workload units per section (0 if none)',c.supportUnits,{number:true,max:1000},v=>c.supportUnits=v));d.append(g);if(c.role!=='Other offering')d.append(repeatEditor(c,placements));
 const rules=el('details',null,'rotation-rule-box');rules.append(el('summary','Prerequisites and concurrent requirements'));rules.open=!c.rulesReviewed;
 const check=el('input');check.type='checkbox';check.id=dynamicId(c.id+'-reviewed');check.checked=c.rulesReviewed;check.addEventListener('change',()=>{c.rulesReviewed=check.checked;renderResults();});const lab=label('Rules reviewed for this scenario',check.id);lab.prepend(check);rules.append(lab,el('p','For each rule type: one AND group per line; within a line separate OR options using |. Example: EX 101 | EX 102 on one line, EX 110 on another line. Leave empty only if no modeled rule of that type applies.','muted'));
 for(const [key,txt] of [['pre','Prerequisites: must be completed in an earlier term'],['preOrCo','Prerequisite or concurrent: earlier or same term'],['co','Strict corequisites: same term']])rules.append(field(c.id+'-'+key,txt,c[key],{multi:true},v=>c[key]=v));
 d.append(rules,field(c.id+'-notes','Course-specific assumptions and exclusions',c.notes,{multi:true},v=>c.notes=v),button('Remove course',()=>{if(window.confirm('Remove this course and its rotation assumptions?')){M.remove(state,c.id);renderAll();$('rot-add-course').focus();}}));host.append(d);
 }$('rot-add-course').disabled=state.courses.length>=M.MAX_COURSES;
}
function renderPools(){
 const host=$('rot-pools');host.replaceChildren();
 for(const p of state.pools){const d=el('details',null,'rotation-editor');d.open=true;const sum=el('summary',poolName(p));d.append(sum);const g=el('div',null,'rotation-fields');g.append(field(p.id+'-label','Generic resource pool label',p.label,{maxLength:160},v=>{p.label=v;sum.textContent=poolName(p);refreshPoolOptions();}),selectField(p.id+'-kind','Resource type',[['Primary teaching','Primary teaching'],['Instructional support','Instructional support']],p.kind,(v,n)=>{if(v===p.kind)return;const assigned=state.courses.some(c=>c.offerings.some(o=>o.primary===p.id||o.support===p.id));if(assigned&&!window.confirm('Changing this pool type will clear its existing offering assignments. Continue?')){n.value=p.kind;return;}p.kind=v;for(const c of state.courses)for(const o of c.offerings){if(o.primary===p.id)o.primary='';if(o.support===p.id)o.support='';}renderAll();$(p.id+'-kind').focus();}));d.append(g);
 const budgets=el('div',null,'rotation-fields');for(const t of M.terms(state))budgets.append(field(p.id+'-budget-'+t.index,'Available load · '+t.label,p.available[t.index],{number:true,max:100000},v=>p.available[t.index]=v));
 d.append(el('h4','Available workload budget by term'),budgets,field(p.id+'-notes','Pool expertise, workload basis and assumptions',p.notes,{multi:true},v=>p.notes=v),button('Remove resource pool',()=>{if(window.confirm('Remove this pool and clear its existing offering assignments?')){M.remove(state,p.id);renderAll();$('rot-add-pool').focus();}}));host.append(d);
 }$('rot-add-pool').disabled=state.pools.length>=M.MAX_POOLS;
}
function table(headers,rows,caption){const t=el('table',null,'rotation-table');if(caption)t.append(el('caption',caption));const head=el('thead'),h=el('tr');for(const title of headers){const cell=el('th',title);cell.scope='col';h.append(cell);}head.append(h);t.append(head);const body=el('tbody');for(const row of rows){const tr=el('tr');row.forEach((value,i)=>{const cell=el(i?'td':'th',String(value??''));if(!i)cell.scope='row';tr.append(cell);});body.append(tr);}t.append(body);return t;}
function renderGrid(){
 const host=$('rot-grid');host.replaceChildren();poolSelects=[];
 if(!state.courses.length){host.append(el('p','Add courses to build a rotation.'));return;}
 const ts=M.terms(state),t=el('table',null,'rotation-table rotation-matrix');t.append(el('caption','Planned course sections by term, with seats and resource assignments'));
 const head=el('thead'),hr=el('tr');for(const v of ['Course',...ts.map(x=>x.label)]){const th=el('th',v);th.scope='col';hr.append(th);}head.append(hr);t.append(head);const body=el('tbody');
 for(const c of state.courses){const tr=el('tr'),th=el('th'),title=el('span',courseName(c));th.scope='row';courseLabels.push({node:title,course:c});th.append(title,el('p',c.role,'muted'),button('Mark empty terms as zero',()=>{if(!window.confirm('Set only completely empty offering cells for this course to zero sections?'))return;let count=0;for(const o of c.offerings)if(Object.values(o).every(v=>v===null||v==='')){o.sections=0;count++;}renderAll();status(count+' empty offering cell(s) set to zero.');}));tr.append(th);
 for(const term of ts){const i=term.index,o=c.offerings[i],td=el('td'),prefix=c.id+'-off-'+i;
  td.append(field(prefix+'-sections','Sections',o.sections,{number:true,integer:true,max:10000},v=>o.sections=v));const detail=el('details');detail.append(el('summary','Seats and staffing'));
  detail.append(field(prefix+'-seats','Total seats',o.seats,{number:true,integer:true,max:100000},v=>o.seats=v),field(prefix+'-demand','Projected demand',o.demand,{number:true,integer:true,max:100000},v=>o.demand=v));
  for(const [slot,kind] of [['primary','Primary teaching'],['support','Instructional support']]){const wrap=selectField(prefix+'-'+slot,kind+' pool',poolOptions(kind),o[slot],v=>{o[slot]=v;renderResults();});poolSelects.push({node:wrap.querySelector('select'),kind,offering:o,slot});detail.append(wrap);}td.append(detail);tr.append(td);
 }body.append(tr);}t.append(body);host.append(t);
}
const val=v=>v===null?'Unknown':String(Number(v.toFixed(6)));
function renderResults(){
 try{const e=M.evaluate(state);window.AtlasDegreeContext.render($('rot-degree-context'),state.degreeContext,state,'rotation');$('rot-summary').textContent=e.conflicts+' known conflict(s) · '+e.reviews+' review item(s). Findings describe this scenario only.';
 $('rot-path').replaceChildren(table(['Term','Pathway courses','Known pathway credits','Courses with unknown credits','Known planned sections','Unknown offering counts'],e.path.map(r=>[r.label,r.courses,val(r.credits),r.unknownCredits,r.sections,r.unknownOfferings]),'Student pathway and unit offerings'));
 const rows=e.pools.flatMap(p=>p.terms.map(t=>[p.label||p.id,p.kind,t.label,val(t.available),val(t.knownLoad),t.unknownLoad,t.available===null||t.unknownLoad?'Incomplete':val(t.available-t.knownLoad)]));
 $('rot-resources').replaceChildren(rows.length?table(['Resource pool','Type','Term','Entered budget','Known allocated load','Unknown load assignments','Known remaining budget'],rows,'Instructional resource assumptions'):el('p','No resource pools entered.'));
 for(const [id,level] of [['rot-conflicts','Conflict'],['rot-reviews','Review']]){const list=e.issues.filter(x=>x.level===level);$(id).replaceChildren(list.length?table(['Category','Course or pool','Term','Finding'],list.map(x=>[x.category,x.course,x.term,x.message]),level==='Conflict'?'Known conflicts in entered assumptions':'Unresolved assumptions'):el('p',level==='Conflict'?'No conflicts detected in the entered assumptions. This is not a feasibility determination.':'No review items detected by these limited checks.'));}
 $('rot-review-label').textContent='Unresolved assumptions and items to review ('+e.reviews+')';
 }catch(e){$('rot-summary').textContent='Scenario could not be evaluated: '+e.message;}
}
function renderAll(){courseLabels=[];poolSelects=[];renderCourses();renderPools();renderGrid();renderResults();}
$('rot-add-course').addEventListener('click',()=>{const c=M.addCourse(state);renderAll();$(c.id+'-code').focus();});
$('rot-add-pool').addEventListener('click',()=>{const p=M.addPool(state);renderAll();$(p.id+'-label').focus();});
function download(content,type,name){try{const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Download requested. Check your downloads before leaving.');}catch(e){status('Download unavailable: '+e.message);}}
$('rot-save').addEventListener('click',()=>{try{download(JSON.stringify(M.validate(state),null,2)+'\n','application/json;charset=utf-8','atlas-rotation-scenario.json');}catch(e){status(e.message);}});
$('rot-csv').addEventListener('click',()=>{try{download(M.csv(state),'text/csv;charset=utf-8','atlas-course-rotation.csv');}catch(e){status(e.message);}});
$('rot-findings-csv').addEventListener('click',()=>{try{download(M.findingsCsv(state),'text/csv;charset=utf-8','atlas-rotation-findings.csv');}catch(e){status(e.message);}});
$('rot-restore').addEventListener('click',()=>{try{const raw=$('rot-restore-text').value;if(raw.length>2000000)throw Error('Scenario exceeds the restore size limit.');const next=M.validate(JSON.parse(raw));if(!window.confirm('Replace the current scenario? Save a copy first if needed.'))return;state=next;syncMeta();renderAll();$('rot-restore-text').value='';projectBinding?.flush();status('Working scenario restored.');}catch(e){status('Scenario was not restored: '+e.message+' Current entries are unchanged.');}});
let printOpen=null;window.addEventListener('beforeprint',()=>{if(embedded&&(root.hidden||root.closest('[hidden]')||getComputedStyle(root).display==='none'))return;const ds=[...root.querySelectorAll(embedded?'details':'main details')];if(printOpen===null)printOpen=ds.map(d=>[d,d.open]);ds.forEach(d=>d.open=true);});window.addEventListener('afterprint',()=>{if(printOpen)printOpen.forEach(([d,open])=>d.open=open);printOpen=null;});
$('rot-print').addEventListener('click',()=>window.print());
$('rot-example').addEventListener('click',()=>{if(!window.confirm('Replace the current entries with a fictional example? Save your working scenario first if needed.'))return;
 const s=M.empty();M.resize(s,4);s.unit='Illustrative academic unit';s.scope='Illustrative two-year pathway';s.edition='Example only';s.creditLimit=15;s.loadUnit='Section equivalents (illustrative)';s.assumptions='Fictional inputs for learning the planner. Demand refers to total projected course enrollments for the term. Other degree requirements and detailed staffing are not modeled.';
 const p=M.addPool(s);p.label='Primary instructional pool';p.available=[2,1,2,2];const support=M.addPool(s);support.label='Lab support pool';support.kind='Instructional support';support.available=[1,1,1,1];
 for(const [code,title,term,role,pre,co] of [['EX 101','Foundations',0,'Required','',''],['EX 201','Methods',1,'Required','EX 101',''],['EX 301','Advanced applications',2,'Required','EX 201','EX 301L'],['EX 301L','Applications lab',2,'Required','','EX 301'],['EX 410','Capstone',3,'Required','EX 301',''],['EX 110','Service course',null,'Other offering','','']]){
  const c=M.addCourse(s);c.code=code;c.title=title;c.term=term;c.role=role;c.credits=code.endsWith('L')?1:3;c.rulesReviewed=true;c.pre=pre;c.co=co;c.primaryUnits=1;c.supportUnits=code.endsWith('L')?1:0;c.offerings.forEach(o=>o.sections=0);
  const t=term===null?1:term;if(code==='EX 301L')continue;
  Object.assign(c.offerings[t],{sections:1,seats:20,demand:code==='EX 201'?25:18,primary:p.id,support:c.supportUnits?support.id:''});
 }
 state=M.validate(s);syncMeta();renderAll();status('Illustrative example loaded. Review the known conflicts and try changing its assumptions.');
});
syncMeta();renderAll();
if(embedded&&window.AtlasProject&&window.AtlasToolProject)projectBinding=window.AtlasToolProject.bind({root,keys:['rotation'],read:()=>({rotation:M.validate(state)}),apply:records=>{state=records.rotation?M.validate(records.rotation):M.empty();syncMeta();renderAll();$('rot-restore-text').value='';status('');},onError:error=>status('This scenario change could not be saved to the project: '+error.message)});
})();
