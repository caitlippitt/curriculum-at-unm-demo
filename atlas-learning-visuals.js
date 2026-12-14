/* Read-only learning views of the shared, faculty-authored Atlas project. */
(function(root,factory){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./curriculum-map-model.js'):root.AtlasCurriculumMap);
 if(node)module.exports=api;else{root.AtlasLearningVisuals=api;api.mount(root);}
})(typeof window==='object'?window:globalThis,function(M){
 'use strict';
 const stageOrder=['I','R','D'];
 const stageTitles={I:'Introduce',R:'Reinforce',D:'Demonstrate'};
 const stageDescriptions={I:'Where a learning outcome is first introduced.',R:'Where students practice and deepen the learning.',D:'Where students demonstrate the learning.'};
 const courseTitle=c=>c.code.trim()||c.title.trim()||'Unnamed course '+c.id.slice(1);
 const outcomeTitle=o=>o.label.trim()||'Unnamed outcome '+o.id.slice(1);
 const clone=value=>JSON.parse(JSON.stringify(value));
 function derive(project,options={}){
  const state=project?.mapping?M.validate(project.mapping):M.empty(),mode=options.mode==='required'?'required':'all';
  const courses=state.courses.filter(c=>mode==='all'||c.role==='Required');
  const chosen=state.outcomes.find(o=>o.id===options.outcomeId)||state.outcomes[0]||null;
  const counts=M.summarize(state),byOutcome=new Map(counts.map(r=>[r.id,r]));
  const outcomes=state.outcomes.map(o=>{const summary=byOutcome.get(o.id),stages=mode==='required'?summary.required:summary.all;return {id:o.id,label:outcomeTitle(o),statement:o.statement,stages:{...stages},mapped:stages.I+stages.R+stages.D,unmapped:courses.length-stages.I-stages.R-stages.D,artifacts:mode==='required'?summary.requiredArtifacts:summary.artifacts};});
  const lanes=stageOrder.map(stage=>({stage,title:stageTitles[stage],description:stageDescriptions[stage],courses:[]})),unmapped=[];
  if(chosen)for(const course of courses){const cell=M.cell(state,course.id,chosen.id),row={id:course.id,label:courseTitle(course),title:course.title,code:course.code,role:course.role,pathway:course.pathway,stage:cell.stage,artifact:cell.stage==='D'?cell.artifact:'',artifactRecorded:cell.stage==='D'&&cell.artifact.trim().length>0};if(cell.stage)lanes.find(l=>l.stage===cell.stage).courses.push(row);else unmapped.push(row);}
  const selected=chosen?outcomes.find(o=>o.id===chosen.id):null;
  const degreeCourses=project?.degree?.courses||[];
  return {
   hasMapping:Boolean(project?.mapping),mode,state,courses:clone(courses),outcomes,selected,lanes,unmapped,
   totalCourses:state.courses.length,visibleCourses:courses.length,
   roles:{required:state.courses.filter(c=>c.role==='Required').length,choice:state.courses.filter(c=>c.role==='Choice or elective').length,undecided:state.courses.filter(c=>c.role==='Undecided').length},
   totalMappings:outcomes.reduce((n,o)=>n+o.mapped,0),totalArtifacts:outcomes.reduce((n,o)=>n+o.artifacts,0),
   selectedDegreeCourses:degreeCourses.filter(c=>c.kind==='Course'&&c.placement!=='Not selected').length,
   unselectedDegreeCandidates:degreeCourses.filter(c=>c.kind==='Course'&&c.placement==='Not selected').length
  };
 }
 function mount(global){
  const doc=global.document,P=global.AtlasProject,host=doc?.getElementById('learning-visual-overview');
  if(!doc||!P||!M||!host)return;
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  function button(text,section,cls='lv-action'){const n=el('button',text,cls);n.type='button';if(section)n.dataset.lvSection=section;return n;}
  function routeButton(text,view){const n=button(text);n.dataset.lvView=view;return n;}
  function details(key,text){const n=el('details',null,'lv-details');n.dataset.lvDisclosure=key;n.append(el('summary',text));return n;}
  function header(){const wrap=el('div',null,'lv-heading');wrap.append(el('h3','Where learning develops'),el('p','Select an outcome to see where students encounter, practice and demonstrate the learning.','lv-intro'));return wrap;}
  function roleLabel(role){return role==='Required'?'Marked required':role==='Choice or elective'?'Choice / elective':'Role undecided';}
  function courseCard(course,outcomeId){
   const card=el('div',null,'lv-course-card');card.dataset.lvCourse=course.id;
   const target=outcomeId?'map-stage-'+course.id+'-'+outcomeId:'map-'+course.id+'-role',edit=button('',target,'lv-course-edit');
   edit.append(el('strong',course.label||courseTitle(course)));
   if(course.code.trim()&&course.title.trim())edit.append(el('span',course.title,'lv-course-title'));
   edit.append(el('span',roleLabel(course.role),'lv-course-role lv-role-'+(course.role==='Required'?'required':course.role==='Choice or elective'?'choice':'undecided')));
   edit.setAttribute('aria-label',(outcomeId?'Edit learning mapping for ':'Review course role for ')+(course.label||courseTitle(course))+(outcomeId?' and '+(currentView?.selected?.label||'selected outcome'):'')+'; '+roleLabel(course.role));card.append(edit);
   if(course.stage==='D'){
    const artifact=button(course.artifactRecorded?'Assessment artifact recorded':'Add assessment artifact','map-artifact-'+course.id+'-'+outcomeId,'lv-artifact-action');
    artifact.dataset.lvArtifact=course.artifactRecorded?'recorded':'missing';card.append(artifact);
    if(course.artifactRecorded){const d=details('artifact-'+course.id+'-'+outcomeId,'Read the recorded artifact');d.append(el('p',course.artifact,'lv-artifact-text'));card.append(d);}
   }
   return card;
  }
  function courseCards(courses,outcomeId,key,limit=8){
   const grid=el('div',null,'lv-course-grid');for(const course of courses.slice(0,limit))grid.append(courseCard(course,outcomeId));
   if(courses.length>limit){const more=details(key,'Show '+(courses.length-limit)+' more '+(courses.length-limit===1?'course':'courses')),rest=el('div',null,'lv-course-grid');for(const course of courses.slice(limit))rest.append(courseCard(course,outcomeId));more.append(rest);grid.append(more);}return grid;
  }
  function empty(view){
   const panel=el('div',null,'lv-empty'),copy=el('div',null,'lv-empty-copy');
   copy.append(el('h4',view.totalCourses?'Connect these courses to learning outcomes.':'Bring courses and learning outcomes together.'));
   if(view.totalCourses)copy.append(el('p',view.totalCourses+' course '+(view.totalCourses===1?'entry is':'entries are')+' available in the learning map. Add the program’s actual learning outcomes to begin recording the relationships.'));
   else if(view.unselectedDegreeCandidates)copy.append(el('p',view.unselectedDegreeCandidates+' curriculum choices are outside the sample student pathway. They remain available here for learning outcome mapping.'));
   else copy.append(el('p','Select courses in Design, or add course entries in the map, then enter the program’s actual learning outcomes. No learning relationships have been inferred.'));
   const actions=el('div',null,'lv-actions');actions.append(button('Open outcome editor','map-add-outcome'));if(!view.totalCourses)actions.append(routeButton('Open Program map','plan'),button('Open course editor','map-add-course'));copy.append(actions);panel.append(copy);
   const stages=el('div',null,'lv-empty-stages');for(const stage of stageOrder){const item=el('div',null,'lv-empty-stage lv-stage-'+stage);item.append(el('span',stage,'lv-stage-symbol'),el('strong',stageTitles[stage]),el('p',stageDescriptions[stage]));stages.append(item);}panel.append(stages);
   if(view.totalCourses){const palette=details('empty-courses','Review '+view.totalCourses+' course roles');palette.append(courseCards(view.state.courses,null,'empty-courses-more',6));panel.append(palette);}
   return panel;
  }
  function filterControls(view){
   const controls=el('div',null,'lv-controls'),modes=el('div',null,'lv-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Courses included in the learning view');
   for(const [mode,text] of [['all','All entered courses'],['required','Courses marked required']]){const b=button(text,null,'lv-mode');b.dataset.lvMode=mode;b.setAttribute('aria-pressed',String(view.mode===mode));modes.append(b);}controls.append(modes);
   const selector=el('div',null,'lv-outcome-selector'),label=el('label','Program learning outcome'),select=el('select');select.id='lv-outcome-select';label.htmlFor=select.id;
   for(const row of view.outcomes){const option=el('option',row.label);option.value=row.id;select.append(option);}select.value=view.selected.id;selector.append(label,select);controls.append(selector);return controls;
  }
  function overview(view){
   const grid=el('div',null,'lv-outcome-overview');grid.setAttribute('aria-label','Recorded mapping for each learning outcome');
   for(const outcome of view.outcomes){const b=button('',null,'lv-outcome-card');b.dataset.lvOutcome=outcome.id;b.setAttribute('aria-pressed',String(outcome.id===view.selected.id));b.append(el('strong',outcome.label));const counts=el('span',null,'lv-outcome-counts');for(const stage of stageOrder){const item=el('span',null,'lv-outcome-stage lv-stage-'+stage);item.append(el('span',stage),el('b',String(outcome.stages[stage])));counts.append(item);}b.append(counts);b.setAttribute('aria-label',outcome.label+': '+outcome.stages.I+' introduction, '+outcome.stages.R+' reinforcement and '+outcome.stages.D+' demonstration mappings; '+outcome.unmapped+' courses without a mapping in this view');grid.append(b);}return grid;
  }
  function selectedOutcome(view){
   const panel=el('section',null,'lv-selected-outcome'),head=el('div',null,'lv-selected-heading'),copy=el('div');
   copy.append(el('p','SELECTED LEARNING OUTCOME','lv-kicker'),el('h4',view.selected.label));
   if(view.selected.statement.trim()){if(view.selected.statement.length>240){const d=details('statement-'+view.selected.id,'Read the full learning outcome');d.append(el('p',view.selected.statement,'lv-outcome-statement'));copy.append(d);}else copy.append(el('p',view.selected.statement,'lv-outcome-statement'));}
   else copy.append(el('p','A full learning-outcome statement has not been entered.','lv-note'));
   head.append(copy,button('Edit outcome','map-'+view.selected.id+'-statement'));panel.append(head);
   const summary=el('p',view.visibleCourses+' '+(view.mode==='required'?'courses marked required':'entered courses')+' in this view · '+view.selected.mapped+' recorded mappings · '+view.selected.artifacts+' demonstration '+(view.selected.artifacts===1?'artifact':'artifacts'),'lv-selection-summary');panel.append(summary);
   if(view.mode==='required'&&!view.visibleCourses){const note=el('div',null,'lv-no-required');note.append(el('p','No courses are currently marked required in this map. Review course roles or show all entered courses.'));const all=button('Show all entered courses');all.dataset.lvMode='all';note.append(all);panel.append(note);}
   const lanes=el('div',null,'lv-lanes');
   for(const lane of view.lanes){const column=el('section',null,'lv-lane lv-stage-'+lane.stage);column.dataset.lvStage=lane.stage;const top=el('div',null,'lv-lane-heading');top.append(el('span',lane.stage,'lv-stage-symbol'),el('h5',lane.title),el('span',String(lane.courses.length),'lv-lane-count'));column.append(top);
    if(lane.courses.length)column.append(courseCards(lane.courses,view.selected.id,'lane-'+view.selected.id+'-'+lane.stage,3));else column.append(el('p','No mapping recorded.','lv-lane-empty'));
    lanes.append(column);
   }
   panel.append(lanes);
   const unmapped=details('unmapped-panel-'+view.selected.id,view.unmapped.length+' '+(view.unmapped.length===1?'course not':'courses not')+' mapped to this outcome');unmapped.classList.add('lv-unmapped');
   if(view.unmapped.length){unmapped.append(el('p','Open a course card to record its learning stage. A blank cell means no relationship has been recorded.','lv-note'),courseCards(view.unmapped,view.selected.id,'unmapped-'+view.selected.id,8));}
   else unmapped.append(el('p',view.visibleCourses?'Every course in this view has a recorded learning stage for this outcome.':'There are no courses in the current view.','lv-note'));
   panel.append(unmapped,el('p','Faculty-entered learning opportunities. Confirm coverage through elective choices; this map does not establish student achievement or course sequence.','lv-basis'));
   return panel;
  }
  let project=P.get(),mode='all',outcomeId='',currentView=null,lastSignature='',scheduled=false;
  const disclosures=new Map();
  function saveOpen(){for(const d of host.querySelectorAll('[data-lv-disclosure]'))disclosures.set(project.id+':'+d.dataset.lvDisclosure,d.open);}
  function schedule(){if(scheduled)return;scheduled=true;global.requestAnimationFrame(()=>{scheduled=false;render();});}
  function render(force=false,focusSelector=''){
   const signature=JSON.stringify([project.id,project.mapping,project.degree?.courses?.map(c=>[c.kind,c.placement]),mode,outcomeId]);
   if(signature===lastSignature||(!force&&host.contains(doc.activeElement)))return;
   saveOpen();
   try{
    const view=derive(project,{mode,outcomeId});currentView=view;outcomeId=view.selected?.id||'';
    const body=el('div',null,'lv-visual');body.append(header());
    if(!view.outcomes.length)body.append(empty(view));else{body.append(filterControls(view));if(!view.totalCourses){const prompt=el('div',null,'lv-course-prompt');prompt.append(el('p','Add curriculum courses to begin mapping these outcomes.'),routeButton('Open Program map','plan'),button('Open course editor','map-add-course'));body.append(prompt);}body.append(selectedOutcome(view));}
    const actions=el('div',null,'lv-actions');if(view.outcomes.length)actions.append(button('Add learning outcome','map-add-outcome'));actions.append(button('Full matrix','map-matrix'),button('Coverage counts','map-summary'));
    const more=details('map-tools','Course roles, files and teaching guidance');const tools=el('div',null,'lv-actions');tools.append(button('Edit course roles','map-add-course'),button('Export or restore map','map-save'));more.append(tools);
    const guide=global.AtlasProposalPedagogy;if(guide){more.append(el('p',guide.mapping.selfCheck,'lv-note'));const p=el('p',null,'lv-note'),a=el('a','Research and mapping principles');a.href='PEDAGOGY.md';a.target='_blank';a.rel='noopener noreferrer';p.append(a);more.append(p);}body.append(actions,more);
    host.replaceChildren(body);host.classList.add('atlas-learning-visuals');
    for(const d of host.querySelectorAll('[data-lv-disclosure]'))d.open=disclosures.get(project.id+':'+d.dataset.lvDisclosure)===true;
    lastSignature=JSON.stringify([project.id,project.mapping,project.degree?.courses?.map(c=>[c.kind,c.placement]),mode,outcomeId]);
    if(focusSelector)host.querySelector(focusSelector)?.focus({preventScroll:true});
   }catch(error){host.replaceChildren(el('p','The learning visual could not be updated: '+error.message,'lv-note'));}
  }
  host.addEventListener('click',event=>{const b=event.target.closest('button');if(!b||!host.contains(b))return;if(b.dataset.lvMode){mode=b.dataset.lvMode;lastSignature='';render(true,'[data-lv-mode="'+mode+'"]');return;}if(b.dataset.lvOutcome){outcomeId=b.dataset.lvOutcome;lastSignature='';render(true,'[data-lv-outcome="'+outcomeId+'"]');return;}if(b.dataset.lvSection){global.AtlasShell?.route('mapping',{section:b.dataset.lvSection});return;}if(b.dataset.lvView)global.AtlasShell?.route(b.dataset.lvView);});
  host.addEventListener('change',event=>{if(event.target.id!=='lv-outcome-select')return;outcomeId=event.target.value;lastSignature='';render(true,'#lv-outcome-select');});
  host.addEventListener('focusout',schedule);
  P.subscribe(p=>{project=p;schedule();});global.addEventListener('atlas:view',schedule);schedule();
 }
 return Object.freeze({derive,mount});
});
