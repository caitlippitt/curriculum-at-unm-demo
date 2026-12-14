(function(){'use strict';
const embedded=document.documentElement.dataset.atlasHub==='true',root=embedded?document.getElementById('native-mapping'):document;
if(!root||root.dataset?.atlasMappingBound)return;if(embedded)root.dataset.atlasMappingBound='true';
const M=window.AtlasCurriculumMap,dynamicId=id=>embedded?'map-'+id:id,$=id=>embedded?(root.querySelector('[id="'+id+'"]')||root.querySelector('[id="'+dynamicId(id)+'"]')):document.getElementById(id);
let state=M.empty(),projectBinding=null;let cellControls=[],courseHeadings=[],outcomeHeadings=[];
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;}
function label(text,id){const n=el('label',text);n.htmlFor=id;return n;}
function button(text,action){const b=el('button',text);b.type='button';b.addEventListener('click',action);return b;}
function field(id,title,value,max,multiline,change){const wrap=el('div',null,'map-field'),input=el(multiline?'textarea':'input');input.id=dynamicId(id);input.value=value;input.maxLength=max;if(multiline)input.rows=3;else input.type='text';input.addEventListener('input',()=>change(input.value));wrap.append(label(title,input.id),input);return wrap;}
function select(id,title,values,value,change){const wrap=el('div',null,'map-field'),s=el('select');s.id=dynamicId(id);for(const v of values){const o=el('option',v);o.value=v;s.append(o);}s.value=value;s.addEventListener('change',()=>change(s.value));wrap.append(label(title,s.id),s);return wrap;}
const courseName=c=>[c.code.trim(),c.title.trim()].filter(Boolean).join(' · ')||'Unnamed course '+c.id.slice(1);
const outcomeName=o=>o.label.trim()||'Unnamed outcome '+o.id.slice(1);
function status(message){$('map-status').textContent=message;}
function syncMeta(){for(const k of ['unit','program','edition'])$('map-'+k).value=state[k];}
for(const k of ['unit','program','edition'])$('map-'+k).addEventListener('input',e=>{state[k]=e.target.value;});
function refreshLabels(){
 for(const {node,row} of courseHeadings)node.textContent=courseName(row)+' · '+row.role;
 for(const {node,row} of outcomeHeadings){node.textContent=outcomeName(row);node.title=row.statement;}
 for(const {course,outcome,stage,artifact} of cellControls){stage.setAttribute('aria-label',courseName(course)+' — '+outcomeName(outcome)+': learning stage');artifact.setAttribute('aria-label',courseName(course)+' — '+outcomeName(outcome)+': demonstration evidence');}
}
function renderEditors(){
 const courses=$('map-courses'),outcomes=$('map-outcomes');courses.replaceChildren();outcomes.replaceChildren();
 for(const c of state.courses){
  const panel=el('fieldset',null,'map-editor');panel.append(el('legend','Course '+c.id.slice(1)));
  const grid=el('div',null,'map-editor-grid');
  grid.append(field(c.id+'-code','Course code',c.code,48,false,v=>{c.code=v;refreshLabels();}),field(c.id+'-title','Course title',c.title,240,false,v=>{c.title=v;refreshLabels();}),select(c.id+'-role','Role in this pathway',M.roles,c.role,v=>{c.role=v;refreshLabels();renderSummary();}),field(c.id+'-pathway','Pathway or choice-set context',c.pathway,240,false,v=>{c.pathway=v;}));
  panel.append(grid,button('Remove course',()=>{if(!window.confirm('Remove this course and its mapped relationships?'))return;M.remove(state,c.id);renderAll();$('map-add-course').focus();}));courses.append(panel);
 }
 for(const o of state.outcomes){
  const panel=el('fieldset',null,'map-editor');panel.append(el('legend','Learning outcome '+o.id.slice(1)));
  panel.append(field(o.id+'-label','Short outcome label',o.label,80,false,v=>{o.label=v;refreshLabels();renderSummary();}),field(o.id+'-statement','Full program learning outcome',o.statement,1500,true,v=>{o.statement=v;refreshLabels();}),button('Remove outcome',()=>{if(!window.confirm('Remove this learning outcome and its mapped relationships?'))return;M.remove(state,o.id);renderAll();$('map-add-outcome').focus();}));outcomes.append(panel);
 }
 $('map-add-course').disabled=state.courses.length>=M.MAX_COURSES;$('map-add-outcome').disabled=state.outcomes.length>=M.MAX_OUTCOMES;
}
function renderMatrix(){
 const wrap=$('map-matrix');wrap.replaceChildren();cellControls=[];courseHeadings=[];outcomeHeadings=[];
 if(!state.courses.length||!state.outcomes.length){wrap.append(el('p','Add at least one course and one learning outcome to build your matrix.'));return;}
 const table=el('table',null,'map-matrix-table'),caption=el('caption','Course-to-outcome learning alignment matrix');table.append(caption);
 const head=el('thead'),hr=el('tr'),corner=el('th','Course / role');corner.scope='col';hr.append(corner);
 for(const o of state.outcomes){const th=el('th',outcomeName(o));th.scope='col';th.title=o.statement;outcomeHeadings.push({node:th,row:o});hr.append(th);}head.append(hr);table.append(head);
 const body=el('tbody');
 for(const c of state.courses){const tr=el('tr'),th=el('th',courseName(c)+' · '+c.role);th.scope='row';courseHeadings.push({node:th,row:c});tr.append(th);
  for(const o of state.outcomes){const td=el('td'),saved=M.cell(state,c.id,o.id),s=el('select'),a=el('textarea');s.id='map-stage-'+c.id+'-'+o.id;a.id='map-artifact-'+c.id+'-'+o.id;a.rows=2;a.maxLength=500;a.placeholder='Candidate assessment artifact';a.value=saved.artifact;a.hidden=saved.stage!=='D';a.disabled=a.hidden;
   for(const v of M.stages){const option=el('option',v?v+' · '+M.stageNames[v]:M.stageNames[v]);option.value=v;s.append(option);}s.value=saved.stage;td.dataset.stage=saved.stage;
   s.addEventListener('change',()=>{const next=s.value;if(next!=='D'&&a.value.trim()&&!window.confirm('Changing the stage removes the recorded demonstration artifact. Continue?')){s.value=M.cell(state,c.id,o.id).stage;return;}if(next!=='D')a.value='';M.setCell(state,c.id,o.id,next,a.value);a.hidden=next!=='D';a.disabled=a.hidden;td.dataset.stage=next;renderSummary();});
   a.addEventListener('input',()=>{const before=M.cell(state,c.id,o.id).artifact.trim().length>0;M.setCell(state,c.id,o.id,s.value,a.value);if(before!==(a.value.trim().length>0))renderSummary();});
   cellControls.push({course:c,outcome:o,stage:s,artifact:a});td.append(s,a);tr.append(td);
  }body.append(tr);
 }table.append(body);wrap.append(table);refreshLabels();
}
function counts(v){return 'I: '+v.I+' · R: '+v.R+' · D: '+v.D;}
function renderSummary(){
 window.AtlasDegreeContext.render($('map-degree-context'),state.degreeContext,state,'mapping');
 const host=$('map-summary');host.replaceChildren();const rows=M.summarize(state);
 if(!rows.length||!state.courses.length){host.append(el('p','Coverage counts will appear when courses and outcomes have been entered.'));return;}
 const sc=el('div',null,'map-scroll'),t=el('table',null,'map-summary-table'),head=el('thead'),hr=el('tr');for(const title of ['Learning outcome','All entered courses','Required courses','Choice / elective courses','Undecided courses','Questions to investigate']){const th=el('th',title);th.scope='col';hr.append(th);}head.append(hr);t.append(head);
 const body=el('tbody');
 for(const x of rows){const tr=el('tr'),th=el('th',x.label.trim()||'Unnamed outcome '+x.id.slice(1));th.scope='row';tr.append(th,el('td',counts(x.all)),el('td',counts(x.required)),el('td',counts(x.optional)),el('td',counts(x.unknown)));
  const questions=[];if(x.all.I+x.all.R+x.all.D===0)questions.push('No mapped learning yet.');else {if(!x.all.I)questions.push('No introduction recorded.');if(!x.all.R)questions.push('No reinforcement recorded.');if(!x.all.D)questions.push('No demonstration recorded.');}
  if(!x.required.D)questions.push('No demonstration recorded in courses marked required for every student.');
  if(x.all.D>x.artifacts)questions.push((x.all.D-x.artifacts)+' demonstration mapping(s) lack an assessment artifact.');
  if(x.required.D&&!x.requiredArtifacts)questions.push('No assessment artifact recorded for required-course demonstration.');
  if(x.unknown.I+x.unknown.R+x.unknown.D)questions.push('Confirm requirement status of undecided courses.');
  tr.append(el('td',questions.join(' ')||'No listed coverage prompt triggered; still review sequence and evidence.'));body.append(tr);
 }t.append(body);sc.append(t);host.append(sc);
}
function renderAll(){renderEditors();renderMatrix();renderSummary();window.AtlasLearningEditor?.refresh();}
$('map-add-course').addEventListener('click',()=>{const c=M.addCourse(state);renderAll();$(c.id+'-code').focus();});
$('map-add-outcome').addEventListener('click',()=>{const o=M.addOutcome(state);renderAll();$(o.id+'-label').focus();});
function download(data,type,name){try{const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Download requested. Check your downloads before leaving.');}catch(e){status('Download unavailable in this browser. Keep the page open and try another browser.');}}
$('map-save').addEventListener('click',()=>{try{download(JSON.stringify(M.validate(state),null,2)+'\n','application/json;charset=utf-8','curriculum-atlas-map.json');}catch(e){status(e.message);}});
$('map-csv').addEventListener('click',()=>{if(!state.courses.length||!state.outcomes.length){status('Add courses and outcomes before exporting a matrix.');return;}try{download(M.csv(state),'text/csv;charset=utf-8','curriculum-atlas-learning-map.csv');}catch(e){status(e.message);}});
$('map-restore').addEventListener('click',()=>{try{const raw=$('map-restore-text').value;if(raw.length>1000000)throw Error('The saved map exceeds the restore size limit.');const next=M.validate(JSON.parse(raw));if((state.courses.length||state.outcomes.length||state.unit||state.program||state.edition)&&!window.confirm('Replace the current working map? Save a copy first if you need it.'))return;state=next;syncMeta();renderAll();$('map-restore-text').value='';projectBinding?.flush();status('Working map restored.');}catch(e){status('Map was not restored: '+e.message+' Current entries are unchanged.');}});
$('map-print').addEventListener('click',()=>window.print());
syncMeta();renderAll();
if(embedded&&window.AtlasProject&&window.AtlasToolProject)projectBinding=window.AtlasToolProject.bind({root,keys:['mapping'],read:()=>({mapping:M.validate(state)}),apply:records=>{state=records.mapping?M.validate(records.mapping):M.empty();syncMeta();renderAll();$('map-restore-text').value='';status('');},onError:error=>status('This map change could not be saved to the project: '+error.message)});
})();
