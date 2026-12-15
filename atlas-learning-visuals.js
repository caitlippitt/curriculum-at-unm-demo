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
 const teachingExamples=[
  {id:'chemistry',label:'Chemistry',
   course:'Interpret laboratory measurements to explain how a chemical reaction proceeds.',
   program:'Apply chemical principles and evidence to investigate properties and transformations of matter.',
   goal:'Develop students’ understanding of chemical reactions and their interpretation.',
   evidence:'A laboratory report that uses measured results, uncertainty, and chemical concepts to support a conclusion.',
   practice:'Analyze a sample dataset, discuss alternative explanations, and revise an initial interpretation after feedback.',
   criteria:'Accurate use of chemical concepts, appropriate handling of observations, and a justified interpretation.'},
  {id:'population-health',label:'Population Health',
   course:'Compare health indicators across communities and identify factors associated with differences.',
   program:'Use evidence to examine population health patterns and inform equitable public health responses.',
   goal:'Develop students’ understanding of population-level patterns and determinants of health.',
   evidence:'A brief analysis of community-level indicators, limitations, and implications for intervention.',
   practice:'Evaluate data definitions, compare interpretations in small groups, and revise a recommendation using feedback.',
   criteria:'Responsible interpretation of data, attention to context and limitations, and a defensible recommendation.'},
  {id:'geography',label:'Geography',
   course:'Use climate data to explain differences in temperature and precipitation between two regions.',
   program:'Investigate a human–environment question using geographic concepts, appropriate methods, and relevant evidence.',
   goal:'Develop students’ understanding of regional climate patterns.',
   evidence:'Annotated graphs and an explanation linking the patterns to relevant climate processes.',
   practice:'Examine a worked example, compare a second pair of regions with classmates, and use feedback to revise an initial explanation.',
   criteria:'Accurate interpretation of the data, appropriate climate concepts, and a clear link between evidence and explanation.'},
  {id:'history',label:'History',
   course:'Interpret a primary source in relation to its author, audience, and historical context.',
   program:'Develop a historical argument that weighs evidence and addresses competing interpretations.',
   goal:'Develop students’ understanding of how historical claims are built from evidence.',
   evidence:'A short source analysis that uses the author, audience, and historical context to support an interpretation.',
   practice:'Discuss a worked source analysis, compare interpretations with classmates, and revise a draft in response to feedback.',
   criteria:'Attention to historical context, specific source evidence, and a defensible interpretation.'},
  {id:'art',label:'Studio art',
   course:'Use composition and material choices to communicate an idea in a finished work.',
   program:'Develop a coherent body of creative work informed by research, experimentation, and critical reflection.',
   goal:'Develop students’ ability to communicate ideas through visual choices.',
   evidence:'A finished work and a brief artist’s statement explaining how the composition and materials communicate the intended idea.',
   practice:'Explore alternatives in studies or sketches, discuss the work in a critique, and use feedback to revise it.',
   criteria:'Purposeful visual choices, appropriate use of materials, and a clear relationship between the work and its intended idea.'}
 ];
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
  function outcomeGuide(){
   const guide=el('section',null,'lv-outcome-guide');guide.id='lv-outcome-guide';guide.setAttribute('aria-labelledby','lv-guide-heading');
   const top=el('div',null,'lv-guide-top'),intro=el('div',null,'lv-guide-intro'),heading=el('h3','What is a learning outcome?');heading.id='lv-guide-heading';
   intro.append(heading,el('p','A student learning outcome describes learning students should be able to demonstrate. It helps us plan how students will practice and show their progress.'));
   const chooser=el('div',null,'lv-example-chooser'),label=el('label','Example from'),select=el('select');select.id='lv-example-subject';label.htmlFor=select.id;
   select.setAttribute('aria-controls','lv-example-pair lv-teaching-example');select.setAttribute('aria-describedby','lv-example-note');
   for(const sample of teachingExamples){const option=el('option',sample.label);option.value=sample.id;select.append(option);}
   chooser.append(label,select);top.append(intro,chooser);guide.append(top);
   const pair=el('div',null,'lv-example-pair');pair.id='lv-example-pair';pair.setAttribute('aria-live','polite');pair.setAttribute('aria-atomic','true');
   for(const [level,title,definition] of [
    ['course','Course outcome','Learning students should demonstrate by the end of one course.'],
    ['program','Program outcome','Learning developed across courses and experiences by the end of a program.']
   ]){
    const card=el('article',null,'lv-example-level'),scope=el('p',definition,'lv-level-definition'),example=el('p',null,'lv-example-text');
    scope.id='lv-'+level+'-definition';example.id='lv-'+level+'-example';card.append(el('h4',title),scope,example);pair.append(card);
   }
   const note=el('p','Illustrative examples, not approved UNM course or program outcomes.','lv-example-note');note.id='lv-example-note';guide.append(pair,note);
   const more=el('details',null,'lv-teaching-guide');more.id='lv-teaching-guide';more.append(el('summary','Connect an outcome to teaching and assessment'));
   const worked=el('div',null,'lv-teaching-example');worked.id='lv-teaching-example';
   const progression=el('dl',null,'lv-teaching-progression');
   for(const [key,title] of [['goal','Goal'],['course','Learning outcome'],['evidence','Evidence from an assignment']]){
    const item=el('div'),value=el('dd');value.dataset.lvTeaching=key;item.append(el('dt',title),value);progression.append(item);
   }
   const preparation=el('div',null,'lv-teaching-preparation');
   for(const [key,title] of [['practice','Practice and feedback'],['criteria','What will we look for?']]){
    const item=el('div'),value=el('p');value.dataset.lvTeaching=key;item.append(el('h5',title),value);preparation.append(item);
   }
   worked.append(progression,preparation);more.append(worked);
   more.append(el('p','Understanding is an important goal. The outcome explains how students can show it, and the assignment gives them an opportunity to do so.','lv-teaching-note'));
   const sources=el('details',null,'lv-guidance-sources');sources.id='lv-guidance-sources';sources.append(el('summary','Teaching guidance and sources'));
   sources.append(el('p','Start with the learning that matters in your field. Bloom’s taxonomy can help describe thinking; also consider creativity, ethical judgment, collaboration and reflection. Plan accessible opportunities to practice and use feedback. Evidence can be written, spoken, visual, practical or creative, with clear criteria that fit the learning.'));
   const links=el('p',null,'lv-guidance-links');
   for(const [title,url] of [['UNM student learning outcome guide','https://assessment.unm.edu/assets/documents/guide-how-to-write-a-slo.pdf'],['UNM Framework for Teaching and Learning Success','https://ctl.unm.edu/framework/index.html']]){
    const link=el('a',title);link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',title+' (opens in a new tab)');links.append(link);
   }
   sources.append(links);more.append(sources);guide.append(more);
   function showExample(){
    const sample=teachingExamples.find(item=>item.id===select.value)||teachingExamples[0];
    guide.querySelector('#lv-course-example').textContent=sample.course;guide.querySelector('#lv-program-example').textContent=sample.program;
    for(const value of worked.querySelectorAll('[data-lv-teaching]'))value.textContent=sample[value.dataset.lvTeaching];
   }
   select.addEventListener('change',showExample);showExample();return guide;
  }
  function header(){const wrap=el('div',null,'lv-heading');wrap.append(el('h3','Your program learning map'),el('p','See where students encounter, practice and demonstrate each program outcome.','lv-intro'));return wrap;}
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
   copy.append(el('h4','Start with a program outcome.'));
   if(view.totalCourses)copy.append(el('p',view.totalCourses+' course '+(view.totalCourses===1?'entry is':'entries are')+' ready to connect. Add a program outcome, then record where students develop that learning.'));
   else if(view.unselectedDegreeCandidates)copy.append(el('p',view.unselectedDegreeCandidates+' curriculum choices are outside the sample student pathway. They remain available here for learning outcome mapping.'));
   else copy.append(el('p','Add the program’s learning outcomes and the courses that contribute to them.'));
   const actions=el('div',null,'lv-actions');actions.append(button('Draft a program outcome','map-add-outcome'));if(!view.totalCourses)actions.append(routeButton('Open Program map','plan'),button('Open course editor','map-add-course'));copy.append(actions);panel.append(copy);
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
  function alignmentSnapshot(view){
   const courses=view.courses.slice(0,10),outcomes=view.state.outcomes.slice(0,6),extraCourses=Math.max(0,view.courses.length-courses.length),extraOutcomes=Math.max(0,view.state.outcomes.length-outcomes.length);
   const wrap=details('alignment-snapshot','Compare learning opportunities across courses');wrap.classList.add('lv-alignment-snapshot');
   wrap.append(el('p','A compact view of recorded Introduce, Reinforce and Demonstrate stages. A dash means no relationship was recorded, not that the outcome is absent from the course.','lv-note'));
   const scroller=el('div',null,'lv-alignment-scroll');scroller.tabIndex=0;scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Course-by-outcome learning alignment');const table=el('table',null,'lv-alignment-table'),head=el('thead'),top=el('tr');top.append(el('th','Course'));
   for(const outcome of outcomes){const th=el('th',outcome.label||'Program outcome');th.scope='col';top.append(th);}head.append(top);table.append(head);
   const body=el('tbody');
   for(const course of courses){const tr=el('tr'),th=el('th',course.code||course.title||'Curriculum entry');th.scope='row';tr.append(th);
    for(const outcome of outcomes){const cell=M.cell(view.state,course.id,outcome.id),td=el('td'),name=cell.stage?stageTitles[cell.stage]:'No mapping recorded',buttonNode=button(cell.stage||'—','map-stage-'+course.id+'-'+outcome.id,'lv-alignment-cell');
     buttonNode.dataset.lvStage=cell.stage||'none';buttonNode.setAttribute('aria-label',(course.code||course.title||'Course')+' and '+(outcome.label||'program outcome')+': '+name+(cell.stage==='D'?(cell.artifact.trim()?'; assessment artifact recorded':'; assessment artifact not recorded'):'')+'. Edit mapping.');td.append(buttonNode);tr.append(td);}
    body.append(tr);
   }
   table.append(body);scroller.append(table);wrap.append(scroller);
   if(extraCourses||extraOutcomes)wrap.append(el('p','Previewing '+courses.length+' courses and '+outcomes.length+' outcomes. Use Full matrix below for every recorded course and outcome.','lv-note'));
   return wrap;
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
  // Examples are guidance only. Keep their controls mounted outside the project-rendered map.
  const surface=el('div',null,'lv-visual'),mapHost=el('div',null,'lv-learning-map');mapHost.id='lv-learning-map';
  surface.append(outcomeGuide(),mapHost);host.replaceChildren(surface);host.classList.add('atlas-learning-visuals');
  function saveOpen(){for(const d of mapHost.querySelectorAll('[data-lv-disclosure]'))disclosures.set(project.id+':'+d.dataset.lvDisclosure,d.open);}
  function schedule(){if(scheduled)return;scheduled=true;global.requestAnimationFrame(()=>{scheduled=false;render();});}
  function render(force=false,focusSelector=''){
   const signature=JSON.stringify([project.id,project.mapping,project.degree?.courses?.map(c=>[c.kind,c.placement]),mode,outcomeId]);
   if(signature===lastSignature||(!force&&mapHost.contains(doc.activeElement)))return;
   saveOpen();
   try{
    const view=derive(project,{mode,outcomeId});currentView=view;outcomeId=view.selected?.id||'';
    const body=el('div',null,'lv-map-content');body.append(header());
    if(!view.outcomes.length)body.append(empty(view));else{body.append(filterControls(view));if(!view.totalCourses){const prompt=el('div',null,'lv-course-prompt');prompt.append(el('p','Add curriculum courses to begin mapping these outcomes.'),routeButton('Open Program map','plan'),button('Open course editor','map-add-course'));body.append(prompt);}body.append(selectedOutcome(view));if(view.visibleCourses&&view.state.outcomes.length)body.append(alignmentSnapshot(view));}
    const actions=el('div',null,'lv-actions');if(view.outcomes.length)actions.append(button('Add program outcome','map-add-outcome'));actions.append(button('Full matrix','map-matrix'),button('Coverage counts','map-summary'));
    const more=details('map-tools','Course roles and map files');const tools=el('div',null,'lv-actions');tools.append(button('Edit course roles','map-add-course'),button('Export or restore map','map-save'));more.append(tools);
    const guide=global.AtlasProposalPedagogy;if(guide){more.append(el('p',guide.mapping.selfCheck,'lv-note'));const p=el('p',null,'lv-note'),a=el('a','Research and mapping principles');a.href='PEDAGOGY.md';a.target='_blank';a.rel='noopener noreferrer';p.append(a);more.append(p);}body.append(actions,more);
    mapHost.replaceChildren(body);
    for(const d of mapHost.querySelectorAll('[data-lv-disclosure]'))d.open=disclosures.get(project.id+':'+d.dataset.lvDisclosure)===true;
    lastSignature=JSON.stringify([project.id,project.mapping,project.degree?.courses?.map(c=>[c.kind,c.placement]),mode,outcomeId]);
    if(focusSelector)host.querySelector(focusSelector)?.focus({preventScroll:true});
   }catch(error){mapHost.replaceChildren(el('p','The learning visual could not be updated: '+error.message,'lv-note'));}
  }
  host.addEventListener('click',event=>{const b=event.target.closest('button');if(!b||!host.contains(b))return;if(b.dataset.lvMode){mode=b.dataset.lvMode;lastSignature='';render(true,'[data-lv-mode="'+mode+'"]');return;}if(b.dataset.lvOutcome){outcomeId=b.dataset.lvOutcome;lastSignature='';render(true,'[data-lv-outcome="'+outcomeId+'"]');return;}if(b.dataset.lvSection){global.AtlasShell?.route('mapping',{section:b.dataset.lvSection});return;}if(b.dataset.lvView)global.AtlasShell?.route(b.dataset.lvView);});
  host.addEventListener('change',event=>{if(event.target.id!=='lv-outcome-select')return;outcomeId=event.target.value;lastSignature='';render(true,'#lv-outcome-select');});
  host.addEventListener('focusout',schedule);
  P.subscribe(p=>{project=p;schedule();});global.addEventListener('atlas:view',schedule);schedule();
 }
 return Object.freeze({derive,mount});
});
