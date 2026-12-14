/* Program structure is a view of the shared inventory, not a second editor. */
(function(){
 'use strict';
 const M=window.AtlasProgramMap,P=window.AtlasProject,host=document.getElementById('program-map');
 if(!M||!P||!host)return;
 let moveId='',sectionEditor=null,message='',error='',lastSignature='',projectId='';
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const options=()=>({directory:window.AtlasProgramDirectory,analysis:window.AtlasProgramConnections?.analysis,evidence:window.AtlasConnectionEvidence});
 const button=(label,action,cls)=>{const node=el('button',label,cls);node.type='button';node.addEventListener('click',action);return node;};
 const focus=id=>{const node=document.getElementById(id);if(node)node.focus({preventScroll:true});};
 const credits=entry=>entry.credits===null?'Credits to verify':entry.credits+' '+(entry.credits===1?'credit':'credits');
 function action(fn){try{error='';fn();}catch(problem){error=problem.message;render(true);focus('pm-message');}}
 function commit(map,notice,focusId){
  message=notice;error='';P.setRecord('programMap',map);render(true);if(focusId)focus(focusId);
 }
 function openShared(method,arg){
  action(()=>{const workspace=window.AtlasDesignWorkspace;if(!workspace||typeof workspace[method]!=='function')throw Error('The shared course editor is not ready. Reload Atlas to continue.');workspace[method](arg);});
 }
 function emptyState(data){
  const intro=el('div',undefined,'pm-empty-start');
  intro.append(el('h2','Build a program map'),el('p','Start with a published program or create a blank draft. Organize the full curriculum into a few clear sections, then add requirement rules and explore student pathways.'));
  const actions=el('div',undefined,'pm-actions');
  const choose=button('Choose a published program',()=>window.AtlasShell?.route('explore'),'pm-primary');choose.id='pm-choose-program';
  const blank=button('Start a blank program map',()=>openShared('startBlank'));blank.id='pm-start-blank';actions.append(choose,blank);intro.append(actions);
  host.append(intro,el('p','Planning template · You can rename, add or remove these sections when you begin.','pm-template-note'));
  const outline=el('div',undefined,'pm-template-outline');
  for(const section of data.sections){const card=el('div');card.append(el('h3',section.title),el('p',section.description));outline.append(card);}
  host.append(outline);
 }
 function editSection(id){
  const data=M.view(P.get(),options()),section=data.map.sections.find(item=>item.id===id);
  if(!section)return;moveId='';sectionEditor={id,title:section.title,description:section.description};error='';render(true);focus('pm-section-title');
 }
 function sectionForm(data){
  const current=sectionEditor,form=el('form',undefined,'pm-section-editor');form.id='pm-section-editor';form.setAttribute('aria-labelledby','pm-section-editor-heading');
  const heading=el('h3',current.id?'Edit program section':'Add a program section');heading.id='pm-section-editor-heading';
  const titleLabel=el('label','Section title');titleLabel.htmlFor='pm-section-title';
  const title=el('input');title.id='pm-section-title';title.type='text';title.maxLength=160;title.required=true;title.value=current.title;title.addEventListener('input',()=>{current.title=title.value;});
  const descriptionLabel=el('label','What belongs in this section?');descriptionLabel.htmlFor='pm-section-description';
  const description=el('textarea');description.id='pm-section-description';description.maxLength=600;description.rows=2;description.value=current.description;description.addEventListener('input',()=>{current.description=description.value;});
  const hint=el('p','Describe the purpose of the section. Required courses, choice rules and term placement are edited separately.','pm-help');hint.id='pm-section-help';description.setAttribute('aria-describedby',hint.id);
  const actions=el('div',undefined,'pm-actions'),save=el('button',current.id?'Save section':'Add section','pm-primary');save.id='pm-save-section';save.type='submit';
  const cancel=button('Cancel',()=>{const returnId=current.id?'pm-edit-'+current.id:'pm-add-section';sectionEditor=null;error='';render(true);focus(returnId);});cancel.id='pm-cancel-section';actions.append(save,cancel);
  form.append(heading,titleLabel,title,descriptionLabel,description,hint,actions);
  if(current.id){
   const count=data.entries.filter(entry=>entry.sectionId===current.id).length,removeNote=el('p','Removing this section returns '+count+' '+(count===1?'entry':'entries')+' to “Courses to place.” Course details and requirement rules are kept.','pm-help');removeNote.id='pm-remove-help';
   const remove=button('Remove section',()=>action(()=>{const before=current.title;sectionEditor=null;commit(M.removeSection(data.map,current.id),'Removed “'+before+'”. Its courses are ready to place in another section.','pm-add-section');}),'pm-remove');remove.id='pm-remove-section';remove.setAttribute('aria-describedby',removeNote.id);form.append(removeNote,remove);
  }
  form.addEventListener('submit',event=>{event.preventDefault();action(()=>{
   const titleText=current.title.trim(),descriptionText=current.description.trim();
   const next=current.id?M.renameSection(data.map,current.id,titleText,descriptionText):M.addSection(data.map,titleText,descriptionText);
   const id=current.id||next.sections[next.sections.length-1].id;sectionEditor=null;commit(next,'Saved “'+titleText+'”.','pm-edit-'+id);
  });});
  return form;
 }
 function courseRow(entry,data){
  const row=el('li',undefined,'pm-course');row.dataset.pmRow=entry.id;
  const main=el('div',undefined,'pm-course-main'),identity=el('div',undefined,'pm-course-identity');
  const edit=button(entry.code||entry.title||'Untitled entry',()=>openShared('editCourse',entry.id),'pm-course-name');edit.id='pm-course-'+entry.id;edit.dataset.pmEditCourse=entry.id;edit.setAttribute('aria-label','Edit '+entry.label);
  identity.append(edit);if(entry.code&&entry.title)identity.append(el('span',entry.title,'pm-course-title'));
  const meta=el('div',undefined,'pm-course-meta'),role=el('span',entry.role.label,'pm-role');role.dataset.pmRole=entry.id;role.dataset.role=entry.role.key;role.dataset.basis=entry.role.basis;
  meta.append(role,el('span',credits(entry),'pm-course-credits'));
  if(entry.duplicate)meta.append(el('span','Duplicate course code · review','pm-duplicate'));
  identity.append(meta);
  if(entry.role.detail&&(entry.role.key==='unresolved'||entry.role.key==='concentration'||entry.role.key==='block'))identity.append(el('p',entry.role.detail,'pm-help'));
  if(entry.role.basis==='draft'&&entry.catalog.key!=='unresolved')identity.append(el('p','Catalog context: '+entry.catalog.label+(entry.catalog.detail?'. '+entry.catalog.detail:''),'pm-catalog-role'));
  const actions=el('div',undefined,'pm-course-actions'),move=button(moveId===entry.id?'Close move':'Move',()=>{moveId=moveId===entry.id?'':entry.id;sectionEditor=null;render(true);focus(moveId?'pm-section-for-'+entry.id:'pm-move-'+entry.id);},'pm-move');
  move.id='pm-move-'+entry.id;move.dataset.pmMoveCourse=entry.id;move.setAttribute('aria-label',(moveId===entry.id?'Close move for ':'Move ')+entry.label);move.setAttribute('aria-expanded',String(moveId===entry.id));move.setAttribute('aria-controls','pm-move-editor-'+entry.id);actions.append(move);main.append(identity,actions);row.append(main);
  if(moveId===entry.id){
   const panel=el('div',undefined,'pm-move-editor');panel.id='pm-move-editor-'+entry.id;
   const label=el('label','Program section for '+entry.label);label.htmlFor='pm-section-for-'+entry.id;
   const select=el('select');select.id=label.htmlFor;select.dataset.pmCourse=entry.id;select.append(new Option('Courses to place',''));
   for(const section of data.map.sections)select.append(new Option(section.title,section.id));select.value=entry.sectionId;
   const help=el('p','This changes where the course appears on the program map. Its requirement role and student pathway stay as entered.','pm-help');help.id='pm-move-help-'+entry.id;select.setAttribute('aria-describedby',help.id);
   select.addEventListener('change',()=>action(()=>{const section=data.map.sections.find(item=>item.id===select.value);commit(M.assign(data.map,entry.key,select.value),entry.label+' moved to '+(section?.title||'Courses to place')+'.',select.id);}));
   panel.append(label,select,help);row.append(panel);
  }
  return row;
 }
 function ruleSummary(rule,full=false){
  const box=el('div',undefined,'pm-rule');box.dataset.pmRule=rule.id;
  const heading=button(rule.name,()=>openShared('editGroup',rule.id),'pm-rule-title');heading.dataset.pmEditGroup=rule.id;heading.setAttribute('aria-label','Edit requirement '+rule.name);
  if(full)heading.id='pm-requirement-'+rule.id;
  box.append(heading,el('p',rule.rule));
  if(full){
   box.append(el('p','Applies to: '+(rule.members.join('; ')||'No entries assigned.'),'pm-rule-members'));
   if(rule.notes)box.append(el('p',rule.notes,'pm-rule-notes'));
   if(rule.spansSections)box.append(el('p','This rule includes entries in more than one program section or in Courses to place.','pm-help'));
  }
  if(rule.needsReview)box.append(el('span','Rule needs review','pm-rule-review'));
  return box;
 }
 function sectionCard(section,data){
  const card=el('section',undefined,'pm-section');card.dataset.pmSection=section.id;card.setAttribute('aria-labelledby','pm-title-'+section.id);
  const header=el('div',undefined,'pm-section-heading'),heading=el('h3',section.title);heading.id='pm-title-'+section.id;
  const edit=button('Edit section',()=>editSection(section.id),'pm-section-edit');edit.id='pm-edit-'+section.id;edit.dataset.pmEditSection=section.id;edit.setAttribute('aria-label','Edit section '+section.title);
  header.append(heading,edit);card.append(header);
  if(section.description)card.append(el('p',section.description,'pm-section-description'));
  card.append(el('p',section.entries.length+' '+(section.entries.length===1?'entry':'entries'),'pm-section-count'));
  if(section.entries.length){const list=el('ul',undefined,'pm-course-list');for(const entry of section.entries)list.append(courseRow(entry,data));card.append(list);}
  else card.append(el('p','Move courses here from the list below.','pm-empty-section'));
  if(section.rules.length){const rules=el('div',undefined,'pm-section-rules');rules.append(el('h4','Requirement rules'));for(const rule of section.rules)rules.append(ruleSummary(rule));card.append(rules);}
  if(sectionEditor?.id===section.id)card.append(sectionForm(data));
  return card;
 }
 function mainMap(data,project){
  const header=el('div',undefined,'pm-heading'),headingText=el('div');headingText.append(el('h2','Program map'),el('p','Organize the curriculum into clear sections. Every course option stays on this map, including options outside the current student pathway.'));
  const actions=el('div',undefined,'pm-actions');
  const addCourse=button('Add course',()=>openShared('addCourse','Course'),'pm-primary');addCourse.id='pm-add-course';
  const addSection=button('Add section',()=>{moveId='';sectionEditor={id:'',title:'',description:''};error='';render(true);focus('pm-section-title');});addSection.id='pm-add-section';addSection.disabled=data.map.sections.length>=M.MAX_SECTIONS;
  actions.append(addCourse,addSection);header.append(headingText,actions);host.append(header);
  const orientation=el('div',undefined,'pm-orientation');
  const count=data.summary.entryCount+' '+(data.summary.entryCount===1?'curriculum entry':'curriculum entries');
  orientation.append(el('strong',count),el('span',data.summary.assignedCount+' placed · '+data.summary.unassignedCount+' to place'));
  if(data.summary.degreeMinimum!==null)orientation.append(el('span','Entered degree minimum: '+data.summary.degreeMinimum+' credits'));
  host.append(orientation);
  host.append(el('p','Planning sections · These headings are editable. A section name does not make a course required or elective.','pm-template-note'));
  if(data.catalog){
   const source=el('p',data.catalog.edition+' catalog context. '+data.catalog.roleBasis+'. ','pm-source');
   if(/^https?:\/\//.test(data.catalog.url||'')){const link=el('a','View catalog requirements');link.href=data.catalog.url;link.target='_blank';link.rel='noopener';source.append(link);}host.append(source);
  }else host.append(el('p',data.sourceReason+' Use requirement rules to record the intended required courses and choices.','pm-source'));
  if(sectionEditor&&!sectionEditor.id)host.append(sectionForm(data));
  const grid=el('div',undefined,'pm-sections');for(const section of data.sections)grid.append(sectionCard(section,data));host.append(grid);
  const tray=el('section',undefined,'pm-unassigned');tray.id='pm-unassigned';tray.setAttribute('aria-labelledby','pm-unassigned-heading');
  const trayHeading=el('h3','Courses to place ('+data.unassigned.length+')');trayHeading.id='pm-unassigned-heading';tray.append(trayHeading,el('p',data.unassigned.length?'Use Move to choose a section. Open a course name to edit its details in the shared course editor.':'All current entries have a program section. New courses will appear here.'));
  if(data.unassigned.length){const list=el('ul',undefined,'pm-course-list');for(const entry of data.unassigned)list.append(courseRow(entry,data));tray.append(list);}
  else if(!data.entries.length)tray.append(button('Add the first course',()=>openShared('addCourse','Course')));
  host.append(tray);
  const requirements=el('section',undefined,'pm-requirements');requirements.id='pm-requirements';requirements.setAttribute('aria-labelledby','pm-requirements-heading');
  const reqHeading=el('div',undefined,'pm-section-heading'),h=el('h3','Requirement rules');h.id='pm-requirements-heading';const addRule=button('Add requirement rule',()=>openShared('addGroup'));addRule.id='pm-add-requirement';reqHeading.append(h,addRule);requirements.append(reqHeading);
  requirements.append(el('p','State what students must complete: all courses in a set, a number of choices, or a minimum number of credits. Rules can include courses across several sections.'));
  if(data.rules.length)for(const rule of data.rules)requirements.append(ruleSummary(rule,true));
  else requirements.append(el('p','No draft rules entered. Catalog role labels show documented course references; record the intended choice counts and minimum credits here.','pm-help'));
  host.append(requirements);
  if(data.catalogIssues.length){
   const source=el('details',undefined,'pm-source-issues'),summary=el('summary','Source conditions to review ('+data.catalogIssues.length+')');
   source.append(summary,el('p','These source conditions remain available while you organize the map. Resolve the applicable conditions in the requirement rules and proposal draft.'));
   const list=el('ul');for(const issue of data.catalogIssues)list.append(el('li',issue));source.append(list);host.append(source);
  }
 }
 function render(force=false){
  const project=P.get();
  if(projectId!==project.id){projectId=project.id;moveId='';sectionEditor=null;message='';error='';}
  if(sectionEditor?.id&&!project.programMap?.sections.some(section=>section.id===sectionEditor.id)&&project.programMap)sectionEditor=null;
  if(moveId&&!project.degree?.courses.some(course=>course.id===moveId))moveId='';
  const signature=JSON.stringify([project.id,project.degree,project.baseline,project.programMap,project.programId,project.concentrationId,project.catalogEdition,project.sourceSnapshot,project.sourceBasis,moveId,sectionEditor,message,error]);
  if(!force&&signature===lastSignature)return;lastSignature=signature;
  const active=host.contains(document.activeElement)?document.activeElement:null,activeId=active?.id,selection=active&&['INPUT','TEXTAREA'].includes(active.tagName)?[active.selectionStart,active.selectionEnd]:null;
  host.replaceChildren();
  const status=el('p',error||message,'pm-status'+(error?' pm-error':''));status.id='pm-message';status.hidden=!error&&!message;status.setAttribute('role',error?'alert':'status');status.tabIndex=-1;host.append(status);
  try{const data=M.view(project,options());data.hasDegree?mainMap(data,project):emptyState(data);}
  catch(problem){status.textContent='The program map could not be shown. '+problem.message;status.hidden=false;status.setAttribute('role','alert');}
  if(activeId){const next=document.getElementById(activeId);if(next&&host.contains(next)){next.focus({preventScroll:true});if(selection&&typeof next.setSelectionRange==='function')next.setSelectionRange(...selection);}}
 }
 P.subscribe(()=>render());
 window.AtlasProgramMapApp={render,summary:()=>M.toText(P.get(),options()),view:()=>M.view(P.get(),options())};
})();
