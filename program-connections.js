/* Progressive, accessible connection map. No network or student data. */
(function(){
  'use strict';
  const root=document.getElementById('programConnections');if(!root)return;
  const hierarchy=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory);
  const model=window.AtlasProgramConnectionsModel.create(window.AtlasProgramDirectory,window.AtlasVisualCourseReferences,hierarchy,window.AtlasDisciplinaryConnections);
  const get=id=>document.getElementById(id),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const map=get('pcMap'),select=get('pcProgram');let focusId=model.defaultId,selectedId='',connections=[];
  const label=p=>p.name.replace(/^(Bachelor of (?:Science|Arts)(?: in)?|Master of (?:Science|Arts)(?: in)?|Doctor of Philosophy(?: in)?)\s+/,'');
  const award=p=>({'Bachelor of Science':'B.S.','Bachelor of Arts':'B.A.'}[p.award]||p.award||p.level);
  const requirements=id=>'?program='+encodeURIComponent(id)+'#view=program';
  for(const p of model.programs){const option=document.createElement('option');option.value=p.id;option.textContent=p.name+' · '+window.AtlasProgramHierarchy.campusLabel(p.campus);select.append(option);}
  function routeUrl(focus,selected){const url=new URL(window.location.href);url.searchParams.set('connectionsFor',focus);if(selected)url.searchParams.set('connection',selected);else url.searchParams.delete('connection');url.hash='view=collaboration';return url;}
  function writeRoute(){const url=routeUrl(focusId,selectedId);if(url.href!==window.location.href)window.history.pushState(null,'',url);window.dispatchEvent(new CustomEvent('atlas:connection',{detail:{programId:focusId,relatedId:selectedId}}));}
  function draw(){
    const svg=map.querySelector('svg'),center=map.querySelector('.pc-focus');if(!svg||!center)return;
    const box=map.getBoundingClientRect(),f=center.getBoundingClientRect(),w=box.width,h=box.height;if(!w||!h)return;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('width',w);svg.setAttribute('height',h);svg.replaceChildren();
    const fx=f.left-box.left+f.width/2,fy=f.top-box.top+f.height/2,fb=f.bottom-box.top,narrow=root.getBoundingClientRect().width<=580;
    map.querySelectorAll('[data-pc-program]').forEach((node,i)=>{
      const n=node.getBoundingClientRect(),nx=n.left-box.left+n.width/2,ny=n.top-box.top+n.height/2,item=connections[i];let d;
      if(narrow){
        const sy=fb+5,ty=n.top-box.top-5;
        if(i<2){const mid=(sy+ty)/2;d='M'+fx+' '+sy+' C'+fx+' '+mid+' '+nx+' '+mid+' '+nx+' '+ty;}
        else{const left=i%2===0,gutter=left?3:w-3,side=left?n.left-box.left-5:n.right-box.left+5,turn=sy+7;d='M'+fx+' '+sy+' C'+fx+' '+turn+' '+gutter+' '+turn+' '+gutter+' '+(turn+10)+' L'+gutter+' '+(ny-10)+' Q'+gutter+' '+ny+' '+side+' '+ny;}
      }else{
        const dx=nx-fx,dy=ny-fy,ss=Math.min((f.width/2+6)/Math.abs(dx),(f.height/2+6)/Math.abs(dy)),ts=Math.min((n.width/2+6)/Math.abs(dx),(n.height/2+6)/Math.abs(dy));
        const sx=fx+dx*ss,sy=fy+dy*ss,tx=nx-dx*ts,ty=ny-dy*ts,mx=(sx+tx)/2;d='M'+sx+' '+sy+' C'+mx+' '+sy+' '+mx+' '+ty+' '+tx+' '+ty;
      }
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.dataset.kind=item.shared.length?'course':'discipline';path.dataset.selected=String(item.program.id===selectedId);svg.append(path);
    });
  }
  function detail(id,write=false){
    const item=connections.find(x=>x.program.id===id)||connections[0];get('pcDetail').hidden=!item;if(!item){selectedId='';return;}
    selectedId=item.program.id;
    map.querySelectorAll('[data-pc-program]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.pcProgram===selectedId)));
    get('pcDetailTitle').textContent=label(model.program(focusId))+' '+award(model.program(focusId))+' ↔ '+label(item.program)+' '+award(item.program);
    get('pcReason').textContent=item.reason;get('pcCompare').textContent=item.compare;
    get('pcCourses').open=false;
    get('pcCourseSummary').textContent=item.shared.length?'Sources and '+item.shared.length+' shared course code'+(item.shared.length===1?'':'s'):'Sources for this connection';
    get('pcCourseList').innerHTML=item.shared.map(code=>'<li>'+escape(code)+'</li>').join('');
    get('pcCourseNote').hidden=!item.shared.length;
    get('pcCourseNote').textContent='Includes required and optional course references.'+(item.viaConcentrations?' Some shared codes appear within concentration options.':'')+' An adviser can help determine how courses apply to a student’s degree.';
    get('pcBasisNote').textContent=item.kind==='discipline'?'Suggested disciplinary relationship, based on the program descriptions below.':'Published course references; requirements and elective choices can differ.';
    get('pcSources').innerHTML=item.sources.map(s=>'<li><a href="'+escape(s.url)+'" target="_blank" rel="noopener noreferrer">'+escape(s.title)+'</a></li>').join('');
    get('pcRequirements').href=requirements(item.program.id);get('pcRequirements').setAttribute('aria-label','View requirements for '+item.program.name);
    get('pcFocusRequirements').href=requirements(focusId);get('pcFocusRequirements').textContent='View '+label(model.program(focusId))+' requirements';
    get('pcRecenter').textContent='Explore '+label(item.program);get('pcRecenter').dataset.pcFocus=item.program.id;
    if(write)writeRoute();requestAnimationFrame(()=>{draw();if(write&&root.getBoundingClientRect().width<=580&&window.matchMedia('(pointer: coarse)').matches)get('pcDetail').scrollIntoView({block:'start'});});
  }
  function render(id,relatedId,write=false){
    const focus=model.program(id);if(!focus){get('pcInvalid').hidden=false;focusId=model.defaultId;}else{get('pcInvalid').hidden=true;focusId=focus.id;}
    const p=model.program(focusId);select.value=focusId;connections=model.related(focusId);
    const disciplines=new Set(connections.filter(x=>x.kind==='discipline').map(x=>x.discipline));
    get('pcContext').textContent='2026–27 catalog'+(disciplines.size?' · '+disciplines.size+' disciplinary connections':'');
    map.innerHTML='<svg class="pc-lines" aria-hidden="true"></svg><div class="pc-focus"><strong>'+escape(label(p))+'</strong><span>'+escape(award(p))+'</span></div>'+connections.map(item=>'<button class="pc-node" type="button" data-pc-program="'+escape(item.program.id)+'" aria-pressed="false" aria-controls="pcDetail"><strong>'+escape(label(item.program))+'</strong><span class="pc-award">'+escape(award(item.program))+'</span><span class="pc-basis">'+escape(item.label)+'</span></button>').join('');
    get('pcEmpty').hidden=!!connections.length;get('pcLegend').hidden=!connections.length;map.hidden=!connections.length;
    get('pcEmptyRequirements').href=requirements(focusId);
    detail(relatedId,false);if(write)writeRoute();requestAnimationFrame(draw);
  }
  function syncRoute(){if(window.location.hash!=='#view=collaboration')return;const q=new URL(window.location.href).searchParams;render(q.get('connectionsFor')||model.defaultId,q.get('connection'));}
  select.addEventListener('change',()=>render(select.value,'',true));
  map.addEventListener('click',event=>{const button=event.target.closest('[data-pc-program]');if(button)detail(button.dataset.pcProgram,true);});
  get('pcRecenter').addEventListener('click',()=>{render(get('pcRecenter').dataset.pcFocus,'',true);select.focus();});
  window.addEventListener('popstate',syncRoute);window.addEventListener('hashchange',syncRoute);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(map);else window.addEventListener('resize',draw);
  window.AtlasProgramConnections={model,syncRoute,draw};
  const q=new URL(window.location.href).searchParams;render(q.get('connectionsFor')||model.defaultId,q.get('connection'));
})();
