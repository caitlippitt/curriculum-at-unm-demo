/* Read-only visual views of the shared Atlas project. No new project state. */
(function(root,factory){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./degree-design-model.js'):root.AtlasDegreeDesign);
 if(node)module.exports=api;else{root.AtlasProjectVisuals=api;api.mount(root);}
})(typeof window==='object'?window:globalThis,function(D){
 'use strict';
 const colors=['#bd9857','#217a76','#558d85','#16565e','#6f7892','#a16446','#a8bdb0','#77847d'];
 const fmt=n=>Number(n.toFixed(6)).toLocaleString('en-US',{maximumFractionDigits:6});
 const norm=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,' ');
 const hasText=v=>typeof v==='string'&&v.trim().length>0;
 const recordHasText=v=>typeof v==='string'?hasText(v):Boolean(v&&Object.values(v.values||{}).some(hasText));
 const title=c=>c.kind==='Credit block'?(c.title.trim()||'Unnamed credit block'):(c.code.trim()||c.title.trim()||'Unnamed course');
 function sourceLabel(p){return p.baseline?(p.sourceBasis?.records?.length?p.catalogEdition+' published starting draft':'Imported or captured comparison'):'No comparison baseline';}
 function journey(p){
  const outcomes=p.mapping?.outcomes?.length||0,mapped=Object.values(p.mapping?.cells||{}).filter(x=>x.stage).length;
  const offerings=(p.rotation?.courses||[]).reduce((n,c)=>n+(c.offerings||[]).filter(o=>Object.values(o).some(v=>v!==null&&v!=='')).length,0);
  const pools=p.rotation?.pools?.length||0,consulted=hasText(p.review?.consultations),reviewed=['change','rationale','decisions','nextSteps'].some(k=>hasText(p.review?.[k]));
  return [
   {view:p.programId?'program':p.baseline?'plan':'workspace',title:p.baseline&&!p.sourceBasis?.records?.length?'Comparison baseline':'Published curriculum',status:p.baseline?(p.sourceBasis?.records?.length?'Source retained':'Comparison retained'):p.programId?'Program selected':'Choose a curriculum',recorded:Boolean(p.baseline),kind:'source'},
   {view:'plan',title:'Degree design',status:p.degree?.courses?.length?p.degree.courses.length+' course / credit entries':p.degree?'Draft opened':'Begin the draft',recorded:Boolean(p.degree?.courses?.length),kind:'design'},
   {view:'mapping',title:'Learning alignment',status:outcomes?outcomes+' outcomes · '+mapped+' mapped cells':p.mapping?.courses?.length?'Courses connected':'Add learning outcomes',recorded:outcomes>0||mapped>0,kind:'mapping'},
   {view:'rotation',title:'Rotation & resources',status:offerings||pools?offerings+' offering entries · '+pools+' resource pools':p.rotation?.courses?.length?'Courses connected':'Test delivery assumptions',recorded:offerings>0||pools>0,kind:'rotation'},
   {view:'collaboration',title:'Consultation',status:consulted?'Consultation notes recorded':p.selectedConnection?.relatedId?'Connection selected':'Explore connections',recorded:consulted,kind:'consultation'},
   {view:'evidence',title:'Evidence',status:recordHasText(p.evidence)?'Evidence notes recorded':'Document the evidence',recorded:recordHasText(p.evidence),kind:'evidence'},
   {view:'reviewers',title:'Proposal review',status:reviewed?'Review notes recorded':'Prepare the rationale',recorded:reviewed,kind:'review'}
  ];
 }
 function summarize(p){
  const result={hasDegree:Boolean(p.degree),candidateOnly:false,sourceLabel:sourceLabel(p),sourceConditions:p.sourceBasis?.unresolved?.length||0,journey:journey(p),scenario:null,analysis:null,terms:[],prior:[],unplaced:[],candidates:[],stageRows:[],changes:[],changeCounts:[],baselineAnalysis:null};
  if(!p.degree)return result;
  const s=D.validate(p.degree),a=D.analyze(s),ts=D.terms(s),byCode=new Map();
  for(const c of s.courses)if(c.kind==='Course'&&/^[A-Z][A-Z0-9]{1,11} [0-9]{2,5}[A-Z]{0,4}$/.test(norm(c.code))){const key=norm(c.code);byCode.set(key,[...(byCode.get(key)||[]),c.id]);}
  const duplicateIds=new Set([...byCode.values()].filter(ids=>ids.length>1).flat()),instances=[];
  for(const c of s.courses){
   const base={id:c.id,title:title(c),description:c.kind==='Course'&&c.code.trim()?c.title.trim():'',kind:c.kind,stage:c.stage,color:colors[D.STAGES.indexOf(c.stage)],credits:c.credits,duplicate:duplicateIds.has(c.id),additional:false,placement:c.placement};
   if(c.placement==='Not selected'){result.candidates.push(base);continue;}
   const term=c.placement==='Prior credit'?-1:c.placement==='Term'?c.term:null;
   instances.push({...base,term});
   // These are authored placements, not a second accounting engine. The aggregate
   // numbers below come exclusively from analyze(), including its exclusions.
   const repeatExcluded=c.extraEnrollments.length>0&&D.analyze({...s,courses:[c],groups:[]}).issues.some(issue=>issue.level==='Conflict'&&issue.category==='Repeat enrollment');
   for(const [i,e] of c.extraEnrollments.entries())instances.push({...base,term:e.term,credits:e.credits,additional:true,additionalExcluded:repeatExcluded,enrollment:i+2,placement:e.term===-1?'Prior credit':e.term===null?'Unplaced':'Term'});
  }
  result.scenario=s;result.analysis=a;result.candidateOnly=s.courses.length>0&&s.courses.every(c=>c.placement==='Not selected');
  result.terms=ts.map((t,i)=>({...t,...a.termRows[i],entries:instances.filter(c=>c.term===i)}));
  result.prior=instances.filter(c=>c.term===-1);result.unplaced=instances.filter(c=>c.term===null);
  result.stageRows=a.stageRows.map((r,i)=>({...r,color:colors[i]}));
  if(p.baseline){result.baselineAnalysis=D.analyze(p.baseline);result.changes=D.changeDetails(p.baseline,s);}
  result.changeCounts=['Added','Removed','Changed','Review identity'].map(name=>({name,count:result.changes.filter(c=>c.change===name).length}));
  return result;
 }
 function mount(global){
  const doc=global.document,P=global.AtlasProject;
  if(!doc||!P||!D)return;
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;};
  const routeButton=(text,view,cls='pv-link-button')=>{const b=el('button',text,cls);b.type='button';b.dataset.pvView=view;return b;};
  const editButton=(text,id,cls='pv-link-button')=>{const b=el('button',text,cls);b.type='button';b.dataset.pvEdit=id;return b;};
  const disclosure=(key,text)=>{const d=el('details',null,'pv-disclosure');d.dataset.pvDisclosure=key;d.append(el('summary',text));return d;};
  const heading=(kicker,text,note)=>{const h=el('div',null,'pv-heading'),copy=el('div');copy.append(el('p',kicker,'pv-kicker'),el('h3',text));if(note)copy.append(el('p',note,'pv-description'));h.append(copy);return h;};
  function chip(c){
   const b=editButton('',c.additional?c.id+'-repeat-term-'+(c.enrollment-2):c.id+'-placement','pv-course');b.style.setProperty('--pv-stage',c.color);
   const name=el('span',c.title,'pv-course-title');b.append(name);
   if(c.description)b.append(el('span',c.description,'pv-course-description'));
   b.append(el('span',(c.credits===null?'Credits unknown':fmt(c.credits)+' credits entered')+(c.additional?' · Enrollment '+c.enrollment:''),'pv-course-credit'));
   if(c.duplicate)b.append(el('span','Duplicate identity · excluded from totals','pv-course-flag'));
   else if(c.additionalExcluded)b.append(el('span','Repeat-credit conflict · excluded from totals','pv-course-flag'));
   if(c.kind==='Credit block')b.append(el('span','Provisional credit block','pv-course-flag'));
   b.setAttribute('aria-label','Edit '+c.title+(c.additional?', additional enrollment '+c.enrollment:'')+'; '+(c.credits===null?'credits unknown':fmt(c.credits)+' credits entered')+'; '+c.stage+((c.duplicate||c.additionalExcluded)?'; excluded from totals':''));
   return b;
  }
  function courseList(entries,key,limit=4){
   const box=el('div',null,'pv-course-list');
   for(const c of entries.slice(0,limit))box.append(chip(c));
   if(entries.length>limit){const more=disclosure(key,'Show '+(entries.length-limit)+' more '+(entries.length-limit===1?'entry':'entries'));for(const c of entries.slice(limit))more.append(chip(c));box.append(more);}
   return box;
  }
  function countText(a){return fmt(a.known)+' known credits'+(a.unknown?' · '+a.unknown+' unknown credit '+(a.unknown===1?'value':'values'):'');}
  function creditOverview(v){
   const s=v.scenario,a=v.analysis,box=el('div',null,'pv-credit-overview'),stat=el('div',null,'pv-credit-number'),content=el('div',null,'pv-credit-composition');
   stat.append(el('strong',fmt(a.total.known)),el('span','known selected credits'),el('small',s.totalMin===null?'Degree minimum not entered':'Entered degree minimum: '+fmt(s.totalMin)+' credits'));
   const stage=el('div',null,'pv-credit-stack');stage.setAttribute('role','img');stage.setAttribute('aria-label','Known selected credits by educational function: '+v.stageRows.filter(r=>r.count).map(r=>r.stage+' '+fmt(r.known)+(r.unknown?', '+r.unknown+' unknown credit values':'')).join('; '));
   if(a.total.known>0){for(const r of v.stageRows.filter(r=>r.known)){const seg=el('span');seg.style.width=(r.known/a.total.known*100)+'%';seg.style.backgroundColor=r.color;seg.title=r.stage+': '+fmt(r.known)+' known credits';stage.append(seg);}}
   else stage.append(el('span','Known selected credits will appear here','pv-credit-empty'));
   content.append(el('h4','How the selected curriculum fits together'),stage);
   const legend=el('ul',null,'pv-stage-legend');
   for(const r of v.stageRows.filter(r=>r.count)){const li=el('li'),swatch=el('i'),value=el('strong',fmt(r.known)+' cr');swatch.style.backgroundColor=r.color;swatch.setAttribute('aria-hidden','true');if(r.unknown)value.append(el('small',r.unknown+' unknown'));li.append(swatch,el('span',r.stage),value);legend.append(li);}
   if(!legend.children.length)legend.append(el('li','Select course or credit entries to see their educational functions.'));
   content.append(legend);
   const notes=[];if(a.total.unknown)notes.push(a.total.unknown+' selected credit '+(a.total.unknown===1?'value is':'values are')+' unknown');if(v.candidates.length)notes.push(v.candidates.length+' unselected candidates are outside these totals');if(a.excludedDuplicates)notes.push(a.excludedDuplicates+' duplicate course rows are excluded');
   if(notes.length)content.append(el('p',notes.join('. ')+'.','pv-note'));
   box.append(stat,content);return box;
  }
  function tray(titleText,entries,tally,key,kind,empty){
   const box=el('section',null,'pv-tray pv-tray-'+kind),header=el('div',null,'pv-tray-heading');
   header.append(el('h4',titleText),el('span',entries.length+' '+(entries.length===1?'entry':'entries'),'pv-count'));box.append(header);
   if(tally)box.append(el('p',countText(tally),'pv-tray-total'));
   if(entries.length)box.append(courseList(entries,key,3));else box.append(el('p',empty,'pv-note'));
   return box;
  }
  function starterOverview(v,p){
   const published=Boolean(p.sourceBasis?.records?.length),box=el('div',null,'pv-starter-overview'),minimum=el('div',null,'pv-starter-minimum'),copy=el('div',null,'pv-starter-copy');
   if(v.scenario.totalMin===null){minimum.append(el('strong','?'),el('span','Degree-credit minimum'),el('small','Not recorded in this draft'));}
   else minimum.append(el('strong',fmt(v.scenario.totalMin)),el('span','degree-credit minimum'),el('small','Entered in this working draft'));
   if(published&&p.baseline?.totalMin!==null&&p.baseline?.totalMin!==undefined)minimum.append(el('small','Published starting minimum: '+fmt(p.baseline.totalMin)+' credits'));
   copy.append(el('p',published?p.catalogEdition+' catalog starting point':'Recorded curriculum candidates','pv-kicker'),el('h4',p.programName||v.scenario.program||'Review the curriculum candidates'));
   const count=el('p',null,'pv-starter-count');count.append(el('strong',String(v.candidates.length)),el('span','unselected course / credit '+(v.candidates.length===1?'candidate':'candidates')));copy.append(count);
   copy.append(el('p','No draft selections or term placements yet. Review each entry and the requirement rules before choosing courses for the pathway.','pv-description'));
   copy.append(p.programId?routeButton('Review published requirements','program'):editButton('Review requirement groups','degree-groups'));
   box.append(minimum,copy);return box;
  }
  function starterCandidates(v){
   const box=el('div',null,'pv-starter-candidates');box.append(el('h4','Course candidates to review'),el('p','These entries are visible for consideration and remain outside selected-credit totals. Select a card to review or change its placement.','pv-note'),courseList(v.candidates,'starter-candidates',12));return box;
  }
  function design(v,p){
   const out=el('section',null,'pv-design');out.setAttribute('aria-label','Visual degree pathway');
   const head=v.candidateOnly?heading('CURRICULUM STARTING POINT',p.sourceBasis?.records?.length?'Start from the published curriculum.':'Begin with the recorded candidates.','Review the source, choose the courses, then shape the student pathway.'):heading('DEGREE PATHWAY','See the degree take shape.','Course placements and credit totals follow your working draft. Select an entry to edit it.');
   out.append(head);
   if(!v.hasDegree||!v.scenario.courses.length){
    const empty=el('div',null,'pv-empty');empty.append(el('h4','Start with a curriculum, then build its pathway.'),el('p','Your course selections, term placements and credit balance will appear here as the draft develops.'));
    const rail=el('div',null,'pv-empty-rail');for(const text of ['Foundations','Development','Advanced study','Culminating learning'])rail.append(el('span',text));empty.append(rail,routeButton('Choose published requirements',p.programId?'program':'workspace'));out.append(empty);return out;
   }
   if(v.candidateOnly)out.append(starterOverview(v,p),starterCandidates(v));else out.append(creditOverview(v));
   const pathHead=el('div',null,'pv-section-heading');pathHead.append(el('h4','A student pathway, term by term'),el('p','Only your entered placements appear in the terms. Course offerings and prerequisites are reviewed in Rotation & resources.','pv-note'));
   const terms=el('ol',null,'pv-terms');
   for(const t of v.terms){const card=el('li',null,'pv-term'+(!t.entries.length?' pv-term-empty':'')),h=el('div',null,'pv-term-heading'),credit=el('p',null,'pv-term-credit');h.append(el('span',String(t.index+1).padStart(2,'0'),'pv-term-index'),el('h5',t.label));credit.append(el('strong',fmt(t.known)),el('span','known credits'));
    if(v.scenario.termLimit!==null&&t.known-v.scenario.termLimit>0.000001){card.classList.add('pv-term-over');credit.append(el('small','Above entered limit of '+fmt(v.scenario.termLimit)));}
    if(t.unknown)credit.append(el('small',t.unknown+' unknown credit '+(t.unknown===1?'value':'values')));card.append(h,credit);
    if(t.entries.length)card.append(courseList(t.entries,'term-'+t.index));else card.append(el('p','No placements entered','pv-term-placeholder'));
    terms.append(card);
   }
   if(v.candidateOnly){const horizon=disclosure('empty-terms','Plan across '+v.terms.length+' '+(v.terms.length===1?'term':'terms'));horizon.classList.add('pv-planning-horizon');horizon.append(pathHead,terms);out.append(horizon);}
   else{
    out.append(pathHead,terms);
    const trays=el('div',null,'pv-trays');trays.append(tray('Prior credit',v.prior,v.analysis.prior,'prior','prior','No prior credit entered.'),tray('Selected, awaiting placement',v.unplaced,v.analysis.unplaced,'unplaced','unplaced','Every selected enrollment has a term or prior-credit placement.'));
    out.append(trays);
    const optional=disclosure('candidates','Unselected candidates · '+v.candidates.length);optional.classList.add('pv-candidates');optional.append(el('p','These entries remain outside the selected-credit totals. Review the published requirement and choice rules before selecting an entry.','pv-note'));
    if(v.candidates.length){const list=el('div',null,'pv-candidate-grid');for(const c of v.candidates)list.append(chip(c));optional.append(list);}else optional.append(el('p','No unselected candidates are recorded.','pv-note'));out.append(optional);
   }
   const foot=el('div',null,'pv-design-footer'),checks=editButton('Items to resolve · '+(v.analysis.conflicts+v.analysis.reviews),'degree-issues');foot.append(checks);
   out.append(foot,el('p','Credit totals use the degree checks. Duplicate identities and extra enrollments with unresolved repeat-credit rules are excluded as specified in those checks. Course cards show the placements you entered.','pv-note'));
   if(v.sourceConditions)out.append(el('p',v.sourceConditions+' published requirement conditions still need interpretation. The original source remains available in Saved published requirements.','pv-source-note'));
   return out;
  }
  function projectMap(v){
   const box=el('section',null,'pv-project-map');box.append(heading('CONNECTED PROJECT','One curriculum. Connected work.','Open any part of the project. Labels describe recorded content, not approval status.'));
   const steps=el('ol',null,'pv-journey');for(const [i,item] of v.journey.entries()){const li=el('li',null,item.recorded?'pv-recorded':'pv-not-started'),b=routeButton('',item.view,'pv-journey-step');b.append(el('span',String(i+1).padStart(2,'0'),'pv-step-index'),el('strong',item.title),el('span',item.status,'pv-step-status'));li.append(b);steps.append(li);}box.append(steps);return box;
  }
  function deltaBar(label,known,unknown,max,kind){const row=el('div',null,'pv-delta-bar pv-delta-'+kind),track=el('span',null,'pv-delta-track'),fill=el('i'),value=el('strong',fmt(known)+' cr');fill.style.width=(known/max*100)+'%';track.append(fill);track.setAttribute('aria-hidden','true');if(unknown)value.append(el('small',unknown+' unknown'));row.append(el('span',label,'pv-delta-label'),track,value);return row;}
  function review(v,p){
   const out=el('div',null,'pv-review'),recorded=disclosure('recorded-work','Recorded planning work');recorded.id='review-recorded-work';recorded.classList.add('atlas-secondary');recorded.append(projectMap(v));
   const box=el('section',null,'pv-change-overview');box.append(heading('BASELINE → WORKING DRAFT','Make the proposed changes visible.','Compare the saved starting draft with the current selections and rules.'));
   if(!v.hasDegree||!p.baseline){const empty=el('div',null,'pv-empty');empty.append(el('p','A saved baseline and a working draft are needed to visualize changes.'),routeButton('Open degree design','plan'));box.append(empty);out.append(box,recorded);return out;}
   const b=v.baselineAnalysis,a=v.analysis,compare=el('div',null,'pv-comparison-cards');
   for(const [label,number,note,cls] of [[v.sourceLabel,b.total.known,b.total.unknown+' unknown credit values','pv-baseline'],['Working draft',a.total.known,a.total.unknown+' unknown credit values','pv-proposal']]){const c=el('div',null,'pv-comparison-card '+cls);c.append(el('p',label),el('strong',fmt(number)),el('span','known selected credits'),el('small',note));compare.append(c);}box.append(compare);
   const counts=el('div',null,'pv-change-counts');for(const c of v.changeCounts){const n=el('div',null,'pv-change-count');n.append(el('strong',String(c.count)),el('span',c.name==='Review identity'?'Identity checks':c.name));counts.append(n);}box.append(counts,el('p','Counts refer to recorded course entries, requirement groups, scope rules and calendar changes. They are not program approvals or course equivalencies.','pv-note'));
   const stages=el('div',null,'pv-stage-comparison'),max=Math.max(1,...a.stageRows.map(r=>r.known),...b.stageRows.map(r=>r.known));
   for(const [i,r] of a.stageRows.entries()){const left=b.stageRows[i];if(!r.count&&!left.count)continue;const row=el('div',null,'pv-stage-pair'),h=el('h4',r.stage);h.style.setProperty('--pv-stage',colors[i]);row.append(h,deltaBar('Baseline',left.known,left.unknown,max,'baseline'),deltaBar('Draft',r.known,r.unknown,max,'draft'));stages.append(row);}if(stages.children.length)box.append(el('h4','Selected credits by educational function'),stages);
   if(v.changes.length){const detail=disclosure('changes','Inspect '+v.changes.length+' recorded '+(v.changes.length===1?'difference':'differences'));const list=el('ul',null,'pv-change-list');for(const row of v.changes){const li=el('li'),badge=el('span',row.change,'pv-change-badge');li.append(badge,el('strong',row.identity),el('span',row.category));list.append(li);}detail.append(list);box.append(detail);}else box.append(el('p','No differences in the compared fields yet.','pv-no-changes'));
   const actions=el('div',null,'pv-design-footer');actions.append(routeButton('Review the degree draft','plan'));box.append(actions);
   if(v.sourceConditions)box.append(el('p',v.sourceConditions+' source requirement conditions remain identified for interpretation. A visual comparison does not resolve them.','pv-source-note'));
   out.append(box,recorded);return out;
  }
  let project=P.get(),queued=false;
  const keys=new Map(),openDetails=new Map();
  function keepDisclosure(host){for(const d of host.querySelectorAll('[data-pv-disclosure]'))openDetails.set(host.id+':'+d.dataset.pvDisclosure,d.open);}
  function replace(host,content){keepDisclosure(host);host.replaceChildren(content);host.classList.add('atlas-project-visuals');for(const d of host.querySelectorAll('[data-pv-disclosure]'))d.open=openDetails.get(host.id+':'+d.dataset.pvDisclosure)===true;}
  function render(){queued=false;for(const [id,make] of [['degree-visual-overview',design],['review-visual-overview',review]]){const host=doc.getElementById(id);if(!host)continue;const signature=id==='degree-visual-overview'?JSON.stringify([project.id,project.degree,project.baseline,project.catalogEdition,project.programId,project.sourceBasis?.unresolved?.length]):JSON.stringify([project.id,project.degree,project.baseline,project.catalogEdition,project.sourceBasis?.records?.length,project.sourceBasis?.unresolved?.length,journey(project)]);if(keys.get(id)===signature||host.contains(doc.activeElement))continue;try{replace(host,make(summarize(project),project));keys.set(id,signature);}catch(error){replace(host,el('p','This project visual could not be updated: '+error.message,'pv-note'));}}}
  function queue(){if(queued)return;queued=true;global.requestAnimationFrame(render);}
  P.subscribe(p=>{project=p;queue();});global.addEventListener('atlas:view',queue);
  for(const id of ['degree-visual-overview','review-visual-overview']){const host=doc.getElementById(id);if(!host)continue;host.addEventListener('focusout',queue);host.addEventListener('click',event=>{const b=event.target.closest('button[data-pv-view],button[data-pv-edit]');if(!b||!host.contains(b))return;if(b.dataset.pvView){const p=P.get();global.AtlasShell?.route(b.dataset.pvView,b.dataset.pvView==='program'?{program:p.concentrationId||p.programId}:{});return;}global.AtlasShell?.route('plan',{designView:'pathway'});global.requestAnimationFrame(()=>{const target=doc.getElementById(b.dataset.pvEdit);if(!target)return;for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;if(!target.matches('input,select,textarea,button,a,[tabindex]'))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'auto'});});});}
  queue();
 }
 return Object.freeze({summarize,journey,sourceLabel,mount});
});
