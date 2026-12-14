/* Three visible views over one shared curriculum project. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),P=window.AtlasProject,D=window.AtlasDegreeDesign;
 const views=['map','outcomes','pathway'],root=$('degree-workspace'),editor=$('design-course-editor');
 if(!root||!P||!D)return;
 let active='map',editing=null,lastLauncher=null,returnId='',openingFile=false;
 const title=kind=>kind==='group'?'Edit requirement':'Edit course or credit block';
 function flush(){window.AtlasToolProject?.flushAll();P.save();}
 function clearFocus(){
  delete root.dataset.editKind;
  for(const n of root.querySelectorAll('.design-focused-entry'))n.classList.remove('design-focused-entry');
 }
 function target(){return editing?root.querySelector('[data-degree-disclosure="'+editing.kind+':'+editing.id+'"]'):null;}
 function refreshEditor(){
  clearFocus();if(!editing)return;
  const row=target();if(!row){closeEditor(false);return;}
  root.dataset.editKind=editing.kind;row.classList.add('design-focused-entry');row.open=true;
 }
 function closeEditor(restoreFocus=true){
  flush();editing=null;clearFocus();$('design-pathway-editor').append(root);editor.hidden=true;
  if(restoreFocus){
   if(!$(returnId)){if(returnId.startsWith('pm-requirement-'))window.AtlasProgramMapApp?.showRequirements({focus:false});else if(returnId.startsWith('pm-course-'))window.AtlasProgramMapApp?.showInventory('all',{focus:false});}
   const replacement=$(returnId),n=replacement|| (lastLauncher?.isConnected&&lastLauncher.getClientRects().length?lastLauncher:$('design-tab-map'));n?.focus();
  }
 }
 function activate(view,focus=false){
  active=views.includes(view)?view:'map';
  if(active!=='map'&&editing)closeEditor(false);
  for(const value of views){const button=$('design-tab-'+value),selected=value===active;$('design-'+value+'-pane').hidden=!selected;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;}
  $('hub-plan').dataset.designView=active;
  if(focus)$('design-tab-'+active).focus();
  return active;
 }
 function show(view){
  const next=views.includes(view)?view:'map';
  window.AtlasShell?.route('plan',{designView:next});activate(next);return next;
 }
 function edit(kind,id){
  flush();const p=P.get(),list=kind==='group'?p.degree?.groups:p.degree?.courses;
  if(!list?.some(row=>row.id===id))return false;
  lastLauncher=document.activeElement;returnId=kind==='group'?'pm-requirement-'+id:'pm-course-'+id;show('map');editing={kind,id};
  editor.hidden=false;editor.append(root);$('design-editor-title').textContent=title(kind);refreshEditor();
  requestAnimationFrame(()=>{const row=target(),field=row?.querySelector('input,select,textarea');field?.focus({preventScroll:true});editor.scrollIntoView({block:'start',behavior:'auto'});});return true;
 }
 function startBlank(){
  flush();if(!P.get().degree){const p=P.get(),degree=D.empty();degree.program=p.programName||p.title;degree.unit=p.unit;degree.edition=p.catalogEdition;P.setRecord('degree',degree);}
  show('map');return P.get().degree;
 }
 function add(kind){
  startBlank();closeEditor(false);
  const before=new Set((kind==='group'?P.get().degree.groups:P.get().degree.courses).map(row=>row.id));
  const control=$(kind==='group'?'degree-add-group':kind==='Credit block'?'degree-add-block':'degree-add-course');
  if(control.disabled)return false;control.click();flush();
  const row=(kind==='group'?P.get().degree.groups:P.get().degree.courses).find(item=>!before.has(item.id));
  return row?edit(kind==='group'?'group':'course',row.id):false;
 }
 $('design-view-tabs').addEventListener('click',event=>{const b=event.target.closest('[data-design-view]');if(b)show(b.dataset.designView);});
 $('design-view-tabs').addEventListener('keydown',event=>{
  const b=event.target.closest('[data-design-view]');if(!b)return;
  const i=views.indexOf(b.dataset.designView);let next;
  if(event.key==='ArrowRight')next=views[(i+1)%views.length];else if(event.key==='ArrowLeft')next=views[(i+views.length-1)%views.length];else if(event.key==='Home')next=views[0];else if(event.key==='End')next=views.at(-1);else return;
  event.preventDefault();show(next);$('design-tab-'+next).focus();
 });
 $('design-editor-done').addEventListener('click',()=>closeEditor());
 $('ap-open-file').addEventListener('click',()=>{openingFile=true;$('ap-import-file').click();});
 $('ap-import-file').addEventListener('change',()=>{if(openingFile&&$('ap-import-file').files.length){openingFile=false;$('ap-import').click();}});
 new MutationObserver(()=>{if(editing)refreshEditor();}).observe(root,{childList:true,subtree:true});
 window.AtlasDesignWorkspace=Object.freeze({show,activate,editCourse:id=>edit('course',id),editGroup:id=>edit('group',id),startBlank,addCourse:(kind='Course')=>add(kind),addGroup:()=>add('group'),closeEditor});
 const initial=new URL(location.href),legacy=initial.hash==='#view=mapping';
 activate(legacy?'outcomes':initial.searchParams.get('designView')||'map');
 if(initial.hash==='#view=plan'||legacy)window.AtlasShell?.handleView(legacy?'mapping':'plan');
})();
