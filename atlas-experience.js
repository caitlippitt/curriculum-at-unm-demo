/* Home connection preview: the same public model and native routes as Collaborate. */
(function(){
  'use strict';
  const model=window.AtlasProgramConnections?.model;
  const host=document.getElementById('home-program-preview');
  if(!model||!host)return;
  const get=id=>document.getElementById(id),select=get('homeConnectionProgram'),map=get('homeConnectionMap');
  let focusId='',lastProjectId='',lastCampus=null,links=[];
  const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  const shortName=p=>p.name.replace(/^(Bachelor of (?:Science|Arts)(?: in)?|Master of (?:Science|Arts)(?: in)?|Doctor of Philosophy(?: in)?)\s+/,'');
  const award=p=>({'Bachelor of Science':'B.S.','Bachelor of Arts':'B.A.','Master of Science':'M.S.','Master of Arts':'M.A.','Doctor of Philosophy':'Ph.D.'}[p.award]||p.award||p.level);
  const connectionUrl=(id,related)=>'?connectionsFor='+encodeURIComponent(id)+(related?'&connection='+encodeURIComponent(related):'')+'#view=collaboration';
  const requirementsUrl=id=>'?program='+encodeURIComponent(id)+'#view=program';
  function draw(){
    const svg=map.querySelector('svg'),center=map.querySelector('.atlas-preview-focus');if(!svg||!center)return;
    const area=map.getBoundingClientRect(),source=center.getBoundingClientRect();if(!area.width||!area.height)return;
    svg.setAttribute('viewBox','0 0 '+area.width+' '+area.height);svg.replaceChildren();
    const sx=source.left-area.left+source.width/2,sy=source.top-area.top+source.height/2;
    const narrow=window.matchMedia('(max-width:780px)').matches;
    map.querySelectorAll('.atlas-preview-node').forEach((node,index)=>{
      const box=node.getBoundingClientRect(),tx=box.left-area.left+box.width/2,ty=box.top-area.top+box.height/2;
      let path;
      if(narrow){
        const fromY=source.bottom-area.top,toY=box.top-area.top;
        if(index<2){const mid=(fromY+toY)/2;path='M'+sx+' '+fromY+' C'+sx+' '+mid+' '+tx+' '+mid+' '+tx+' '+toY;}
        else{const gutter=index%2===0?5:area.width-5,side=index%2===0?box.left-area.left:box.right-area.left;path='M'+sx+' '+fromY+' V'+(fromY+12)+' H'+gutter+' V'+ty+' H'+side;}
      }else{
        const left=tx<sx,fromX=left?source.left-area.left:source.right-area.left,toX=left?box.right-area.left:box.left-area.left;
        const mid=(fromX+toX)/2;path='M'+fromX+' '+sy+' C'+mid+' '+sy+' '+mid+' '+ty+' '+toX+' '+ty;
      }
      const line=document.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('d',path);line.dataset.kind=links[index].shared.length?'course':'discipline';svg.append(line);
    });
  }
  function render(){
    const p=model.program(focusId);if(!p){map.replaceChildren(el('p','Choose a program to explore its published connections.'));return;}
    select.value=p.id;links=model.related(p.id);
    const project=window.AtlasProject?.get(),isProject=project?.programId===p.id;
    get('homeConnectionContext').textContent=(isProject?'Your project':'Exploring '+shortName(p)+' · '+award(p))+' · '+p.campus+' · 2026–2027 catalog';
    get('homeConnectionOpen').href=connectionUrl(p.id);get('homeConnectionRequirements').href=requirementsUrl(p.id);
    map.replaceChildren();
    if(!links.length){map.classList.add('atlas-preview-empty');const empty=el('div');empty.append(el('strong',p.name),el('p','No connection is recorded for this program in the captured course references and sourced disciplinary links. Its published requirements are still available.'));map.append(empty);return;}
    map.classList.remove('atlas-preview-empty');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('atlas-preview-lines');svg.setAttribute('aria-hidden','true');map.append(svg);
    const center=el('a',undefined,'atlas-preview-focus');center.href=requirementsUrl(p.id);center.setAttribute('aria-label','View published requirements for '+p.name);center.append(el('span',isProject?'Your curriculum':'Focus curriculum','atlas-preview-focus-label'),el('strong',shortName(p)),el('span',award(p)));map.append(center);
    links.forEach((item,index)=>{
      const a=el('a',undefined,'atlas-preview-node');a.href=connectionUrl(p.id,item.program.id);a.dataset.kind=item.shared.length?'course':'discipline';a.style.setProperty('--preview-row',String(Math.floor(index/2)+1));a.style.setProperty('--preview-col',String(index%2===0?1:3));
      const basis=item.shared.length?item.shared.length+' named course'+(item.shared.length===1?'':'s')+' in common':item.label;
      a.setAttribute('aria-label','Explore '+p.name+' and '+item.program.name+': '+basis);
      a.append(el('strong',shortName(item.program)),el('span',award(item.program),'atlas-preview-award'),el('span',basis,'atlas-preview-basis'));
      if(item.viaConcentrations)a.append(el('span','Includes concentration references','atlas-preview-concentration'));
      map.append(a);
    });
    requestAnimationFrame(draw);
  }
  function populate(preferred){
    const campus=get('homeCampus').value;
    const options=model.programs.filter(p=>!campus||p.campus===campus);
    if(lastCampus!==campus||!select.options.length){select.replaceChildren(...options.map(p=>new Option(p.name+(campus?'':' · '+p.campus),p.id)));lastCampus=campus;}
    focusId=options.some(p=>p.id===preferred)?preferred:options.some(p=>p.id===focusId)?focusId:options.some(p=>p.id===model.defaultId)?model.defaultId:options[0]?.id||'';
    render();
  }
  select.addEventListener('change',()=>{focusId=select.value;render();});
  get('homeCampus').addEventListener('change',()=>populate(focusId));
  window.AtlasProject?.subscribe(project=>{if(project.programId!==lastProjectId){lastProjectId=project.programId;populate(project.programId);}else if(!focusId)populate(project.programId);});
  if(!focusId)populate('');
  window.addEventListener('atlas:view',e=>{if(e.detail.view==='home')requestAnimationFrame(draw);});
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(map);else window.addEventListener('resize',draw);
})();
