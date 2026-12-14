/* Collaborate course-reference explorer. Uses the shared public source model; never writes project state. */
(function(){
  'use strict';
  const model=window.AtlasProgramConnections?.model,host=document.getElementById('home-program-preview');
  if(!model||!host)return;
  const get=id=>document.getElementById(id),select=get('homeConnectionProgram'),courseSelect=get('homeConnectionCourse'),map=get('homeConnectionMap'),more=get('homeConnectionMore'),legend=get('homeConnectionLegend');
  if(!courseSelect||!more||!legend)return;
  const categories=window.AtlasVisualModel.categories,INITIAL_TARGETS=12;
  let focusId='',selectedCourse='',lastProjectKey='',lastCampus=null,showAll=false;
  const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const shortName=p=>p.name.replace(/^(Bachelor of (?:Science|Arts)(?: in)?|Master of (?:Science|Arts)(?: in)?|Doctor of Philosophy(?: in)?)\s+/,'');
  const award=p=>({'Bachelor of Science':'B.S.','Bachelor of Arts':'B.A.','Master of Science':'M.S.','Master of Arts':'M.A.','Doctor of Philosophy':'Ph.D.'}[p.award]||p.award||p.level);
  const connectionUrl=id=>'?connectionsFor='+encodeURIComponent(id)+'#view=collaboration';
  const requirementsUrl=id=>'?program='+encodeURIComponent(id)+'#view=program';
  const category=p=>categories.find(item=>item.key===p.level)||{key:p.level,short:p.level,color:'#677d8c',ink:'#fff'};
  function path(svg,d,color){const line=document.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('d',d);line.style.stroke=color;svg.append(line);}
  function draw(){
    const svg=map.querySelector('svg'),focus=map.querySelector('.atlas-preview-focus'),course=map.querySelector('.atlas-course-focus');if(!svg||!focus||!course)return;
    const area=map.getBoundingClientRect();if(!area.width||!area.height)return;
    const relative=node=>{const box=node.getBoundingClientRect();return {left:box.left-area.left,right:box.right-area.left,top:box.top-area.top,bottom:box.bottom-area.top,x:box.left-area.left+box.width/2,y:box.top-area.top+box.height/2};};
    const a=relative(focus),b=relative(course),narrow=window.matchMedia('(max-width:780px)').matches;
    svg.setAttribute('viewBox','0 0 '+area.width+' '+area.height);svg.replaceChildren();
    if(narrow)path(svg,'M'+a.x+' '+a.bottom+' V'+b.top,'#367c72');
    else{const mid=(a.right+b.left)/2;path(svg,'M'+a.right+' '+a.y+' C'+mid+' '+a.y+' '+mid+' '+b.y+' '+b.left+' '+b.y,'#367c72');}
    map.querySelectorAll('.atlas-course-target').forEach((node,index)=>{
      const target=relative(node),color=node.style.getPropertyValue('--credential-color')||'#367c72';
      if(narrow){const gutter=8;path(svg,'M'+b.x+' '+b.bottom+' V'+(b.bottom+14)+' H'+gutter+' V'+target.y+' H'+target.left,color);}
      else{const mid=(b.right+target.left)/2;path(svg,'M'+b.right+' '+b.y+' C'+mid+' '+b.y+' '+mid+' '+target.y+' '+target.left+' '+target.y,color);}
    });
  }
  function targetRows(p,refs){
    if(selectedCourse){const focusReference=refs.find(ref=>ref.code===selectedCourse);return model.programsReferencing(selectedCourse,{campus:p.campus}).filter(hit=>hit.program.id!==p.id).map(hit=>({...hit,shared:[selectedCourse],viaConcentrations:!focusReference.direct||hit.concentrationOnly}));}
    return model.exactRelated(p.id,{campus:p.campus}).map(item=>{
      const refs=model.courseReferences(item.program.id).filter(ref=>item.shared.includes(ref.code)),children=new Map();
      for(const ref of refs)for(const child of ref.concentrations)children.set(child.id,child);
      return {...item,direct:refs.some(ref=>ref.direct),concentrationOnly:refs.length>0&&refs.every(ref=>!ref.direct),concentrations:[...children.values()]};
    });
  }
  function targetCard(item){
    const p=item.program,type=category(p),card=el('article',undefined,'atlas-course-target-card'),a=el('a',undefined,'atlas-preview-node atlas-course-target');
    a.href=requirementsUrl(p.id);a.dataset.program=p.id;a.dataset.credential=p.level;a.dataset.concentrationOnly=String(item.concentrationOnly);a.style.setProperty('--credential-color',type.color);a.style.setProperty('--credential-ink',type.ink);card.style.setProperty('--credential-color',type.color);
    const badge=el('span',type.short,'atlas-course-credential');a.append(badge,el('strong',shortName(p)),el('span',award(p),'atlas-preview-award'));
    const basis=selectedCourse?'Names '+selectedCourse:item.shared.length+' named course'+(item.shared.length===1?'':'s')+' in common';a.append(el('span',basis,'atlas-preview-basis'));
    if(item.concentrationOnly)a.append(el('span','Listed only in concentration options','atlas-preview-concentration'));
    else if(item.viaConcentrations)a.append(el('span','Includes concentration-specific references','atlas-preview-concentration'));
    a.setAttribute('aria-label','View published requirements for '+p.name+'; '+basis+'; '+type.short+(item.concentrationOnly?'; concentration-only reference':''));card.append(a);
    if(item.concentrations.length){const detail=el('details',undefined,'atlas-course-sources'),summary=el('summary','Concentration sources ('+item.concentrations.length+')'),list=el('ul');for(const child of item.concentrations){const li=el('li'),link=el('a',child.name);link.href=requirementsUrl(child.id);li.append(link);list.append(li);}detail.append(summary,list);card.append(detail);}
    return card;
  }
  function courseNode(p,refs){
    const box=el('section',undefined,'atlas-course-focus');box.dataset.course=selectedCourse;
    box.append(el('span',selectedCourse?'NAMED COURSE':'NAMED COURSE REFERENCES','atlas-course-kicker'));
    if(selectedCourse){
      const ref=refs.find(item=>item.code===selectedCourse);box.append(el('h4',selectedCourse),el('p',ref.direct?'Named in the focus program record.':'Named in a concentration of the focus program.','atlas-course-provenance'));
      if(ref.concentrations.length){const detail=el('details',undefined,'atlas-course-focus-sources'),summary=el('summary','Focus concentration sources ('+ref.concentrations.length+')'),list=el('ul');for(const child of ref.concentrations){const li=el('li'),a=el('a',child.name);a.href=requirementsUrl(child.id);li.append(a);list.append(li);}detail.append(summary,list);box.append(detail);}
      const all=el('button','Show all named courses','atlas-course-reset');all.type='button';all.dataset.homeCourse='';box.append(all);
    }else{
      box.append(el('h4',refs.length+' course codes'),el('p','Choose a code to follow that reference across the curriculum.','atlas-course-provenance'));
      const chips=el('div',undefined,'atlas-course-chips');
      const chip=ref=>{const button=el('button',ref.code,'atlas-course-chip');button.type='button';button.dataset.homeCourse=ref.code;button.setAttribute('aria-label','Explore '+ref.code+(ref.concentrationOnly?', named only in focus concentration records':''));return button;};
      for(const ref of refs.slice(0,12))chips.append(chip(ref));box.append(chips);
      if(refs.length>12){const detail=el('details',undefined,'atlas-course-focus-sources'),summary=el('summary','Show all '+refs.length+' named codes'),rest=el('div',undefined,'atlas-course-chips');for(const ref of refs.slice(12))rest.append(chip(ref));detail.append(summary,rest);box.append(detail);}
      if(refs.some(ref=>ref.concentrationOnly))box.append(el('p','Includes references from concentration options.','atlas-course-provenance'));
    }
    return box;
  }
  function render(){
    const p=model.program(focusId);if(!p){map.replaceChildren(el('p','Choose a program to explore its published course references.'));return;}
    select.value=p.id;
    const refs=model.courseReferences(p.id),allRelated=model.exactRelated(p.id,{campus:p.campus});if(!refs.some(ref=>ref.code===selectedCourse))selectedCourse='';
    courseSelect.replaceChildren(new Option('All named courses ('+refs.length+')',''),...refs.map(ref=>new Option(ref.code+(ref.concentrationOnly?' · concentration only':''),ref.code)));courseSelect.value=selectedCourse;courseSelect.disabled=!refs.length;
    const project=window.AtlasProject?.get(),isProject=project?.programId===p.id,context=isProject?(project.concentrationId?'Your project’s parent curriculum':'Your project'):'Exploring '+shortName(p)+' · '+award(p);
    get('homeConnectionContext').textContent=context+' · 2026–2027 catalog · '+refs.length+' named course codes · '+allRelated.length+' other offerings with a shared reference';
    get('homeConnectionOpen').href=connectionUrl(p.id);get('homeConnectionRequirements').href=requirementsUrl(p.id);
    map.classList.add('atlas-course-map');map.classList.remove('atlas-preview-empty');map.replaceChildren();delete map.dataset.mode;delete map.dataset.totalTargets;legend.replaceChildren();more.hidden=true;
    if(!refs.length){map.classList.add('atlas-preview-empty');map.append(el('strong',p.name),el('p','No exact named course codes are captured for this offering. Its published requirements and the disciplinary connection view remain available.'));return;}
    const targets=targetRows(p,refs).sort((a,b)=>categories.findIndex(x=>x.key===a.program.level)-categories.findIndex(x=>x.key===b.program.level)||b.shared.length-a.shared.length||a.program.name.localeCompare(b.program.name));
    const visible=showAll?targets:targets.slice(0,INITIAL_TARGETS);map.dataset.mode=selectedCourse?'course':'all';map.dataset.totalTargets=String(targets.length);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('atlas-preview-lines');svg.setAttribute('aria-hidden','true');map.append(svg);
    const focus=el('a',undefined,'atlas-preview-focus');focus.href=requirementsUrl(p.id);focus.setAttribute('aria-label','View published requirements for '+p.name);focus.append(el('span',isProject?(project.concentrationId?'Project’s parent program':'Your curriculum'):'Focus curriculum','atlas-preview-focus-label'),el('strong',shortName(p)),el('span',award(p)),el('small','Published source'));map.append(focus,courseNode(p,refs));
    const results=el('div',undefined,'atlas-course-results'),count=el('p',undefined,'atlas-course-result-count');count.id='homeCourseResultCount';count.setAttribute('role','status');count.textContent=targets.length+' other offering'+(targets.length===1?'':'s')+(selectedCourse?' name '+selectedCourse:' share at least one named code')+(visible.length<targets.length?' · Showing '+visible.length+' of '+targets.length:'');results.append(count);
    const grid=el('div',undefined,'atlas-course-target-grid');for(const item of visible)grid.append(targetCard(item));
    if(!targets.length)grid.append(el('p','No other parent offering in this campus catalog names '+(selectedCourse||'one of these captured codes')+'. This does not establish the absence of broader curricular connections.','atlas-course-empty'));results.append(grid);map.append(results);
    for(const type of categories){const n=targets.filter(item=>item.program.level===type.key).length;if(!n)continue;const item=el('span'),swatch=el('i',undefined,'atlas-course-legend-swatch');swatch.style.backgroundColor=type.color;swatch.setAttribute('aria-hidden','true');item.append(swatch,el('span',type.short+' · '+n));legend.append(item);}
    if(targets.length>INITIAL_TARGETS){more.hidden=false;more.textContent=showAll?'Show first '+INITIAL_TARGETS+' offerings':'Show all '+targets.length+' connected offerings';more.setAttribute('aria-expanded',String(showAll));more.setAttribute('aria-controls','homeConnectionMap');}
    requestAnimationFrame(draw);
  }
  function populate(preferred){
    const campus=get('homeCampus').value,options=model.programs.filter(p=>!campus||p.campus===campus);
    if(lastCampus!==campus||!select.options.length){select.replaceChildren(...options.map(p=>new Option(p.name+(campus?'':' · '+window.AtlasProgramHierarchy.campusLabel(p.campus)),p.id)));lastCampus=campus;}
    const next=options.some(p=>p.id===preferred)?preferred:options.some(p=>p.id===focusId)?focusId:options.some(p=>p.id===model.defaultId)?model.defaultId:options[0]?.id||'';
    if(next!==focusId){selectedCourse='';showAll=false;}focusId=next;render();
  }
  select.addEventListener('change',()=>{focusId=select.value;selectedCourse='';showAll=false;render();});
  courseSelect.addEventListener('change',()=>{selectedCourse=courseSelect.value;showAll=false;render();});
  more.addEventListener('click',()=>{showAll=!showAll;render();more.focus();});
  map.addEventListener('click',event=>{const button=event.target.closest('button[data-home-course]');if(!button||!map.contains(button))return;selectedCourse=button.dataset.homeCourse;showAll=false;render();courseSelect.focus();});
  get('homeCampus').addEventListener('change',()=>populate(focusId));
  window.AtlasProject?.subscribe(project=>{const key=(project.programId||'')+'|'+(project.concentrationId||'');if(key!==lastProjectKey){lastProjectKey=key;populate(project.programId);}else if(!focusId)populate(project.programId);});
  if(!focusId)populate('');
  window.addEventListener('atlas:view',event=>{if(event.detail.view==='collaboration')requestAnimationFrame(draw);});
  // An optional view can open without changing the route or project record.
  document.addEventListener('toggle',event=>{const detail=event.target;if(detail.tagName==='DETAILS'&&detail.open&&(detail.contains(map)||map.contains(detail)))requestAnimationFrame(draw);},true);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(map);else window.addEventListener('resize',draw);
})();
