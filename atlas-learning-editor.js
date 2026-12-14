/* Focused access to the existing mapping controls; the saved map is unchanged. */
(function(global){
 'use strict';
 const doc=global.document,root=doc.getElementById('native-mapping');
 if(!root||doc.documentElement.dataset.atlasHub!=='true'||global.AtlasLearningEditor)return;
 const $=id=>root.querySelector('[id="'+id+'"]');
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const sections=[...root.children].filter(n=>n.tagName==='SECTION');
 const heading=el('div',undefined,'le-heading'),title=el('h3','Edit learning map'),done=el('button','Done editing'),guide=el('div',undefined,'le-guidance');
 title.id='le-title';title.tabIndex=-1;done.type='button';done.id='le-done';heading.append(title,done);root.prepend(heading,guide);
 root.classList.add('atlas-learning-editor');root.hidden=true;
 let active='',returnTarget=null;
 function clearFilters(){
  for(const row of root.querySelectorAll('.map-editor,.map-matrix-table tr,.map-matrix-table th,.map-matrix-table td'))row.hidden=false;
 }
 function showGuide(key){
  guide.replaceChildren();const registry=global.AtlasProposalPedagogy,g=key==='mapping'?registry?.mapping:registry?.fields?.[key];
  guide.hidden=!g;if(!g)return;
  guide.append(el('p',g.principle));
  if(g.example){const sample=el('p',undefined,'le-example');sample.append(el('strong','Example: '),doc.createTextNode(g.example.text));guide.append(sample);}
  const check=el('p',undefined,'le-check');check.append(el('strong','Quick check: '),doc.createTextNode(g.selfCheck));guide.append(check);
  const more=el('details'),summary=el('summary','Teaching basis');more.append(summary);
  if(key==='program-outcomes')more.append(el('p',registry.outcomeNote));
  if(g.caution)more.append(el('p',g.caution));
  const refs=el('p');for(const id of g.sourceIds||[]){const source=registry.sources[id];if(!source)continue;if(refs.childNodes.length)refs.append(doc.createTextNode(' · '));const a=el('a',source.label);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';refs.append(a);}more.append(refs);guide.append(more);
 }
 function render(){
  clearFilters();for(const section of sections)section.hidden=true;
  if(!active){root.hidden=true;return;}
  let target=$(active);
  if(!target){active='';root.hidden=true;return;}
  root.hidden=false;
  const section=target.closest('section');if(section)section.hidden=false;
  const isOutcome=!!target.closest('#map-outcomes')||active==='map-add-outcome',isCourse=!!target.closest('#map-courses')||active==='map-add-course',cell=target.closest('.map-matrix-table td');
  title.textContent=isOutcome?'Program learning outcome':isCourse?'Course role':cell?'Course and outcome relationship':active==='map-matrix'?'Full learning matrix':active==='map-summary'?'Coverage counts':active==='map-save'?'Map files':'Map details';
  showGuide(isOutcome?'program-outcomes':cell||active==='map-matrix'?'mapping':'');
  const panel=target.closest('.map-editor');if(panel)for(const row of section.querySelectorAll('.map-editor'))row.hidden=row!==panel;
  if(cell){
   const row=cell.parentElement,index=[...row.children].indexOf(cell),table=cell.closest('table');
   for(const other of table.tBodies[0].rows)other.hidden=other!==row;
   for(const [i,header] of [...table.tHead.rows[0].cells].entries())header.hidden=i!==0&&i!==index;
   for(const [i,value] of [...row.cells].entries())value.hidden=i!==0&&i!==index;
   table.classList.add('le-focused-cell');
  }else $('map-matrix')?.querySelector('table')?.classList.remove('le-focused-cell');
  // The section's long worksheet explanation is optional in the focused studio.
  for(const child of section?.children||[])if(['H2','P'].includes(child.tagName)||child.classList.contains('map-key'))child.classList.add('le-worksheet-intro');
  if(active==='map-save'){const files=target.closest('details');if(files)files.open=true;}
 }
 function open(targetId,options={}){
  if(!$(targetId))return false;
  if(!root.contains(doc.activeElement))returnTarget=doc.activeElement;
  active=targetId;render();
  const target=$(targetId);for(let n=target;n&&n!==root;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
  if(options.focus!==false)requestAnimationFrame(()=>{if(!target.isConnected)return;if(!target.matches('input,select,textarea,button,a[href],[tabindex]'))target.tabIndex=-1;target.focus({preventScroll:true});root.scrollIntoView({block:'start'});});
  return true;
 }
 function close(){
  global.AtlasToolProject?.flushAll();global.AtlasProject?.save();active='';render();
  const u=new URL(location.href);if(u.searchParams.get('section')?.startsWith('map-')){u.searchParams.delete('section');history.replaceState(null,'',u.href);}
  const fallback=doc.querySelector('#learning-visual-overview .lv-action')||doc.getElementById('design-tab-outcomes');
  (returnTarget?.isConnected&&returnTarget.getClientRects().length?returnTarget:fallback)?.focus();
 }
 done.addEventListener('click',close);
 root.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}});
 root.addEventListener('click',event=>{
  const id=event.target.closest('button')?.id;
  if(id==='map-add-outcome'||id==='map-add-course'){
   const list=$(id==='map-add-outcome'?'map-outcomes':'map-courses'),first=list?.lastElementChild?.querySelector('input,textarea,select');
   if(first)open(first.id);
  }
 });
 global.AtlasLearningEditor=Object.freeze({open,close,refresh:render,active:()=>active});
})(window);
