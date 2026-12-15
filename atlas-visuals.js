/* Accessible interactive curriculum atlas. No external graphics libraries or network calls. */
(function(root){'use strict';
const M=root.AtlasVisualModel,H=root.AtlasProgramHierarchy;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('en-US'), pct=(n,t)=>t?100*n/t:0,round=n=>Number(n.toFixed(5));
const glyphs={compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',network:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M11 7.5 6 16.5m7-9 5 9m-10.5 2.5h9"/>',check:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 8 2 2 4-4m-6 7h6"/>'};
const icon=name=>'<svg class="atlas-work-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>';
const state={tree:'level',campusMode:'count',trend:'all',historyScope:'university',connectionCollege:'',connectionCampus:'Main + North Campus',connectionMeasure:'all',connectionGenEd:false,connectionNode:'',connectionScope:'within',path:'shared',pair:[],code:null};
let all=[],rows=[],hierarchy=null,campus='',groups=[],bound=false,openDirectory=null;
let stopTreeWatch=()=>{},stopMatrixWatch=()=>{};
let organization=null,organizationRows=null,organizationData=null;
function watchSize(node,update){update();if(root.ResizeObserver){const observer=new root.ResizeObserver(update);observer.observe(node);return ()=>observer.disconnect();}root.addEventListener('resize',update);root.addEventListener('atlas:view',update);return ()=>{root.removeEventListener('resize',update);root.removeEventListener('atlas:view',update);};}
function fitPhoneTree(tree,items){
 const update=()=>{if(!root.matchMedia('(max-width:470px)').matches)return;const {width,height}=tree.getBoundingClientRect();if(!width||!height)return;const rects=new Map(M.treemap(items,width,height).map(r=>[r.key,r]));for(const tile of tree.querySelectorAll('[data-home-value]')){const r=rects.get(tile.dataset.homeValue);if(r)for(const k of ['x','y','w','h'])tile.style.setProperty('--phone-'+k,round(r[k])+'%');}};
 return watchSize(tree,update);
}
const programLink=r=>'<a href="?program='+esc(r.id)+'#view=program">'+esc(r.name)+'</a>';
function legend(parts){return '<div class="av-legend">'+parts.map(c=>'<span><i style="--swatch:'+c.color+'"></i>'+esc(c.short)+'</span>').join('')+'</div>';}
function panel(title,kicker,body,cls=''){return '<section class="av-panel '+cls+'"><div class="av-panel-heading"><div class="av-kicker">'+esc(kicker)+'</div><h4>'+esc(title)+'</h4></div>'+body+'</section>';}
function modeButton(action,value,label,active){return '<button type="button" class="av-toggle" data-av-action="'+action+'" data-av-value="'+esc(value)+'" aria-pressed="'+(active?'true':'false')+'">'+esc(label)+'</button>';}
function treeToolbar(total,level,caption){return '<div class="av-map-toolbar"><div class="av-map-total"><strong>'+fmt(total)+'</strong><span>parent offerings</span></div><div class="av-map-controls"><div class="av-modes" aria-label="Group the landscape">'+modeButton('tree','level','Credential type',level)+modeButton('tree','unit','Academic area',!level)+'</div><p class="av-map-caption">'+esc(caption)+'</p></div></div>';}
function renderPortfolio(){
 // The compact overview and Collaborate share the same sourced organizational tree.
 // Compound catalog affiliations stay separate rather than being assigned to an inferred college.
 const direct=new Map(),other=[];
 for(const record of rows){
  const unit=String(record.unit||'').trim();
  if(unit&&!unit.includes(';')&&unit!=='Interdepartmental Shared Credit and Dual Degrees'){
   if(!direct.has(unit))direct.set(unit,[]);
   direct.get(unit).push(record);
  }else other.push(record);
 }
 const groups=[...direct].map(([key,records])=>({key,records,n:records.length})).sort((a,b)=>b.n-a.n||a.key.localeCompare(b.key));
 const tree=organizationTree(),arts='College of Arts & Sciences';
 const areaNode=tree.find({campus:'Main + North Campus',college:arts});
 const divisions=areaNode&&(!campus||campus==='Main + North Campus')?tree.children(areaNode.id).filter(node=>node.type==='division'&&node.rows.length):[];
 const max=Math.max(1,...groups.map(g=>g.n));
 const entries=groups.map(g=>{
  const link='<button class="av-home-area" type="button" data-home-key="unit" data-home-value="'+esc(g.key)+'" aria-label="Explore '+esc(g.key)+', '+fmt(g.n)+' directly affiliated listings"><span>'+esc(M.shortArea(g.key))+'</span><span class="av-home-area-track" aria-hidden="true"><i style="width:'+round(100*g.n/max)+'%"></i></span><strong>'+fmt(g.n)+'</strong></button>';
  if(g.key!==arts||!divisions.length)return link;
  const children=divisions.map(node=>'<button class="av-home-division" type="button" data-home-key="division" data-home-value="'+esc(node.division)+'" aria-label="Explore Arts & Sciences '+esc(node.label)+', '+fmt(node.rows.length)+' directly affiliated listings"><span>'+esc(node.label)+'</span><span class="av-home-division-track" aria-hidden="true"><i style="width:'+round(100*node.rows.length/Math.max(1,areaNode.rows.length))+'%"></i></span><strong>'+fmt(node.rows.length)+'</strong></button>').join('');
  return '<div class="av-home-arts"><div class="av-home-arts-parent">'+link+'</div><div class="av-home-division-links" role="group" aria-label="College of Arts & Sciences academic divisions">'+children+'</div></div>';
 }).join('');
 const otherEntry=other.length?'<p class="av-home-other">'+fmt(other.length)+' listings have joint or other catalog affiliations. They remain available through program search and credential types in <a href="#view=explore">Explore</a>.</p>':'';
 $('av-treemap-panel').innerHTML='<section class="av-panel av-home-landscape" aria-labelledby="home-landscape-heading"><div class="av-home-toolbar"><div class="av-modes" aria-label="View the curricular landscape">'+modeButton('tree','level','Credential types',false)+modeButton('tree','unit','Academic areas',true)+'</div><p class="av-map-caption">'+fmt(rows.length)+' parent listings · 2026–2027</p></div><p class="av-home-hint">The bars show how many programs and credentials are listed in each college or school. The College of Arts & Sciences is organized into three areas: Humanities, Social Sciences, and Natural Sciences.</p><div id="homePortfolio" class="av-home-areas">'+entries+'</div>'+otherEntry+'</section>';
}
function renderTree(){
 stopTreeWatch();stopTreeWatch=()=>{};
 if(state.tree==='unit'){renderPortfolio();return;}
 const types=[
  ...M.categories.slice(0,4).map(c=>({key:c.key,label:c.short,n:rows.filter(r=>r.level===c.key).length,color:c.color,ink:c.ink,filter:'level'})),
  {key:'Shared Credit',label:'Shared-credit programs',n:rows.filter(r=>r.award==='Shared Credit').length,color:'#677d8c',ink:'#fff',filter:'award'},
  {key:'Dual Degree',label:'Dual-degree programs',n:rows.filter(r=>r.award==='Dual Degree').length,color:'#b3d7ce',ink:'#163b37',filter:'award'}
 ];
 const total=rows.length,sum=types.reduce((n,c)=>n+c.n,0);
 const blocks=types.filter(c=>c.n>0).map(c=>'<button type="button" class="av-home-segment av-tile" data-home-key="'+c.filter+'" data-home-value="'+esc(c.key)+'" data-av-count="'+c.n+'" style="--tile-color:'+c.color+';--tile-ink:'+c.ink+';flex:'+c.n+'" title="'+esc(c.label+': '+fmt(c.n)+' listings')+'" aria-label="Explore '+esc(c.label)+', '+fmt(c.n)+' listings"></button>').join('');
 const keys=types.map(c=>'<button type="button" class="av-home-credential av-tile" data-home-key="'+c.filter+'" data-home-value="'+esc(c.key)+'" data-av-count="'+c.n+'" aria-label="Explore '+esc(c.label)+', '+fmt(c.n)+' listings"><span class="av-home-dot" style="background:'+c.color+'"></span><span>'+esc(c.label)+'</span><strong>'+fmt(c.n)+'</strong></button>').join('');
 $('av-treemap-panel').innerHTML='<section class="av-panel av-home-landscape" aria-labelledby="home-landscape-heading"><div class="av-home-toolbar"><div class="av-modes" aria-label="View the curricular landscape">'+modeButton('tree','level','Credential types',true)+modeButton('tree','unit','Academic areas',false)+'</div><p class="av-map-caption">'+fmt(total)+' parent listings · 2026–2027</p></div><div class="av-home-proportions" role="group" aria-label="Proportional distribution of the six credential categories">'+blocks+'</div><div class="av-home-credentials">'+keys+'</div><p class="av-home-footnote">Select a category to explore its published programs. Counts are catalog listings, not enrollment.'+(sum!==total?' '+fmt(total-sum)+' additional listings are not classified in these six groups.':'')+'</p></section>';
}

function renderCampuses(){
 const allCampus=M.campusComposition(all),max=Math.max(1,...allCampus.map(c=>c.n));
 const bars=allCampus.map(c=>'<button type="button" class="av-home-campus'+(campus===c.campus?' av-home-campus-active':'')+'" data-av-action="campus" data-av-value="'+esc(c.campus)+'" aria-pressed="'+String(campus===c.campus)+'" aria-label="View '+esc(H.campusLabel(c.campus))+', '+fmt(c.n)+' published listings"><span>'+esc(H.campusLabel(c.campus))+'</span><span class="av-home-campus-track" aria-hidden="true"><i style="width:'+round(100*c.n/max)+'%"></i></span><strong>'+fmt(c.n)+'</strong></button>').join('');
 $('av-campus-panel').innerHTML=panel('Compare our campuses','2026–2027 CATALOG','<p class="av-home-subtitle">Parent listings by campus. Select a campus to explore its curriculum.</p><div class="av-home-campus-list">'+bars+'</div><p class="av-home-footnote">Counts describe published listings, not enrollment.</p>','av-campus-panel');
}

function renderTrend(){
 // Follow the campus currently chosen on Home. The published series is descriptive, not an approval chronology.
 const data=M.historicalSeries(root.AtlasHistoricalInventory,campus,'all');
 const n=data.map(p=>p.n),min=Math.min(...n),max=Math.max(...n),pad=Math.max(5,Math.ceil((max-min)*.4)),lo=Math.max(0,min-pad),hi=max+pad;
 const x=i=>30+i*112,y=v=>75-(v-lo)/(hi-lo)*58;
 const points=data.map((p,i)=>[x(i),y(p.n)]);
 const line=points.map(([a,b],i)=>(i?'L':'M')+a+' '+b.toFixed(2)).join(' ');
 const svg='<svg class="av-home-trend" viewBox="0 0 400 110" role="img" aria-label="'+esc('Catalog listings: '+data.map(p=>p.label+' '+p.n).join('; '))+'"><path d="M24 83 H374" stroke="#d7e2dd"/><path d="'+line+'" fill="none" stroke="#397e78" stroke-width="2.8" stroke-linecap="round"/>'+points.map(([a,b],i)=>'<g><circle cx="'+a+'" cy="'+b+'" r="4.2" fill="#397e78"/><text x="'+a+'" y="'+(b-11)+'" fill="#254f47" text-anchor="middle" font-size="13" font-weight="700">'+fmt(n[i])+'</text><text x="'+a+'" y="104" fill="#526663" text-anchor="middle" font-size="11">'+esc(data[i].label)+'</text></g>').join('')+'</svg>';
 $('av-trend-panel').innerHTML=panel('Curriculum over time','CATALOG HISTORY','<p class="av-home-subtitle">'+esc(campus?H.campusLabel(campus):'University-wide')+' · Parent listings across four catalog editions</p>'+svg+'<p class="av-home-footnote">Changes in published listings do not establish program approvals or closures. <a href="history.html">Explore catalog history</a>.</p>','av-trend-panel');
}

function renderPathways(){
 const parts=M.pathwayGroups(rows),active=parts.find(x=>x.key===state.path)||parts[0];if(!active.records.length&&parts.some(x=>x.records.length)){state.path=parts.find(x=>x.records.length).key;}
 const selected=parts.find(x=>x.key===state.path),total=parts.reduce((a,p)=>a+p.records.length,0);
 const branches='<div class="av-path-architecture"><div class="av-path-root"><strong>'+total+'</strong><span>Published pathways</span></div><svg class="av-path-branches" viewBox="0 0 300 38" aria-hidden="true" preserveAspectRatio="none"><path d="M150 0 V12 M75 38 V12 H225 V38" fill="none" stroke="#84aca2" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="av-path-options">'+parts.map(p=>'<button type="button" data-av-action="path" data-av-value="'+p.key+'" aria-pressed="'+String(state.path===p.key)+'" aria-controls="av-path-programs" '+(!p.records.length?'disabled':'')+'><strong>'+p.records.length+'</strong><span>'+esc(p.label)+'</span><small>'+(state.path===p.key?'Showing pathways':'Explore pathways')+'</small></button>').join('')+'</div><p class="av-note">Select a pathway type, then open a named pathway to read its published requirements.</p></div>';
 const list=selected.records.length?'<div id="av-path-programs" class="av-path-programs"><h5>'+esc(selected.label)+' <span>'+selected.records.length+' published records</span></h5><div class="av-path-list" tabindex="0" role="region" aria-label="'+esc(selected.label)+' program list"><ul>'+selected.records.map(r=>'<li>'+programLink(r)+(r.unit!==r.campus?'<small>'+esc(M.shortArea(r.unit))+'</small>':'')+'</li>').join('')+'</ul></div></div>':'<div id="av-path-programs"><p class="av-note">No such pathway records appear in this catalog scope.</p></div>';
 $('av-path-panel').innerHTML=panel('Pathways between degrees','04 / SHARED & DUAL DEGREES','<p class="av-description">See where the catalog already connects degrees through shared-credit and dual-degree pathways.</p><div class="av-path-layout">'+branches+list+'</div><p class="av-note">The branches organize published pathway types. They do not represent student transitions or establish an individual student’s eligibility.</p>','av-path-panel');
}
function organizationTree(){
 const data=root.AtlasOrganizationData;
 if(!organization||organizationRows!==all||organizationData!==data){
  organization=root.AtlasOrganization.build(all,data);organizationRows=all;organizationData=data;
 }
 return organization;
}
function organizationLabel(node,includeCampus=false){
 const name=node.type==='campus'?H.campusLabel(node.campus):node.label;
 return name+(includeCampus&&node.type==='college'?' · '+H.campusLabel(node.campus):'');
}
function organizationUnits(tree,node){
 if(!node)return [];
 if(node.type==='unit')return [node];
 return tree.children(node.id).flatMap(child=>organizationUnits(tree,child));
}
function connectionNode(tree){
 const selected=tree.get(state.connectionNode);
 return selected||(state.connectionCollege&&tree.find({campus:state.connectionCampus,college:state.connectionCollege}))||tree.find({campus:state.connectionCampus})||tree.get(tree.rootId);
}
function selectConnectionNode(id){
 const tree=organizationTree(),node=tree.get(id);if(!node)return;
 if(node.type==='program'){openProgramConnections(node.record?.id);return;}
 state.connectionNode=node.id;state.connectionCampus=node.campus||'';state.connectionCollege=node.college||'';
 state.connectionScope='within';state.pair=[];state.code=null;renderConnections();$('av-organization-title')?.focus();
}
function openProgramConnections(id){
 const controller=root.AtlasProgramConnections;if(!id||!controller)return;
 Object.assign(controller.state,{view:'program',programId:id,concentrationId:'',all:false,selectedId:'',selectedUnit:'',selectedFrom:'',includeGeneralEducation:state.connectionGenEd});
 if($('pcSearch'))$('pcSearch').value='';
 controller.render(true);$('programConnections')?.scrollIntoView({block:'start',behavior:'auto'});$('pcProgram')?.focus({preventScroll:true});
}
function connectionComparison(tree,node){
 const chain=tree.ancestors(node.id),college=chain.find(parent=>parent.type==='college');
 const modes=[{key:'within',label:node.type==='division'?'Within this division':node.type==='unassigned'?'Within these units':node.type==='unit'?'Within this unit':node.type==='college'?'Within this college':node.type==='campus'?'Within this campus':'Across campuses'}];
 if(node.type==='division'||node.type==='unassigned')modes.push({key:'across',label:'Across divisions'});
 else if(node.type==='unit')modes.push({key:'across',label:'Across this college'});
 if(college)modes.push({key:'university',label:'Across UNM'});
 if(!modes.some(mode=>mode.key===state.connectionScope))state.connectionScope='within';
 let nodes=tree.children(node.id),focusId='',label='';
 if(state.connectionScope==='across'){
  nodes=node.type==='unit'?organizationUnits(tree,college):tree.children(college.id);focusId=node.id;
 }else if(state.connectionScope==='university'){
  nodes=[...tree.nodes.values()].filter(item=>item.type==='college');focusId=college?.id||'';
 }
 const types=new Set(nodes.map(item=>item.type));
 if(types.has('division'))label='Divisions'+(types.has('unassigned')?' and units awaiting confirmation':'');
 else if(types.has('unit'))label='Departments and program units';
 else if(types.has('program'))label='Programs and credentials';
 else if(types.has('college'))label='Colleges, schools, and other groups';
 else label='Campuses';
 return {nodes,modes,focusId,label,includeCampus:state.connectionScope==='university'};
}
function renderOrganization(tree,node,projection,analysis){
 const children=tree.children(node.id),childGroups=root.AtlasOrganization.evidenceGroups(tree,children,projection,analysis,{includeGeneralEducation:state.connectionGenEd});
 const evidence=new Map(childGroups.map(group=>[group.nodeId,group]));
 const kind={institution:'University',campus:'Campus',college:'College or school',division:'Division',unassigned:'Placement to confirm',unit:'Department or program unit',program:'Program or credential'};
 const actionName=child=>child.type==='program'?'connection-program':'connection-node';
 const kindLabel=child=>child.type==='college'?(child.joint?'Joint affiliation':/\b(?:College|School)\b/.test(child.label)?'College or school':'Program group'):kind[child.type];
 const cards=items=>items.map(child=>{
  const group=evidence.get(child.id),units=organizationUnits(tree,child).length;
  const count=child.type==='program'?(child.record.award||child.record.level||'Published program'):(units&&child.type!=='unit'?units+' '+(units===1?'unit':'units')+' · ':'')+child.rows.length+' '+(child.rows.length===1?'program or credential':'programs and credentials');
  const next=child.type==='program'?'Explore connections':child.type==='unit'?'View programs':child.type==='division'||child.type==='unassigned'?'View units':'Explore group';
  return '<button type="button" class="av-org-tile'+(child.type==='division'?' av-org-division':'')+(child.type==='unassigned'?' av-org-pending':'')+'" data-av-action="'+actionName(child)+'" data-av-value="'+esc(child.type==='program'?child.record.id:child.id)+'" data-av-node="'+esc(child.id)+'" data-av-type="'+esc(child.type)+'" data-av-count="'+child.rows.length+'" aria-label="'+esc(next+': '+organizationLabel(child)+'. '+count)+'"><span class="av-org-kind">'+esc(kindLabel(child))+'</span><strong>'+esc(organizationLabel(child))+'</strong><span class="av-org-count">'+esc(count)+'</span>'+(group?.withRefs===0?'<span class="av-org-coverage">Course references not captured</span>':'')+'<span class="av-org-next">'+next+' <span aria-hidden="true">›</span></span></button>';
 }).join('');
 const chain=tree.ancestors(node.id),breadcrumb='<nav id="av-organization-breadcrumb" aria-label="Curriculum organization"><ol>'+chain.map((item,index)=>'<li>'+(index===chain.length-1?'<span aria-current="location">'+esc(organizationLabel(item))+'</span>':'<button type="button" data-av-action="connection-node" data-av-value="'+esc(item.id)+'">'+esc(organizationLabel(item))+'</button>')+'</li>').join('')+'</ol></nav>';
 const pending=children.filter(child=>child.type==='unassigned'),known=children.filter(child=>child.type!=='unassigned');
 const childKind=known.some(child=>child.type==='division')?'Divisions':known.some(child=>child.type==='unit')?'Departments and program units':known.some(child=>child.type==='program')?'Programs and credentials':node.type==='institution'?'Campuses':'Colleges, schools, and other groups';
 const bounded=known.length>6,rosterHint=bounded?'<p id="av-org-roster-hint" class="av-org-scroll-hint">All '+known.length+' '+esc(childKind.toLowerCase())+' are listed. Scroll vertically to browse.</p>':'';
 let roster=known.length?rosterHint+'<div id="av-organization-roster" class="av-org-grid'+(known.every(child=>child.type==='division')?' av-org-divisions':'')+(bounded?' av-org-scroll':'')+'" aria-label="'+esc(childKind)+'"'+(bounded?' tabindex="0" role="region" aria-describedby="av-org-roster-hint"':'')+'>'+cards(known)+'</div>':'<p class="av-note">'+(node.type==='division'?'Department assignments for this division are not yet confirmed.':'No program records are captured within this group.')+'</p>';
 if(pending.length)roster+='<div class="av-org-unassigned">'+cards(pending)+'</div>';
 const units=organizationUnits(tree,node).length,counts=(node.type!=='unit'&&units?units+' '+(units===1?'unit':'units')+' · ':'')+node.rows.length+' '+(node.rows.length===1?'program or credential':'programs and credentials');
 return breadcrumb+'<div class="av-org-heading"><div><p class="av-kicker">'+esc(childKind)+'</p><h5 id="av-organization-title" tabindex="-1">'+esc(organizationLabel(node))+'</h5></div><p class="av-note">'+esc(counts)+'</p></div>'+roster;
}
function organizationSources(tree,node){
 const sourceIds=new Set(tree.ancestors(node.id).flatMap(item=>item.sourceIds||[])),sources=[...sourceIds].map(id=>tree.sources.get(id)).filter(Boolean);
 const sourcesHtml=sources.length?'<ul>'+sources.map(source=>'<li><a href="'+esc(source.url)+'" target="_blank" rel="noopener">'+esc(source.title||source.label||source.id)+'</a>'+((source.contentDate||source.date)?' · '+esc(source.contentDate||source.date):'')+(source.note?'<p>'+esc(source.note)+'</p>':'')+'</li>').join('')+'</ul>':'';
 const note=(sources.length&&tree.metadata.note?'<p>'+esc(tree.metadata.note)+'</p>':'')+(node.organizationNote?'<p>'+esc(node.organizationNote)+'</p>':'');
 return '<details class="av-data av-organization-sources"><summary>Organization and evidence sources</summary><p>All programs and credentials in the selected group remain available, including records without captured course references. Concentrations stay within their parent offerings. Published joint affiliations retain their complete labels.</p>'+sourcesHtml+note+'<p>Division placement follows the cited organizational source, where available. Units without a supported placement remain under “Division not yet confirmed.” Course connections use the 2026–2027 catalog and retain the contributing programs.</p><p>Each shared course code counts once per comparison. Required means required by at least one contributing program on each relevant side, not every program in the group. Concentration-specific and unresolved references keep their qualifications. General Education is '+(state.connectionGenEd?'included':'excluded')+'; explicitly required supporting courses remain eligible.</p></details>';
}
function renderConnections(){
 stopMatrixWatch();stopMatrixWatch=()=>{};
 const host=$('av-connections-panel'),projection=root.AtlasVisualCourseReferences,analysis=root.AtlasProgramConnections?.analysis;
 if(!host)return;
 if(!analysis||!root.AtlasOrganization||!root.AtlasOrganizationData){host.textContent='Course connections are loading.';return;}
 const pairPickerOpen=$('av-pair-picker')?.open||false,sourceOpen=host.querySelector('.av-organization-sources')?.open||false;
 const tree=organizationTree(),node=connectionNode(tree);state.connectionNode=node.id;state.connectionCampus=node.campus||'';state.connectionCollege=node.college||'';
 const comparison=connectionComparison(tree,node),campusNode=tree.find({campus:state.connectionCampus});
 const colleges=state.connectionCampus?tree.children(campusNode.id).filter(item=>item.type==='college'):[];
 const labels={all:'All captured references',required:'Required in programs on both sides',requiredOptional:'Required on one side; choice or elective on the other',optional:'Choices or electives on both sides',concentration:'Concentration-dependent references',unresolved:'References with unresolved roles'};
 const option=(value,label,current)=>'<option value="'+esc(value)+'"'+(current===value?' selected':'')+'>'+esc(label)+'</option>';
 const controls='<div class="av-org-controls"><label class="av-field">Campus<select id="av-connection-campus" data-av-select="connection-campus">'+option('','All campuses',state.connectionCampus)+tree.children(tree.rootId).map(item=>option(item.campus,H.campusLabel(item.campus),state.connectionCampus)).join('')+'</select></label><label class="av-field">College or school<select id="av-connection-college" data-av-select="connection-college"'+(!state.connectionCampus?' disabled':'')+'>'+option('',state.connectionCampus?'All colleges and schools':'Choose a campus first',state.connectionCollege)+colleges.map(item=>option(item.college,item.label,state.connectionCollege)).join('')+'</select></label></div>';
 const organizationHtml=renderOrganization(tree,node,projection,analysis);
 const scopeButtons='<div class="av-modes av-connection-scopes" aria-label="Where to compare connections">'+comparison.modes.map(mode=>modeButton('connection-scope',mode.key,mode.label,state.connectionScope===mode.key)).join('')+'</div>';
 const evidenceControls='<div class="av-evidence-controls"><label class="av-field">Course relationship<select id="av-connection-measure" data-av-select="connection-measure">'+Object.entries(labels).map(([key,label])=>option(key,label,state.connectionMeasure)).join('')+'</select></label><label class="av-field av-checkbox"><input type="checkbox" id="av-connection-gened" data-av-select="connection-gened"'+(state.connectionGenEd?' checked':'')+'> Include General Education references</label></div>';
 groups=root.AtlasOrganization.evidenceGroups(tree,comparison.nodes,projection,analysis,{includeGeneralEducation:state.connectionGenEd});
 for(const group of groups)group.displayLabel=organizationLabel(tree.get(group.nodeId),comparison.includeCampus);
 const shown=groups,sharedCache=new Map(),sharedFor=(a,b,role=state.connectionMeasure)=>{const key=[a.key,b.key].sort().join('|')+'|'+role;if(!sharedCache.has(key))sharedCache.set(key,M.sharedRoleCodes(a,b,role));return sharedCache.get(key);};
 const context='<div class="av-comparison-heading"><h5 id="av-comparison-title" tabindex="-1">Compare '+esc(comparison.label.toLowerCase())+'</h5><p class="av-note">Each square counts distinct named course codes appearing in both groups in the chosen reference scope. A higher count does not establish a stronger partnership, enrollment, equivalent credit or an approved arrangement. Select a square to inspect the exact courses and programs.</p></div>'+scopeButtons+evidenceControls;
 let matrixHtml='';
 if(groups.length<2){
  state.pair=[];state.code=null;
  matrixHtml='<p class="av-comparison-empty">'+(groups.length?'This group has one recorded '+(groups[0].type==='program'?'program or credential':'unit')+'. Choose a broader comparison to explore connections.':'There are no confirmed child groups to compare here. Use the navigation above to explore the other groups.')+'</p>';
 }else{
  if(state.pair.length!==2||!state.pair.every(key=>groups.some(group=>group.key===key))||state.pair[0]===state.pair[1]){
   let best=-2;state.pair=[];
   const focus=groups.find(group=>group.key===comparison.focusId),first=focus?[focus]:groups;
   for(const a of first)for(const b of groups){if(a.key===b.key)continue;const score=a.withRefs&&b.withRefs?sharedFor(a,b).length:-1;if(score>best){best=score;state.pair=[a.key,b.key];}}
  }
  const a=groups.find(group=>group.key===state.pair[0]),b=groups.find(group=>group.key===state.pair[1]),shared=sharedFor(a,b),allShared=sharedFor(a,b,'all'),available=Boolean(a.withRefs&&b.withRefs);
  if(!shared.includes(state.code))state.code=shared[0]??null;
  let max=1;for(let i=0;i<shown.length;i++)for(let j=i+1;j<shown.length;j++)max=Math.max(max,sharedFor(shown[i],shown[j]).length);
  const header='<tr><th scope="col">'+esc(comparison.label)+'</th>'+shown.map((group,index)=>'<th scope="col" data-av-column="'+esc(group.key)+'" data-av-label="'+esc(group.displayLabel)+'" data-av-index="'+(index+1)+'" title="'+esc(group.displayLabel)+'" aria-label="'+esc((index+1)+'. '+group.displayLabel)+'">'+(index+1)+'</th>').join('')+'</tr>';
  const matrix=shown.map((group,index)=>'<tr><th scope="row" title="'+esc(group.displayLabel)+'" aria-label="'+esc((index+1)+'. '+group.displayLabel)+'"><span class="av-matrix-index">'+(index+1)+'</span><button type="button" class="av-matrix-node" data-av-action="'+(group.type==='program'?'connection-program':'connection-node')+'" data-av-value="'+esc(group.type==='program'?tree.get(group.nodeId).record.id:group.nodeId)+'">'+esc(group.displayLabel)+'</button></th>'+shown.map((other,j)=>{
   if(index===j)return '<td class="av-diagonal" aria-label="Same group; not a comparison">—</td>';
   const complete=Boolean(group.withRefs&&other.withRefs),count=complete?sharedFor(group,other).length:null,active=state.pair.includes(group.key)&&state.pair.includes(other.key),shade=count?Math.max(.12,count/max):0;
   return '<td><button type="button" class="av-heat-cell'+(active?' av-selected':'')+(!complete?' av-no-evidence':'')+'" data-av-action="pair" data-av-first="'+esc(group.key)+'" data-av-second="'+esc(other.key)+'"'+(complete?' data-av-count="'+count+'"':' disabled')+' aria-pressed="'+String(active)+'" aria-label="'+esc(group.displayLabel+' and '+other.displayLabel+': '+(complete?count+' shared course codes; '+labels[state.connectionMeasure]:'course references not captured for one or both groups'))+'" style="--heat:'+round(shade)+';color:'+(shade>.65?'#fff':'#173f3c')+'">'+(complete?count:'—')+'</button></td>';
  }).join('')+'</tr>').join('');
  const keyList='<ol class="av-matrix-key" aria-label="Numbered comparison columns">'+shown.map((group,index)=>'<li><span class="av-matrix-key-number" aria-hidden="true">'+(index+1)+'</span><span>'+esc(group.displayLabel)+'</span></li>').join('')+'</ol>';
  const columnKey=shown.length>6?'<details class="av-matrix-key-details"><summary>Column names ('+shown.length+')</summary>'+keyList+'</details>':'<p class="av-matrix-key-heading">Column names</p>'+keyList;
  const pairOptions=(selected,other)=>groups.map(group=>'<option value="'+esc(group.key)+'"'+(group.key===selected?' selected':'')+(group.key===other?' disabled':'')+'>'+esc(group.displayLabel)+'</option>').join('');
  const roleLabel=ref=>(ref.concentrationOnly?'Concentration-specific · ':'')+(ref.required?'Required':({required:'Required within this concentration',choice:'Specified choice',elective:'Elective',unresolved:'Role needs review'}[ref.course?.role]||'Role needs review'));
  function refList(group){const refs=group.codes.get(state.code)||[];return '<div><h5>'+esc(group.displayLabel)+' <span>('+refs.length+')</span></h5><ul>'+refs.slice().sort((x,y)=>x.r.name.localeCompare(y.r.name)).map(ref=>'<li>'+programLink(ref.r)+' <small>'+esc(roleLabel(ref)+' · '+ref.r.level)+'</small></li>').join('')+'</ul></div>';}
  const denominator=a.codes.size+b.codes.size-allShared.length,jaccard=available&&denominator?100*allShared.length/denominator:null;
  const ratios='<p class="av-note">Captured course references: '+a.codes.size+' in the first group · '+b.codes.size+' in the second. '+(available?'All-role overlap: '+allShared.length+' shared · '+(jaccard===null?'not available':jaccard.toFixed(1)+'%')+' Jaccard.':'A comparison is unavailable until both groups have course references.')+'</p>';
  const breakdown=available?'<div class="av-role-summary">'+Object.entries(labels).filter(([key])=>key!=='all').map(([key,label])=>'<span><strong>'+sharedFor(a,b,key).length+'</strong> '+esc(label)+'</span>').join('')+'</div>':'';
  const picker='<details id="av-pair-picker" class="av-pair-picker"'+(pairPickerOpen?' open':'')+'><summary>Choose a specific comparison</summary><div class="av-pair-select"><label class="av-field">First group<select id="av-first-area" data-av-select="first">'+pairOptions(a.key,b.key)+'</select></label><label class="av-field">Second group<select id="av-second-area" data-av-select="second">'+pairOptions(b.key,a.key)+'</select></label></div></details>';
  const courseOptions=shared.map(code=>'<option value="'+code+'"'+(state.code===code?' selected':'')+'>'+esc(projection.codes[code])+'</option>').join('');
  const evidence='<div class="av-connection-evidence"><h5 id="av-pair-title" tabindex="-1">'+esc(a.displayLabel)+' <span>with</span> '+esc(b.displayLabel)+'</h5><p class="av-note">Documented reference overlap suggests topics for a conversation. Confirm each program’s requirements before interpreting a dependency.</p>'+picker+'<div class="av-pair-metric"><strong>'+(available?shared.length:'—')+'</strong><span>'+esc(available?labels[state.connectionMeasure]:'Course evidence unavailable')+'</span></div>'+breakdown+ratios+(shared.length?'<label class="av-field">Explore a shared course code<select id="av-shared-code" data-av-select="code">'+courseOptions+'</select></label><div class="av-reference-lists">'+refList(a)+refList(b)+'</div>':'<p class="av-note">'+(available?'No shared code in this relationship category is captured for these groups.':'One or both groups have no captured course references. This does not establish an absence of curricular connections.')+'</p>')+'</div>';
  matrixHtml='<div class="av-connection-grid"><div><p id="av-matrix-scroll-hint" class="av-matrix-scroll-hint">Scroll horizontally to explore all '+shown.length+' columns. Row labels stay visible.</p><div id="av-matrix-scroll" class="av-table-wrap av-matrix-scroll" tabindex="0" role="region" aria-label="Scrollable course comparison for '+esc(comparison.label.toLowerCase())+'"><table class="av-matrix" aria-label="Shared course references by curricular role" style="--av-matrix-width:'+Math.max(360,210+shown.length*44)+'px;--av-matrix-columns:'+shown.length+'"><thead>'+header+'</thead><tbody>'+matrix+'</tbody></table></div>'+columnKey+'<div class="av-heat-legend"><span>Fewer shared codes</span><i></i><span>More</span></div><p class="av-note">'+shown.length+' groups shown. Color follows the displayed counts; a dash indicates missing evidence or the same group. Counts do not measure program quality.</p></div>'+evidence+'</div>';
 }
 host.innerHTML='<section class="av-panel av-organization-panel" data-av-node="'+esc(node.id)+'" data-av-scope="'+esc(state.connectionScope)+'"><div class="av-panel-heading"><div class="av-kicker">CURRICULAR CONNECTIONS</div><h4>Explore within your college and across the university</h4></div><p class="av-description">Choose a college, division, or unit. Then explore the courses its programs have in common.</p>'+controls+organizationHtml+'<div class="av-organization-comparison">'+context+matrixHtml+'</div>'+organizationSources(tree,node)+'<a class="av-link" href="unit-profiles.html#courseImpact">Explore course-change consultation tools →</a></section>';
 if(sourceOpen)host.querySelector('.av-organization-sources').open=true;
 const scroll=$('av-matrix-scroll'),hint=$('av-matrix-scroll-hint');if(scroll)stopMatrixWatch=watchSize(scroll,()=>{const overflow=scroll.scrollWidth>scroll.clientWidth+1;hint.hidden=!overflow;if(overflow)scroll.setAttribute('aria-describedby',hint.id);else scroll.removeAttribute('aria-describedby');});
}
function bind(){if(bound)return;bound=true;const host=document;host.addEventListener('click',ev=>{const b=ev.target.closest('button[data-av-action]');if(!b||!b.closest('#homeVisuals,#av-connections-panel,#av-path-panel'))return;const action=b.dataset.avAction,value=b.dataset.avValue||'';if(action==='tree'){state.tree=value;renderTree();$('av-treemap-panel').querySelector('[data-av-action="tree"][data-av-value="'+value+'"]')?.focus();}else if(action==='all-areas'){const d=$('av-tree-data');d.open=true;d.querySelector('summary').focus();}else if(action==='campus-mode'){state.campusMode=value;renderCampuses();$('av-campus-panel').querySelector('[data-av-action="campus-mode"][data-av-value="'+value+'"]')?.focus();}else if(action==='campus'||action==='campus-segment'){$('homeCampus').value=action==='campus'?value:b.dataset.avCampus;$('homeCampus').dispatchEvent(new Event('change'));if(action==='campus-segment')openDirectory('level',value);else $('homeCampus').focus();}else if(action==='path'){state.path=value;renderPathways();$('av-path-panel').querySelector('[data-av-action="path"][data-av-value="'+value+'"]')?.focus();}else if(action==='connection-node'){selectConnectionNode(value);}else if(action==='connection-program'){openProgramConnections(value);}else if(action==='connection-scope'){state.connectionScope=value;state.pair=[];state.code=null;renderConnections();$('av-connections-panel').querySelector('[data-av-action="connection-scope"][data-av-value="'+value+'"]')?.focus();}else if(action==='pair'){state.pair=[b.dataset.avFirst,b.dataset.avSecond];state.code=null;renderConnections();$('av-pair-title')?.focus();}});
 host.addEventListener('change',ev=>{const e=ev.target,action=e.dataset.avSelect;if(!action||!e.closest('#homeVisuals,#av-connections-panel,#av-path-panel'))return;if(action==='connection-campus'){state.connectionCampus=e.value;state.connectionCollege='';state.connectionNode='';state.connectionScope='within';state.pair=[];state.code=null;renderConnections();$('av-connection-campus').focus();}else if(action==='connection-measure'){state.connectionMeasure=e.value;state.code=null;renderConnections();$('av-connection-measure').focus();}else if(action==='connection-gened'){state.connectionGenEd=e.checked;state.code=null;renderConnections();$('av-connection-gened').focus();}else if(action==='history-scope'){state.historyScope=e.value;renderTrend();$('av-history-scope').focus();}else if(action==='connection-college'){state.connectionCollege=e.value;state.connectionNode='';state.connectionScope='within';state.pair=[];state.code=null;renderConnections();$('av-connection-college').focus();}else if(action==='trend'){state.trend=e.value;renderTrend();$('av-trend-select').focus();}else if(action==='first'||action==='second'){state.pair[action==='first'?0:1]=e.value;state.code=null;renderConnections();$(action==='first'?'av-first-area':'av-second-area')?.focus();}else if(action==='code'){state.code=Number(e.value);renderConnections();$('av-shared-code')?.focus();}});
 const cards=[...document.querySelectorAll('.atlas-home-pathway')];cards.forEach((c,i)=>{if(!c.querySelector('.atlas-work-icon'))c.insertAdjacentHTML('afterbegin',icon(['compass','layers','network','check'][i]));});
}
function render(opts){all=opts.all;rows=opts.rows;hierarchy=opts.hierarchy;campus=opts.campus;openDirectory=opts.openDirectory;bind();renderTree();renderCampuses();renderTrend();renderPathways();renderConnections();}
root.AtlasVisuals={render};
})(window);
