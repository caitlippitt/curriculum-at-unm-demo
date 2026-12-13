/* Read-only visual views of authored offering and resource assumptions. */
(function(root,factory){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./rotation-model.js'):root.AtlasRotation);
 if(node)module.exports=api;else{root.AtlasRotationVisuals=api;api.mount(root);}
})(typeof window==='object'?window:globalThis,function(M){
 'use strict';
 const fmt=n=>Number(n.toFixed(6)).toLocaleString('en-US',{maximumFractionDigits:6});
 const name=c=>c.code.trim()||c.title.trim()||'Unnamed course '+c.id.slice(1);
 function summarize(raw){
  if(!raw)return {hasRecord:false,terms:[],rows:[],pools:[],issues:[],unknownOfferings:0};
  const s=M.validate(raw),e=M.evaluate(s);
  const rows=s.courses.map(c=>({
   id:c.id,name:name(c),title:c.title.trim(),role:c.role,
   placements:[c.term,...c.extraEnrollments.map(x=>x.term)].filter(t=>t!==null&&t>=0),
   cells:c.offerings.map((o,i)=>({term:i,sections:o.sections,state:o.sections===null?'unknown':o.sections===0?'none':'planned',studentPlacement:c.role!=='Other offering'&&[c.term,...c.extraEnrollments.map(x=>x.term)].includes(i)}))
  }));
  const pools=e.pools.map(p=>({...p,scale:Math.max(1,...p.terms.flatMap(t=>[t.knownLoad,t.available??0])),terms:p.terms.map(t=>({...t,
   budgetState:t.available===null?'unknown':t.knownLoad-t.available>0.000001?'over':'within',
   unknownOfferings:s.courses.filter(c=>c.offerings[t.term].sections===null&&(c.offerings[t.term].primary===p.id||c.offerings[t.term].support===p.id)).length
  }))}));
  return {hasRecord:true,terms:e.terms,rows,pools,issues:e.issues,path:e.path,loadUnit:s.loadUnit.trim()||'load units',unknownOfferings:rows.reduce((n,r)=>n+r.cells.filter(c=>c.state==='unknown').length,0)};
 }
 function mount(global){
  const doc=global.document,P=global.AtlasProject,host=doc?.getElementById('rotation-visual-overview');
  if(!host||!P||!M)return;
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,target,cls='rv-action')=>{const b=el('button',text,cls);b.type='button';b.dataset.rotationEdit=target;return b;};
  const head=(kicker,title,note)=>{const h=el('div',null,'rv-heading');h.append(el('p',kicker,'rv-kicker'),el('h3',title));if(note)h.append(el('p',note,'rv-note'));return h;};
  function offeringMap(v){
   const section=el('section',null,'rv-offerings');section.id='rotation-visual-offerings';
   section.append(head('COURSES × PLANNING SLOTS','See when the curriculum can run.','Read the offering pattern alongside the student placements you entered. Select any cell to edit its planned sections.'));
   if(!v.rows.length){
    const guide=el('ol',null,'rv-empty-guide');
    for(const [label,text] of [['Choose the courses','Select named courses in Degree design, or add other unit offerings below.'],['Enter planned sections','Keep unknown terms open; use zero only when no section is planned.'],['Check resources','Assign teaching or support pools and enter the workload budgets.']]){const li=el('li');li.append(el('strong',label),el('span',text));guide.append(li);}
    const actions=el('div',null,'rv-actions'),design=el('button','Choose courses in Design','rv-action');design.type='button';design.dataset.rotationView='plan';actions.append(design,button('Add an offering','rot-add-course'));
    section.append(guide,el('p','The rotation map will fill with your course and offering assumptions. Catalog course references alone do not establish an offering schedule.','rv-note'),actions);return section;
   }
   const legend=el('ul',null,'rv-legend');
   for(const [cls,label] of [['rv-unknown','? Unknown offering'],['rv-none','0 No section planned'],['rv-planned','1+ Planned sections'],['rv-placement','Outline: student placement']]){const li=el('li'),swatch=el('i',null,cls);swatch.setAttribute('aria-hidden','true');li.append(swatch,el('span',label));legend.append(li);}section.append(legend);
   const scroll=el('div',null,'rv-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Course offering map, scroll horizontally for additional planning slots');
   const table=el('table',null,'rv-map'),caption=el('caption','Entered course offerings by planning slot'),thead=el('thead'),hr=el('tr'),first=el('th','Course / pathway role');first.scope='col';hr.append(first);
   for(const t of v.terms){const th=el('th',t.label);th.scope='col';hr.append(th);}thead.append(hr);table.append(caption,thead);
   const tbody=el('tbody');
   for(const row of v.rows){const tr=el('tr'),th=el('th');th.scope='row';const title=button(row.name,'rot-'+row.id+'-code','rv-course-label');th.append(title,el('small',row.role));if(row.title&&row.title!==row.name)title.title=row.title;tr.append(th);
    for(const c of row.cells){const td=el('td'),b=button('', 'rot-'+row.id+'-off-'+c.term+'-sections','rv-cell rv-'+c.state+(c.studentPlacement?' rv-student':''));b.dataset.rotationCourse=row.id;b.dataset.rotationTerm=String(c.term);b.dataset.offeringState=c.state;b.dataset.studentPlacement=String(c.studentPlacement);
     const value=c.state==='unknown'?'?':String(c.sections),label=c.state==='unknown'?'Unknown':c.state==='none'?'No section':c.sections===1?'section':'sections';b.append(el('strong',value),el('span',label));
     b.setAttribute('aria-label',row.name+', '+v.terms[c.term].label+': '+(c.state==='unknown'?'offering count unknown':c.sections+' planned '+(c.sections===1?'section':'sections'))+(c.studentPlacement?'; student placement entered':'')+'. Edit planned sections.');td.append(b);tr.append(td);
    }tbody.append(tr);
   }
   table.append(tbody);scroll.append(table);section.append(el('p',v.terms.length+' planning '+(v.terms.length===1?'slot':'slots')+'. Scroll horizontally to see any columns beyond the current view.','rv-note'),scroll);
   const notes=[];if(v.unknownOfferings)notes.push(v.unknownOfferings+' offering '+(v.unknownOfferings===1?'count is':'counts are')+' still unknown');if(v.rows.some(r=>r.role==='Other offering'))notes.push('Other offerings contribute to unit workload and are outside the student pathway');
   if(notes.length)section.append(el('p',notes.join('. ')+'.','rv-note'));
   section.append(el('p','Outlines show entered placements, including additional enrollments that may still need repeat-credit review. Prerequisite and credit checks remain in the findings below.','rv-note'));
   if(v.issues.some(i=>i.category==='Course identity'&&i.level==='Conflict'))section.append(el('p','Duplicate course codes are recorded. Rotation totals include the entered rows; resolve duplicate identities before interpreting the workload.','rv-warning'));
   return section;
  }
  function resourceMap(v){
   const section=el('section',null,'rv-resources');section.id='rotation-visual-resources';
   section.append(head('ALLOCATED WORKLOAD × ENTERED BUDGET','See where resources may be stretched.','Only assigned offerings contribute to these bars. The workload unit and available budgets come from your scenario.'));
   if(!v.pools.length){const empty=el('div',null,'rv-resource-empty');empty.append(el('p','Add a teaching or instructional-support pool to compare assigned workload across the planning slots.'),button('Add a resource pool','rot-add-pool'));section.append(empty);return section;}
   section.append(el('p','Workload unit: '+v.loadUnit+'. Bars share a scale within each pool; outlined space shows its entered budget.','rv-note'));
   for(const p of v.pools){const pool=el('div',null,'rv-pool'),header=el('div',null,'rv-pool-heading');header.append(button(p.label.trim()||p.id,'rot-'+p.id+'-label','rv-pool-name'),el('span',p.kind));pool.append(header);
    const terms=el('div',null,'rv-resource-terms');
    for(const t of p.terms){const b=button('', 'rot-'+p.id+'-budget-'+t.term,'rv-resource-term rv-budget-'+t.budgetState);b.dataset.rotationPool=p.id;b.dataset.rotationTerm=String(t.term);b.dataset.budgetState=t.budgetState;b.dataset.unknownLoad=String(t.unknownLoad);
     b.append(el('strong',t.label,'rv-resource-label'));const amount=el('span',null,'rv-resource-amount');amount.append(el('b',fmt(t.knownLoad)),el('span','known allocated'));b.append(amount);
     const track=el('span',null,'rv-resource-track');track.setAttribute('aria-hidden','true');
     if(t.available!==null){const budget=el('i',null,'rv-budget-range');budget.style.width=(t.available/p.scale*100)+'%';track.append(budget);}
     const allocated=el('i',null,'rv-allocated-range');allocated.style.width=(t.knownLoad/p.scale*100)+'%';track.append(allocated);b.append(track,el('span',t.available===null?'Budget unknown':'Entered budget: '+fmt(t.available),'rv-budget-label'));
     if(t.budgetState==='over')b.append(el('span',fmt(t.knownLoad-t.available)+' above budget','rv-budget-alert'));
     if(t.unknownLoad)b.append(el('span',t.unknownLoad+' assigned '+(t.unknownLoad===1?'offering has':'offerings have')+' unknown load','rv-load-unknown'));
     if(t.unknownOfferings)b.append(el('span',t.unknownOfferings+' assigned offering '+(t.unknownOfferings===1?'count':'counts')+' unknown','rv-load-unknown'));
     b.setAttribute('aria-label',(p.label.trim()||p.id)+', '+t.label+': '+fmt(t.knownLoad)+' '+v.loadUnit+' known allocated; '+(t.available===null?'budget unknown':'entered budget '+fmt(t.available))+(t.budgetState==='over'?'; above budget':'')+(t.unknownLoad?'; '+t.unknownLoad+' assigned offerings with unknown load':'')+(t.unknownOfferings?'; '+t.unknownOfferings+' assigned offering counts unknown':'')+'. Edit available budget.');terms.append(b);
    }pool.append(terms);section.append(pool);
   }
   section.append(el('p','Unknown offering counts, unknown load per section and unassigned resources can leave workload incomplete. These bars do not establish staffing feasibility or convert the entered units into FTE or TA lines.','rv-note'));return section;
  }
  let project=P.get(),signature='',queued=false;
  function render(){queued=false;const key=JSON.stringify([project.id,project.rotation]);if(key===signature||host.contains(doc.activeElement))return;try{const v=summarize(project.rotation);host.replaceChildren(offeringMap(v),resourceMap(v));host.classList.add('atlas-rotation-visuals');signature=key;}catch(error){host.replaceChildren(el('p','The rotation visual could not be updated: '+error.message,'rv-note'));}}
  function queue(){if(queued)return;queued=true;global.requestAnimationFrame(render);}
  host.addEventListener('focusout',queue);host.addEventListener('click',event=>{const b=event.target.closest('button[data-rotation-edit],button[data-rotation-view]');if(!b||!host.contains(b))return;global.AtlasShell?.route(b.dataset.rotationView||'rotation',b.dataset.rotationEdit?{section:b.dataset.rotationEdit}:{});});
  P.subscribe(p=>{project=p;queue();});global.addEventListener('atlas:view',queue);queue();
 }
 return Object.freeze({summarize,mount});
});
