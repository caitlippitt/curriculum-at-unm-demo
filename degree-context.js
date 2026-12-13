/* Render the source degree as evidence, never as automatically approved requirements. */
(function(root){'use strict';
const D=root.AtlasDegreeDesign;
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=String(txt);return n;};
const val=v=>v===null?'Unknown':v;
const table=(caption,headers,rows)=>{const wrap=el('div');wrap.className='rotation-scroll';const t=el('table');t.className='rotation-table';t.append(el('caption',caption));const h=el('thead'),hr=el('tr');for(const x of headers){const th=el('th',x);th.scope='col';hr.append(th);}h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');row.forEach((x,i)=>{const n=el(i?'td':'th',x??'');if(!i)n.scope='row';tr.append(n);});b.append(tr);}t.append(b);wrap.append(t);return wrap;};
function render(host,raw,local,kind){
 const embedded=document.documentElement.dataset.atlasHub==='true';
 host.replaceChildren();
 if(!raw){host.append(el('p',embedded?'This project has no degree context for this view yet. Begin a draft in Design to connect its selected courses.':'No source degree snapshot attached. This is a standalone working scenario.'));return;}
 try{
  const s=D.validate(raw),a=D.analyze(s),ts=D.terms(s),placement=c=>c.placement==='Term'?ts[c.term].label:c.placement;
  const context=[s.unit,s.program,s.edition,s.route].filter(Boolean).join(' · ')||'Untitled source degree';
  host.append(el('p',context),el('p',embedded?'Degree context from this project. Selected courses refresh from Design when this view opens. Review mapping judgments and rotation assumptions as the degree draft changes.':'Read-only source snapshot. Edits in this tool do not change the degree design. Review and reconcile the source before using these findings for a proposal.'));
  const selected=s.courses.filter(c=>c.placement!=='Not selected'),blocks=selected.filter(c=>c.kind==='Credit block'),named=selected.filter(c=>c.kind==='Course');
  host.append(el('p','Source known planned/selected credits: '+a.total.known+'; provisional selected blocks: '+blocks.length+' ('+blocks.reduce((n,c)=>n+(c.credits??0),0)+' known credits, '+blocks.filter(c=>c.credits===null).length+' unknown values). Source conflicts: '+a.conflicts+'; review items: '+a.reviews+'. These figures do not certify a degree.'));
  const normalize=c=>String(c??'').trim().toUpperCase().replace(/\s+/g,' ');
  const source=new Set(named.map(c=>normalize(c.code))),active=new Set(local.courses.filter(c=>kind!=='rotation'||c.role!=='Other offering').map(c=>normalize(c.code))),missing=[...source].filter(c=>!active.has(c)),added=[...active].filter(c=>!source.has(c));
  if(missing.length||added.length)host.append(el('p','Course-list differences from '+(embedded?'the attached degree draft':'source snapshot')+': '+(missing.length?'missing: '+missing.join(', ')+'. ':'')+(added.length?'additional: '+added.map(c=>c||'(unnamed)').join(', ')+'.':'')+(embedded?' Review these differences in Design before using the findings.':' Reconcile deliberately; changes are not synchronized automatically.')));
  else host.append(el('p','Current named-course identities match the selected source list. Requirement coverage, course roles, credits and timing still require review.'));
  if(kind==='rotation'&&JSON.stringify(D.terms(s).map(t=>t.label))!==JSON.stringify(root.AtlasRotation.terms(local).map(t=>t.label)))host.append(el('p','Planning slot labels differ from the source; check placements and resource assumptions.'));
  if(blocks.length)host.append(table('Unresolved selected requirement categories (not treated as named courses)',['Requirement','Source placement','Planned credits','Notes'],blocks.map(c=>[c.title||c.id,placement(c),val(c.credits),c.notes])));
  const details=el('details');details.append(el('summary','View all source requirement groups and alternatives'));details.append(table('Source groups; status is from the source degree model',['Group','Rule','Minimum selections / credits','Entries (including unselected options)','Prohibited overlap with','Source finding'],s.groups.map(g=>[g.name,g.mode+' / '+g.countUnit,val(g.minCount)+' / '+val(g.minCredits),g.members.map(id=>{const c=s.courses.find(x=>x.id===id);return (c.code||c.title||c.id)+' ('+placement(c)+')';}).join('; '),g.exclusiveWith.map(id=>s.groups.find(x=>x.id===id).name).join('; '),a.groupRows.find(x=>x.id===g.id)?.status||'Review'])));host.append(details);
  const b=el('button','Save source degree snapshot (.json)');b.type='button';b.addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)+'\n'],{type:'application/json;charset=utf-8'})),link=el('a');link.href=url;link.download='atlas-source-degree-snapshot.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});host.append(b);
 }catch(e){host.append(el('p','Source context could not be rendered: '+e.message));}
}
root.AtlasDegreeContext={render};
})(window);
