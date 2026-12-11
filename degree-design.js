(function(){'use strict';
const M=window.AtlasDegreeDesign,R=window.AtlasRotation,A=window.AtlasCurriculumMap,$=id=>document.getElementById(id);
let state=M.empty(),baseline=null,labels=[];
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn)=>{const n=el('button',text);n.type='button';n.addEventListener('click',fn);return n;};
const status=t=>{$('degree-status').textContent=t;};
const name=c=>[c.kind==='Credit block'?'Credit block':c.code.trim(),c.title.trim()].filter(Boolean).join(' · ')||'Unnamed entry '+c.id;
const pairs=a=>a.map(x=>[x,x]);
function label(text,id){const n=el('label',text);n.htmlFor=id;return n;}
function field(id,title,value,opts,change){
 const w=el('div',null,'rotation-field'),n=el(opts.multi?'textarea':'input');n.id=id;n.value=String(value??'');
 if(opts.multi){n.rows=3;n.maxLength=2000;}else if(opts.num){n.type='number';n.min=0;n.max=opts.max||300;n.step=opts.int?'1':'any';n.placeholder='Unknown';}else{n.type='text';n.maxLength=opts.max||240;}
 if(opts.num)n.addEventListener('change',()=>{let v=n.value.trim()===''?null:Number(n.value);if(v!==null&&(!Number.isFinite(v)||v<0||v>Number(n.max)||(opts.int&&!Number.isInteger(v)))){n.value=String(value??'');status('Invalid '+title+'. Previous value retained.');return;}value=v;change(v);results();});
 else{n.addEventListener('input',()=>change(n.value));n.addEventListener('change',results);}
 w.append(label(title,id),n);return w;
}
function select(id,title,opts,value,change){const w=el('div',null,'rotation-field'),n=el('select');n.id=id;for(const [v,t] of opts){const o=el('option',t);o.value=v;n.append(o);}n.value=value;n.addEventListener('change',()=>change(n.value));w.append(label(title,id),n);return w;}
const meta={unit:'unit',program:'program',edition:'edition',route:'route',year:'startYear',season:'startSeason',horizon:'horizon',total:'totalMin',upper:'upperMin','term-limit':'termLimit',assumptions:'assumptions',overlap:'overlapNotes'};
function sync(){for(const [id,k] of Object.entries(meta))$('degree-'+id).value=String(state[k]??'');}
function relabel(){for(const [n,c] of labels)n.textContent=name(c);}
for(const id of ['unit','program','edition','route','assumptions','overlap']){$('degree-'+id).addEventListener('input',e=>state[meta[id]]=e.target.value);$('degree-'+id).addEventListener('change',results);}
for(const [id,max] of [['total',300],['upper',300],['term-limit',100]])$('degree-'+id).addEventListener('change',e=>{const n=e.target,v=n.value.trim()===''?null:Number(n.value);if(v!==null&&(!Number.isFinite(v)||v<0||v>max)){n.value=String(state[meta[id]]??'');status('Invalid credit value.');return;}state[meta[id]]=v;results();});
$('degree-year').addEventListener('change',()=>{const v=Number($('degree-year').value);if(!Number.isInteger(v)||v<1900||v>2190){sync();status('Enter a valid year.');return;}state.startYear=v;render();});
$('degree-season').addEventListener('change',()=>{state.startSeason=$('degree-season').value;render();});
$('degree-horizon').addEventListener('change',()=>{try{M.resize(state,Number($('degree-horizon').value));render();}catch(e){sync();status(e.message);}});
function repeatEditor(c){
 const box=el('details',null,'rotation-rule-box'),head=el('summary','Repeatable enrollment (optional)');box.append(head);box.open=c.extraEnrollments.length>0;
 box.append(el('p','Use only for coursework confirmed as repeatable for degree credit. Keep one course identity. Enter the cumulative limit and source/approval basis, then add the other enrollment terms and credits.','muted'));
 const g=el('div',null,'rotation-fields');g.append(field(c.id+'-repeat-limit','Cumulative credit limit',c.repeatLimit,{num:true,max:300},v=>c.repeatLimit=v),field(c.id+'-repeat-basis','Repeatability rule or approval source',c.repeatBasis,{max:1000},v=>c.repeatBasis=v));box.append(g);
 const ts=[['','Unplaced'],['-1','Prior credit'],...M.terms(state).map(t=>[String(t.index),t.label])];
 c.extraEnrollments.forEach((e,i)=>{const row=el('div',null,'rotation-fields');row.append(select(c.id+'-repeat-term-'+i,'Additional enrollment '+(i+1)+' placement',ts,String(e.term??''),v=>{e.term=v===''?null:Number(v);results();}),field(c.id+'-repeat-credits-'+i,'Additional credits',e.credits,{num:true,max:100},v=>e.credits=v),button('Remove enrollment '+(i+1),()=>{c.extraEnrollments.splice(i,1);render();}));box.append(row);});
 const add=button('Add another enrollment',()=>{c.extraEnrollments.push({term:null,credits:null});render();$(c.id+'-repeat-term-'+(c.extraEnrollments.length-1)).focus();});add.disabled=c.extraEnrollments.length>=8;box.append(add);return box;
}
function render(){
 labels=[];const courses=$('degree-courses'),groups=$('degree-groups');courses.replaceChildren();groups.replaceChildren();
 const placements=[...pairs(M.PLACEMENTS),...M.terms(state).map(t=>['term:'+t.index,t.label])];
 for(const c of state.courses){
  const d=el('details',null,'rotation-editor'),h=el('summary',name(c));d.open=true;d.append(h);labels.push([h,c]);const g=el('div',null,'rotation-fields');
  if(c.kind==='Course')g.append(field(c.id+'-code','Course code',c.code,{max:48},v=>{c.code=v;relabel();}));
  g.append(field(c.id+'-title',c.kind==='Course'?'Course title':'Credit block description',c.title,{},v=>{c.title=v;relabel();}),field(c.id+'-credits','Credits',c.credits,{num:true,max:100},v=>c.credits=v),select(c.id+'-level','Credit level',pairs(M.LEVELS),c.level,v=>{c.level=v;results();}),select(c.id+'-stage','Educational function',pairs(M.STAGES),c.stage,v=>{c.stage=v;results();}),select(c.id+'-placement','Pathway placement',placements,c.placement==='Term'?'term:'+c.term:c.placement,v=>{c.placement=v.startsWith('term:')?'Term':v;c.term=c.placement==='Term'?Number(v.slice(5)):null;results();}));
  if(c.kind==='Course'){g.append(field(c.id+'-bundle','Linked selection key (optional)',c.bundle,{max:80},v=>c.bundle=v));}d.append(g);if(c.kind==='Course')d.append(repeatEditor(c));d.append(field(c.id+'-notes','Assumptions and notes',c.notes,{multi:true},v=>c.notes=v),button('Remove entry',()=>{if(window.confirm('Remove this entry and its requirement memberships?')){M.remove(state,c.id);render();$('degree-add-course').focus();}}));courses.append(d);
 }
 for(const g of state.groups){
  const d=el('details',null,'rotation-editor'),h=el('summary',g.name);d.open=true;d.append(h);const grid=el('div',null,'rotation-fields');
  grid.append(field(g.id+'-name','Requirement group name',g.name,{max:160},v=>{g.name=v;h.textContent=v;}),select(g.id+'-mode','Requirement rule',pairs(M.MODES),g.mode,v=>{g.mode=v;render();$(g.id+'-mode').focus();}));
  if(g.mode==='Minimum selection')grid.append(field(g.id+'-count','Minimum selected entries',g.minCount,{num:true,int:true,max:60},v=>g.minCount=v),field(g.id+'-credits','Minimum selected credits',g.minCredits,{num:true},v=>g.minCredits=v));
  grid.append(select(g.id+'-count-unit','Count requirement selections by',[['Entries','Individual entries'],['Linked selections','Complete linked selections']],g.countUnit,v=>{g.countUnit=v;results();}));
  d.append(grid,el('h4','Eligible entries'));const box=el('div',null,'degree-members');
  for(const c of state.courses){const id=g.id+'-'+c.id,lab=el('label'),n=el('input'),t=el('span',name(c));n.type='checkbox';n.id=id;n.checked=g.members.includes(c.id);n.addEventListener('change',()=>{if(n.checked&&!g.members.includes(c.id))g.members.push(c.id);else if(!n.checked)g.members=g.members.filter(x=>x!==c.id);results();});lab.htmlFor=id;lab.append(n,t);box.append(lab);labels.push([t,c]);}
  d.append(box,el('h4','Prohibit overlap with these requirement groups'),el('p','Selected entries in this group are counted toward it. Remove entries from its membership if you do not intend to count them here. Use overlap restrictions only where an applicable rule explicitly prohibits the same entry from being counted in both groups. The restriction applies in both directions.','muted'));
  const exclusions=el('div',null,'degree-members');for(const other of state.groups.filter(x=>x.id!==g.id)){const id=g.id+'-exclusive-'+other.id,n=el('input'),lab=el('label');n.type='checkbox';n.id=id;n.checked=g.exclusiveWith.includes(other.id);n.addEventListener('change',()=>{if(n.checked&&!g.exclusiveWith.includes(other.id))g.exclusiveWith.push(other.id);else if(!n.checked)g.exclusiveWith=g.exclusiveWith.filter(x=>x!==other.id);results();});lab.htmlFor=id;lab.append(n,el('span',other.name||other.id));exclusions.append(lab);}d.append(exclusions);d.append(field(g.id+'-notes','Requirement details and restrictions not modeled',g.notes,{multi:true},v=>g.notes=v),button('Remove requirement group',()=>{if(window.confirm('Remove this group? Course entries remain.')){M.remove(state,g.id);render();$('degree-add-group').focus();}}));groups.append(d);
 }
 $('degree-add-course').disabled=state.courses.length>=M.MAX_COURSES;$('degree-add-block').disabled=state.courses.length>=M.MAX_COURSES;$('degree-add-group').disabled=state.groups.length>=M.MAX_GROUPS;results();
}
function table(headers,rows,caption){const t=el('table',null,'rotation-table'),h=el('thead'),hr=el('tr');if(caption)t.append(el('caption',caption));for(const x of headers){const n=el('th',x);n.scope='col';hr.append(n);}h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');row.forEach((v,i)=>{const n=el(i?'td':'th',String(v??''));if(!i)n.scope='row';tr.append(n);});b.append(tr);}t.append(b);return t;}
const val=v=>v===null?'Not specified':String(Number(v.toFixed(6)));
function metric(title,value,sub){const n=el('div',null,'degree-metric');n.append(el('p',title,'muted'),el('strong',String(value)),el('p',sub,'muted'));return n;}
function results(){try{
 const a=M.analyze(state);
 $('degree-summary').replaceChildren(metric('Known unique selected credits',val(a.total.known),'Minimum: '+val(state.totalMin)+'; '+a.total.unknown+' unknown entries'),metric('Known prior credits',val(a.prior.known),a.prior.unknown+' unknown entries'),metric('Known planned-term credits',val(a.planned.known),val(a.unplaced.known)+' known unplaced credits'),metric('Known upper-division credits',val(a.upper.known),'Minimum: '+val(state.upperMin)+'; '+a.levelUnknown+' unknown levels'),metric('Known conflicts',a.conflicts,'Modeled contradictions'),metric('Review items',a.reviews,'Unresolved assumptions'));
 $('degree-group-results').replaceChildren(a.groupRows.length?table(['Requirement','Rule','Eligible','Selected','Known credits','Unknown credits','Minimum entries','Minimum credits','Finding'],a.groupRows.map(g=>[g.name,g.mode,g.candidates,g.selected,val(g.knownCredits),g.unknownCredits,val(g.minCount),val(g.minCredits),g.status]),'Requirement groups'):el('p','No groups entered.'));
 $('degree-stages').replaceChildren(table(['Educational function','Selected entries','Known credits','Unknown credit entries'],a.stageRows.map(r=>[r.stage,r.count,val(r.known),r.unknown]),'Unique credits by educational function'));
 $('degree-terms').replaceChildren(table(['Term','Selected entries','Known credits','Unknown credit entries'],[['Prior credit',a.prior.count,val(a.prior.known),a.prior.unknown],...a.termRows.map(r=>[r.label,r.count,val(r.known),r.unknown]),['Unplaced',a.unplaced.count,val(a.unplaced.known),a.unplaced.unknown]],'Student pathway'));
 $('degree-overlaps').replaceChildren(a.overlaps.length?table(['Entry','Requirement memberships','Credits counted once'],a.overlaps.map(r=>[r.course,r.groups.join('; '),r.credits===null?'Unknown':val(r.credits)]),'Overlap review; verify institutional rules'):el('p','No selected entry has multiple recorded memberships.'));
 $('degree-issues').replaceChildren(a.issues.length?table(['Level','Category','Finding'],a.issues.map(i=>[i.level,i.category,i.message]),'Conflicts and unresolved information'):el('p','No modeled issues detected. Not an approval determination.'));
 if(!baseline){$('degree-comparison').replaceChildren(el('p','Capture a baseline to compare it with the current scenario.'));return;}
 const b=M.compare(baseline,state),desc=s=>[s.program,s.route,s.edition].filter(Boolean).join(' · ')||'Untitled scenario';$('degree-comparison').replaceChildren(table(['Measure','Baseline','Current','Change'],b.rows.map(([n,x,y])=>[n,val(x),val(y),val(y-x)]),'Baseline: '+desc(b.baseline)+' | Current: '+desc(b.current)));
 }catch(e){$('degree-summary').replaceChildren(el('p','Scenario could not be evaluated: '+e.message));for(const id of ['degree-group-results','degree-stages','degree-terms','degree-overlaps','degree-issues','degree-comparison'])$(id).replaceChildren();}
}
$('degree-add-course').addEventListener('click',()=>{const c=M.addCourse(state);render();$(c.id+'-code').focus();});
$('degree-add-block').addEventListener('click',()=>{const c=M.addCourse(state);c.kind='Credit block';render();$(c.id+'-title').focus();});
$('degree-add-group').addEventListener('click',()=>{const g=M.addGroup(state);render();$(g.id+'-name').focus();});
$('degree-baseline').addEventListener('click',()=>{if(baseline&&!window.confirm('Replace baseline?'))return;baseline=M.validate(state);results();status('Baseline captured. Save a separate JSON copy to retain it.');});
$('degree-clear-baseline').addEventListener('click',()=>{baseline=null;results();status('Baseline cleared.');});
function download(data,type,file){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Download requested. Check your downloads before leaving.');}
function safe(fn){try{fn();}catch(e){status(e.message);}}
function json(data,file){download(JSON.stringify(data,null,2)+'\n','application/json;charset=utf-8',file);}
$('degree-save').addEventListener('click',()=>safe(()=>json(M.validate(state),'atlas-degree-scenario.json')));
$('degree-csv').addEventListener('click',()=>safe(()=>download(M.csv(state),'text/csv;charset=utf-8','atlas-degree-inventory.csv')));
$('degree-rotation').addEventListener('click',()=>safe(()=>{const s=M.rotationStarter(state,R);if(window.confirm('Export selected named courses? Credit blocks and rotation assumptions are not transferred.'))json(s,'atlas-rotation-starter.json');}));
$('degree-map').addEventListener('click',()=>safe(()=>{const s=M.mapStarter(state,A);if(window.confirm('Export selected named courses? Credit blocks and learning outcomes are not transferred.'))json(s,'atlas-learning-map-starter.json');}));
$('degree-restore').addEventListener('click',()=>safe(()=>{const raw=$('degree-restore-text').value;if(raw.length>2000000)throw Error('Saved scenario exceeds size limit.');const next=M.validate(JSON.parse(raw));if(!window.confirm('Replace current entries? Save a copy first if needed.'))return;state=next;sync();render();$('degree-restore-text').value='';status('Scenario restored. Comparison baseline, if any, remains unchanged.');}));
$('degree-print').addEventListener('click',()=>window.print());
let printState=null;window.addEventListener('beforeprint',()=>{const ds=[...document.querySelectorAll('main details')];printState=ds.map(d=>[d,d.open]);ds.forEach(d=>d.open=true);});window.addEventListener('afterprint',()=>{if(printState)printState.forEach(([d,o])=>d.open=o);printState=null;});
$('degree-example').addEventListener('click',()=>{if(!window.confirm('Replace entries with a fictional example? Save your work first.'))return;const s=M.empty();M.resize(s,4);Object.assign(s,{unit:'Illustrative academic unit',program:'Fictional degree design',edition:'Example only',route:'Illustrative transfer entry',totalMin:60,upperMin:18,termLimit:15,assumptions:'Fictional thresholds, not UNM requirements.',overlapNotes:'EX 210 belongs to both foundations and methods; verify overlap rules.'});
for(const [kind,code,title,credits,level,stage,placement,term] of [['Credit block','','Prior general education',30,'Lower division','General education','Prior credit',null],['Course','EX 101','Foundations',3,'Lower division','Shared foundations','Prior credit',null],['Course','EX 210','Methods',3,'Lower division','Intermediate development','Term',0],['Course','EX 310','Theory',3,'Upper division','Advanced study','Term',1],['Course','EX 320','Specialization A',3,'Upper division','Specialization','Term',1],['Course','EX 330','Specialization B',3,'Upper division','Specialization','Not selected',null],['Course','EX 410','Applied project',3,'Upper division','Experiential / culminating learning','Term',3],['Credit block','','Electives to resolve',9,'Unknown','Free electives','Unplaced',null]])Object.assign(M.addCourse(s),{kind,code,title,credits,level,stage,placement,term});
for(const [name,mode,count,credits,indices] of [['General education and electives','All listed',null,null,[0,7]],['Shared foundations','All listed',null,null,[1,2]],['Methods and theory','All listed',null,null,[2,3]],['Specialization choice','Minimum selection',1,3,[4,5]],['Culminating experience','All listed',null,null,[6]]])Object.assign(M.addGroup(s),{name,mode,minCount:count,minCredits:credits,members:indices.map(i=>s.courses[i].id)});
state=M.validate(s);baseline=null;sync();render();status('Fictional example loaded. Review the credit and placement findings.');});
sync();render();
})();