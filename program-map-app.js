/* A compact blueprint and one focused panel over the shared curriculum. */
(function(){
 'use strict';
 const M=window.AtlasProgramMap,P=window.AtlasProject,host=document.getElementById('program-map');
 if(!M||!P||!host)return;
 let mode='',panel={kind:'',id:''},targetSection='',query='',moveId='',sectionEditor=null,message='',error='',lastSignature='',projectId='';
 const ROLES=[['required','Required'],['choice','Choices'],['elective','Electives'],['concentration','Conditional'],['unresolved','To review'],['block','Credit blocks']];
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const options=()=>({directory:window.AtlasProgramDirectory,analysis:window.AtlasProgramConnections?.analysis,evidence:window.AtlasConnectionEvidence});
 const button=(label,action,cls)=>{const node=el('button',label,cls);node.type='button';node.addEventListener('click',action);return node;};
 const focus=id=>document.getElementById(id)?.focus({preventScroll:true});
 const revealDetail=()=>{const heading=document.getElementById('pm-detail-heading');if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});}};
 const credits=entry=>entry.credits===null?'Credits to verify':entry.credits+' '+(entry.credits===1?'credit':'credits');
 const current=()=>M.view(P.get(),options());
 function resetPanel(){panel={kind:'',id:''};targetSection='';query='';moveId='';sectionEditor=null;}
 function action(fn){try{error='';fn();}catch(problem){error=problem.message;render(true);focus('pm-message');}}
 function commit(map,notice,focusId){message=notice;error='';P.setRecord('programMap',map);render(true);if(focusId)focus(focusId);}
 function openShared(method,arg){action(()=>{const workspace=window.AtlasDesignWorkspace;if(!workspace||typeof workspace[method]!=='function')throw Error('The shared course editor is not ready. Reload Atlas to continue.');workspace[method](arg);});}
 function showSection(id,settings={}){
  if(!current().map.sections.some(section=>section.id===id))return false;
  mode='map';resetPanel();panel={kind:'section',id};render(true);if(settings.focus!==false)revealDetail();return true;
 }
 function showInventory(scope='all',settings={}){
  mode='map';resetPanel();panel={kind:scope==='unassigned'?'unassigned':'all',id:''};targetSection=settings.targetSection||'';render(true);if(settings.focus!==false)revealDetail();return true;
 }
 function showRequirements(settings={}){mode='map';resetPanel();panel={kind:'requirements',id:''};render(true);if(settings.focus!==false)revealDetail();return true;}
 function changeMode(next){mode=next;resetPanel();render(true);focus('pm-mode-'+next);}
 function closePanel(){const returnId=panel.kind==='section'?'pm-tile-'+panel.id:panel.kind==='example'?'pm-'+panel.id:panel.kind==='requirements'?'pm-show-requirements':panel.kind==='unassigned'?'pm-show-unassigned':'pm-browse-courses';resetPanel();render(true);focus(returnId);}
 function roleCounts(counts,illustrative=false){
  const list=el('span',undefined,'pm-role-counts');list.setAttribute('aria-label',illustrative?'Illustrative pattern roles':'Curriculum entry roles');
  for(const [key,label] of ROLES)if(counts[key]){const item=el('span',undefined,'pm-role-count'),name=counts[key]===1?({choice:'choice',elective:'elective',block:'credit block'}[key]||label.toLowerCase()):label.toLowerCase();item.dataset.role=key;item.append(el('b',String(counts[key])),document.createTextNode(' '+name));list.append(item);}
  return list;
 }
 function heading(data){
  const header=el('div',undefined,'pm-heading'),text=el('div');
  text.append(el('h2','How the program fits together'),el('p','Consider the purpose of each part of the program. Open a section to work on its courses and requirements.'));
  header.append(text);
  if(data.hasDegree){
   const modes=el('div',undefined,'pm-mode-switch');modes.setAttribute('role','group');modes.setAttribute('aria-label','Blueprint view');
   for(const [id,label] of [['map','Your map'],['example','Illustrative example']]){const control=button(label,()=>changeMode(id));control.id='pm-mode-'+id;control.setAttribute('aria-pressed',String(mode===id));modes.append(control);}header.append(modes);
  }
  host.append(header);
  if(!data.hasDegree){
   const start=el('div',undefined,'pm-start');start.append(el('p','Explore the example below, then choose a published program or begin a blank map.'));
   const actions=el('div',undefined,'pm-actions'),choose=button('Choose a published program',()=>window.AtlasShell?.route('explore'),'pm-primary');choose.id='pm-choose-program';
   const blank=button('Start a blank program map',()=>{mode='map';resetPanel();openShared('startBlank');});blank.id='pm-start-blank';actions.append(choose,blank);start.append(actions);host.append(start);
  }else{
   const bar=el('div',undefined,'pm-inventory-bar');bar.id='pm-inventory-overview';bar.append(el('span','Your curriculum','pm-bar-label'));
   const all=button(data.summary.entryCount+' '+(data.summary.entryCount===1?'entry':'entries'),()=>showInventory('all'));all.id='pm-browse-courses';all.setAttribute('aria-label','Browse all '+data.summary.entryCount+' curriculum entries');
   const unassigned=button(data.summary.unassignedCount+' to place',()=>showInventory('unassigned'),data.summary.unassignedCount?'pm-place-count':'');unassigned.id='pm-show-unassigned';unassigned.setAttribute('aria-label','Courses to place: '+data.summary.unassignedCount);
   const rules=button(data.rules.length+' '+(data.rules.length===1?'requirement rule':'requirement rules'),()=>showRequirements());rules.id='pm-show-requirements';
   bar.append(all,unassigned,rules);
   if(data.summary.degreeMinimum!==null)bar.append(el('span','Entered degree minimum: '+data.summary.degreeMinimum+' credits','pm-minimum'));
   host.append(bar);
  }
 }
 function tile(section,index,example=false){
  const selected=panel.kind===(example?'example':'section')&&panel.id===section.id;
  const control=button('',()=>{if(example){resetPanel();panel={kind:'example',id:section.id};render(true);revealDetail();}else showSection(section.id);},'pm-tile'+(example?' pm-example-tile':''));
  control.id=example?'pm-'+section.id:'pm-tile-'+section.id;
  control.dataset[example?'pmIllustration':'pmTile']=section.id;
  control.setAttribute('aria-pressed',String(selected));control.setAttribute('aria-controls','pm-detail');
  const top=el('span',undefined,'pm-tile-top'),mark=el('span',undefined,'pm-section-mark');mark.dataset.shape=String(index%6);mark.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)mark.append(el('i'));
  top.append(mark,el('span',example?'Example pattern':section.entries.length+' '+(section.entries.length===1?'entry':'entries'),'pm-tile-count'));
  control.append(top,el('span',section.title,'pm-tile-title'),el('span',section.description||'Faculty-defined program section.','pm-tile-purpose'));
  const chips=el('span',undefined,'pm-tile-chips');
  if(example)for(const pattern of section.patterns)chips.append(el('span',pattern.label,'pm-example-chip'));
  else if(section.entries.length){for(const entry of section.entries.slice(0,3))chips.append(el('span',entry.code||entry.title||'Untitled entry','pm-course-chip'));if(section.entries.length>3)chips.append(el('span','+'+(section.entries.length-3)+' more','pm-more-chip'));}
  else chips.append(el('span','Ready for your course groups','pm-open-space'));
  control.append(chips);
  if(section.roleCounts.total)control.append(roleCounts(section.roleCounts,example));
  else control.append(el('span','Choose courses when you open this section.','pm-empty-hint'));
  control.append(el('span',selected?'Viewing details':'Open section','pm-tile-open'));
  return control;
 }
 function blueprint(data){
  const example=mode==='example',sections=example?M.illustration(data.template).sections:data.sections;
  const board=el('section',undefined,'pm-blueprint'+(example?' pm-blueprint-example':''));board.id='pm-blueprint';board.dataset.mode=mode;board.setAttribute('aria-labelledby','pm-board-title');
  const intro=el('div',undefined,'pm-board-heading'),title=el('h3',example?'One way a program could be organized':'Your program sections');title.id='pm-board-title';
  intro.append(title,el('span',example?'Illustrative · read-only':'Faculty-designed structure','pm-board-badge'));board.append(intro);
  board.append(el('p',example?'These abstract patterns illustrate a design conversation. They are separate from your actual courses and requirements.':'Section position describes organization. Requirement roles and student term choices remain separate.','pm-board-note'));
  const grid=el('div',undefined,'pm-blueprint-grid');for(const [index,section] of sections.entries())grid.append(tile(section,index,example));
  board.append(grid);
  if(!example){
   const footer=el('div',undefined,'pm-board-footer'),add=button('Add section',()=>{mode='map';resetPanel();panel={kind:'new-section',id:''};sectionEditor={id:'',title:'',description:''};render(true);revealDetail();focus('pm-section-title');},'pm-text-button');add.id='pm-add-section';add.disabled=data.map.sections.length>=M.MAX_SECTIONS;footer.append(add);
   if(!data.summary.assignedCount&&data.summary.entryCount)footer.append(el('span','Begin with Courses to place, or open a section to choose entries.'));
   board.append(footer);
  }
  const guidance=window.AtlasProposalPedagogy?.programMap;
  if(guidance?.principle)board.append(el('p',guidance.principle,'pm-guidance'));
  host.append(board);
 }
 function editSection(id){const section=current().map.sections.find(item=>item.id===id);if(!section)return;mode='map';panel={kind:'section',id};moveId='';sectionEditor={id,title:section.title,description:section.description};error='';render(true);focus('pm-section-title');}
 function sectionForm(data){
  const currentEditor=sectionEditor,form=el('form',undefined,'pm-section-editor');form.id='pm-section-editor';form.setAttribute('aria-labelledby','pm-section-editor-heading');
  const titleHeading=el('h4',currentEditor.id?'Edit program section':'Add a program section');titleHeading.id='pm-section-editor-heading';
  const titleLabel=el('label','Section title');titleLabel.htmlFor='pm-section-title';
  const title=el('input');title.id='pm-section-title';title.type='text';title.maxLength=160;title.required=true;title.value=currentEditor.title;title.addEventListener('input',()=>{currentEditor.title=title.value;});
  const descriptionLabel=el('label','What belongs in this section?');descriptionLabel.htmlFor='pm-section-description';
  const description=el('textarea');description.id='pm-section-description';description.maxLength=600;description.rows=2;description.value=currentEditor.description;description.addEventListener('input',()=>{currentEditor.description=description.value;});
  const actions=el('div',undefined,'pm-actions'),save=el('button',currentEditor.id?'Save section':'Add section','pm-primary');save.id='pm-save-section';save.type='submit';
  const cancel=button('Cancel',()=>{const id=currentEditor.id;sectionEditor=null;if(!id)resetPanel();error='';render(true);focus(id?'pm-edit-'+id:'pm-add-section');});cancel.id='pm-cancel-section';actions.append(save,cancel);
  form.append(titleHeading,titleLabel,title,descriptionLabel,description,actions);
  if(currentEditor.id){
   const count=data.entries.filter(entry=>entry.sectionId===currentEditor.id).length,note=el('p','Removing this section returns '+count+' '+(count===1?'entry':'entries')+' to Courses to place. Course details and requirement rules are kept.','pm-help');note.id='pm-remove-help';
   const remove=button('Remove section',()=>action(()=>{const before=currentEditor.title;resetPanel();panel={kind:'unassigned',id:''};commit(M.removeSection(data.map,currentEditor.id),'Removed “'+before+'”. Its courses are ready to place.','pm-detail-heading');}),'pm-remove');remove.id='pm-remove-section';remove.setAttribute('aria-describedby',note.id);form.append(note,remove);
  }
  form.addEventListener('submit',event=>{event.preventDefault();action(()=>{
   const titleText=currentEditor.title.trim(),descriptionText=currentEditor.description.trim();
   const next=currentEditor.id?M.renameSection(data.map,currentEditor.id,titleText,descriptionText):M.addSection(data.map,titleText,descriptionText);
   const id=currentEditor.id||next.sections[next.sections.length-1].id;sectionEditor=null;panel={kind:'section',id};commit(next,'Saved “'+titleText+'”.','pm-edit-'+id);
  });});return form;
 }
 function moveEntry(entry,data,sectionId,focusId){
  const section=data.map.sections.find(item=>item.id===sectionId);
  if(panel.kind!=='all'){panel={kind:section?'section':'unassigned',id:section?.id||''};targetSection='';query='';}
  commit(M.assign(data.map,entry.key,sectionId),entry.label+' moved to '+(section?.title||'Courses to place')+'.',focusId);
 }
 function courseRow(entry,data){
  const row=el('li',undefined,'pm-course');row.dataset.pmRow=entry.id;
  const main=el('div',undefined,'pm-course-main'),identity=el('div',undefined,'pm-course-identity');
  const edit=button(entry.code||entry.title||'Untitled entry',()=>openShared('editCourse',entry.id),'pm-course-name');edit.id='pm-course-'+entry.id;edit.dataset.pmEditCourse=entry.id;edit.setAttribute('aria-label','Edit '+entry.label);
  identity.append(edit);if(entry.code&&entry.title)identity.append(el('span',entry.title,'pm-course-title'));
  const meta=el('div',undefined,'pm-course-meta'),role=el('span',entry.role.label,'pm-role');role.dataset.pmRole=entry.id;role.dataset.role=entry.role.key;role.dataset.basis=entry.role.basis;
  meta.append(role,el('span',credits(entry),'pm-course-credits'));if(entry.duplicate)meta.append(el('span','Duplicate code · review','pm-duplicate'));identity.append(meta);
  if(entry.role.key==='concentration'||entry.role.key==='block')identity.append(el('p',entry.role.detail,'pm-help'));
  if(entry.role.basis==='draft'&&entry.catalog.key!=='unresolved')identity.append(el('p','Catalog context: '+entry.catalog.label+(entry.catalog.detail?'. '+entry.catalog.detail:''),'pm-catalog-role'));
  if(panel.kind==='all')identity.append(el('span',data.map.sections.find(section=>section.id===entry.sectionId)?.title||'Not yet placed','pm-entry-section'));
  const actions=el('div',undefined,'pm-course-actions'),target=data.map.sections.find(section=>section.id===targetSection);
  if(target&&panel.kind==='unassigned'){
   const place=button('Place here',()=>action(()=>{const term=query.trim().toLowerCase(),following=data.unassigned.find(item=>item.id!==entry.id&&(!term||[item.code,item.title,item.role.label].join(' ').toLowerCase().includes(term))),focusId=following?'pm-place-'+following.id:'pm-detail-heading';commit(M.assign(data.map,entry.key,target.id),entry.label+' placed in '+target.title+'.',focusId);}),'pm-place-course');place.id='pm-place-'+entry.id;place.dataset.pmAssignCourse=entry.id;place.setAttribute('aria-label','Place '+entry.label+' in '+target.title);actions.append(place);
  }else{
   const move=button(moveId===entry.id?'Close move':'Move',()=>{moveId=moveId===entry.id?'':entry.id;sectionEditor=null;render(true);focus(moveId?'pm-section-for-'+entry.id:'pm-move-'+entry.id);},'pm-move');
   move.id='pm-move-'+entry.id;move.dataset.pmMoveCourse=entry.id;move.setAttribute('aria-label',(moveId===entry.id?'Close move for ':'Move ')+entry.label);move.setAttribute('aria-expanded',String(moveId===entry.id));move.setAttribute('aria-controls','pm-move-editor-'+entry.id);actions.append(move);
  }
  main.append(identity,actions);row.append(main);
  if(moveId===entry.id){
   const move=el('div',undefined,'pm-move-editor');move.id='pm-move-editor-'+entry.id;
   const label=el('label','Program section for '+entry.label);label.htmlFor='pm-section-for-'+entry.id;const select=el('select');select.id=label.htmlFor;select.dataset.pmCourse=entry.id;select.append(new Option('Courses to place',''));
   for(const section of data.map.sections)select.append(new Option(section.title,section.id));select.value=entry.sectionId;
   select.addEventListener('change',()=>action(()=>moveEntry(entry,data,select.value,select.id)));move.append(label,select);row.append(move);
  }
  return row;
 }
 function courseList(entries,data,container){
  const wrap=el('div',undefined,'pm-course-browser');
  if(entries.length>6||query){
   const label=el('label','Find a course');label.htmlFor='pm-course-search';const input=el('input');input.id='pm-course-search';input.type='search';input.placeholder='Course code or title';input.value=query;
   input.addEventListener('input',()=>{query=input.value;render(true);});wrap.append(label,input);
  }
  const term=query.trim().toLowerCase(),filtered=term?entries.filter(entry=>[entry.code,entry.title,entry.role.label].join(' ').toLowerCase().includes(term)):entries;
  if(term)wrap.append(el('p',filtered.length+' of '+entries.length+' entries shown','pm-help'));
  const list=el('ul',undefined,'pm-course-list');list.id=panel.kind==='unassigned'?'pm-unassigned':'pm-course-results';for(const entry of filtered)list.append(courseRow(entry,data));wrap.append(list);
  if(!filtered.length)wrap.append(el('p',term?'No matching entries. Try another code or title.':'No course entries in this view yet.','pm-panel-empty'));
  container.append(wrap);
 }
 function ruleSummary(rule){
  const box=el('article',undefined,'pm-rule');box.dataset.pmRule=rule.id;
  const heading=button(rule.name,()=>openShared('editGroup',rule.id),'pm-rule-title');heading.id='pm-requirement-'+rule.id;heading.dataset.pmEditGroup=rule.id;heading.setAttribute('aria-label','Edit requirement '+rule.name);
  box.append(heading,el('p',rule.rule),el('p','Applies to: '+(rule.members.join('; ')||'No entries assigned.'),'pm-rule-members'));
  if(rule.notes)box.append(el('p',rule.notes,'pm-rule-notes'));
  if(rule.spansSections)box.append(el('p','This rule also includes entries outside this section.','pm-help'));
  if(rule.needsReview)box.append(el('span','Rule needs review','pm-rule-review'));return box;
 }
 function detail(data){
  if(!panel.kind)return;
  const box=el('section',undefined,'pm-detail');box.id='pm-detail';box.setAttribute('aria-labelledby','pm-detail-heading');
  const top=el('div',undefined,'pm-detail-top'),title=el('h3');title.id='pm-detail-heading';title.tabIndex=-1;
  const close=button('Close details',closePanel,'pm-text-button');close.id='pm-close-detail';top.append(title,close);box.append(top);
  if(panel.kind==='example'){
   const example=M.illustration(data.template).sections.find(section=>section.id===panel.id);if(!example)return;
   title.textContent=example.title;box.dataset.illustrative='true';
   box.append(el('p','Illustrative pattern · read-only','pm-example-label'),el('p',example.question,'pm-design-question'));
   const patterns=el('div',undefined,'pm-example-patterns');for(const pattern of example.patterns){const chip=el('div');chip.dataset.role=pattern.role;chip.append(el('strong',pattern.label),el('span',ROLES.find(([key])=>key===pattern.role)?.[1]||pattern.role));patterns.append(chip);}box.append(patterns,el('p',example.rule,'pm-example-rule'));
   if(data.hasDegree){const work=button('Organize your courses',()=>showInventory('unassigned'),'pm-primary');work.id='pm-use-own-courses';box.append(work);}
   else box.append(button('Start your own map',()=>{mode='map';resetPanel();openShared('startBlank');},'pm-primary'));
  }else if(panel.kind==='section'){
   const section=data.sections.find(item=>item.id===panel.id);if(!section)return;title.textContent=section.title;box.dataset.pmSection=section.id;
   if(section.description)box.append(el('p',section.description,'pm-section-description'));
   const actions=el('div',undefined,'pm-actions'),place=button('Choose courses for this section',()=>showInventory('unassigned',{targetSection:section.id}),'pm-primary');place.id='pm-choose-section-courses';
   const edit=button('Edit section',()=>editSection(section.id));edit.id='pm-edit-'+section.id;edit.dataset.pmEditSection=section.id;actions.append(place,edit);box.append(actions);
   if(sectionEditor?.id===section.id)box.append(sectionForm(data));
   else{
    courseList(section.entries,data,box);
    if(section.rules.length){const rules=el('div',undefined,'pm-section-rules');rules.append(el('h4','Requirements using these entries'));for(const rule of section.rules)rules.append(ruleSummary(rule));box.append(rules);}
    else if(section.entries.length)box.append(el('p','Use Requirement rules to state what students must complete. Course roles alone do not specify choice counts or credit minima.','pm-help'));
   }
  }else if(panel.kind==='requirements'){
   title.textContent='Requirement rules';box.id='pm-detail';const contents=el('div');contents.id='pm-requirements';contents.append(el('p','Describe what students must complete across the program’s sections.'));
   const add=button('Add requirement rule',()=>openShared('addGroup'),'pm-primary');add.id='pm-add-requirement';contents.append(add);
   if(data.rules.length)for(const rule of data.rules)contents.append(ruleSummary(rule));else contents.append(el('p','No draft rules yet. Start with a required set, a number of choices, or a credit minimum.','pm-panel-empty'));box.append(contents);
  }else if(panel.kind==='new-section'){
   title.textContent='Shape your program map';if(sectionEditor)box.append(sectionForm(data));
  }else{
   const target=data.sections.find(section=>section.id===targetSection),entries=panel.kind==='unassigned'?data.unassigned:data.entries;
   title.textContent=panel.kind==='unassigned'?'Courses to place ('+entries.length+')':'All curriculum entries ('+entries.length+')';
   if(target)box.append(el('p','Choose entries for “'+target.title+'”.','pm-placement-target'));
   else box.append(el('p',panel.kind==='unassigned'?'Open a course to edit it, or use Move to choose its program section.':'Every inventory entry is included, even when it is not selected in the student pathway.','pm-help'));
   const actions=el('div',undefined,'pm-actions'),add=button('Add course',()=>{targetSection='';query='';openShared('addCourse','Course');},'pm-primary');add.id='pm-add-course';actions.append(add);
   if(target)actions.append(button('Back to '+target.title,()=>showSection(target.id),'pm-text-button'));box.append(actions);
   if(entries.length)box.append(roleCounts(M.roleCounts(entries)));
   courseList(entries,data,box);
  }
  host.append(box);
 }
 function evidence(data){
  if(!data.hasDegree)return;
  const disclosure=el('details',undefined,'pm-evidence');disclosure.append(el('summary','Catalog context and planning guidance'));
  if(data.catalog){const source=el('p',data.catalog.edition+' · '+data.catalog.roleBasis+'. ');if(/^https?:\/\//.test(data.catalog.url||'')){const link=el('a','View catalog requirements');link.href=data.catalog.url;link.target='_blank';link.rel='noopener';source.append(link);}disclosure.append(source);}else disclosure.append(el('p',data.sourceReason));
  disclosure.append(el('p','Required, choice and elective labels come from draft requirement groups or matched catalog references. Conditional references and unclear roles remain qualified. Course options do not become required simply because they share a section.'));
  const guidance=window.AtlasProposalPedagogy?.programMap;if(guidance?.selfCheck)disclosure.append(el('p',guidance.selfCheck));
  if(data.catalogIssues.length){disclosure.append(el('h4','Source conditions to review'));const list=el('ul');for(const issue of data.catalogIssues)list.append(el('li',issue));disclosure.append(list);}host.append(disclosure);
 }
 function render(force=false){
  const project=P.get();
  if(projectId!==project.id){projectId=project.id;mode='';resetPanel();message='';error='';}
  let data;try{data=M.view(project,options());}catch(problem){host.replaceChildren(el('p','The program map could not be shown. '+problem.message,'pm-status pm-error'));return;}
  if(!mode)mode=data.hasDegree&&(project.programMap||data.summary.assignedCount)?'map':'example';
  if(!data.hasDegree)mode='example';
  if(panel.kind==='section'&&!data.sections.some(section=>section.id===panel.id))resetPanel();
  if(sectionEditor?.id&&!data.sections.some(section=>section.id===sectionEditor.id))sectionEditor=null;
  if(moveId&&!data.entries.some(entry=>entry.id===moveId))moveId='';
  const signature=JSON.stringify([project.id,project.degree,project.baseline,project.programMap,project.programId,project.concentrationId,project.catalogEdition,project.sourceSnapshot,project.sourceBasis,mode,panel,targetSection,query,moveId,sectionEditor,message,error]);
  if(!force&&signature===lastSignature)return;lastSignature=signature;
  const active=host.contains(document.activeElement)?document.activeElement:null,activeId=active?.id,selection=active&&['INPUT','TEXTAREA'].includes(active.tagName)?[active.selectionStart,active.selectionEnd]:null;
  host.replaceChildren();const status=el('p',error||message,'pm-status'+(error?' pm-error':''));status.id='pm-message';status.hidden=!error&&!message;status.setAttribute('role',error?'alert':'status');status.tabIndex=-1;host.append(status);
  heading(data);blueprint(data);detail(data);evidence(data);
  if(activeId){const next=document.getElementById(activeId);if(next&&host.contains(next)){next.focus({preventScroll:true});if(selection&&typeof next.setSelectionRange==='function')next.setSelectionRange(...selection);}}
 }
 P.subscribe(()=>render());
 window.AtlasProgramMapApp={render,summary:()=>M.toText(P.get(),options()),view:()=>M.view(P.get(),options()),showSection,showInventory,showRequirements,state:()=>({mode,panel:{...panel},targetSection})};
})();
