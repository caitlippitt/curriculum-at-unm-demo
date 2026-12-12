'use strict';
(function(){
const M=window.AtlasConnections,C=window.CurriculumCatalog,R=window.CurriculumRequirements,E=window.AtlasCurrentConnections,D=window.AtlasDraftConnections,$=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function link(u,t){return /^https:\/\//.test(u||'')?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':esc(t);}
const allUnits=[...new Set([...C.records.map(p=>p.department),...R.records.map(p=>p.department),...M.current(E,D).map(p=>p.department)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
function opt(id,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;$(id).append(o);}
for(const u of allUnits)opt('connection-unit',u,u);
for(const y of M.editions){const rows=M.records(y,R,E,D);opt('connection-edition',y,M.yearLabel(y)+(rows.length?' · partial':' · not captured'));}
$('connection-edition').value='2026';$('connection-unit').value=allUnits.includes('Computer Science')?'Computer Science':allUnits[0];
function evidence(p,shared){const codes=p.codes.filter(c=>shared.includes(c));let url=typeof p.source==='string'&&R.sources[p.source]?R.sources[p.source].url:p.source;
return '<li><strong>'+esc(p.label)+'</strong> · '+esc(p.kind)+'<br>'+esc(codes.join(', '))+' · '+link(url,'Catalog source')+(p.reading?' · '+link(p.reading,'Draft reading'):'')+(p.refs?'<ul>'+codes.map(c=>'<li>'+esc(c)+': '+[...new Set(p.refs.filter(r=>r.code===c).map(r=>({example:'Pathway example (may be a selected option)',option:'Explicit option','draft-choice':'Draft choice reference','draft-rule':'Draft named course rule'}[r.kind]||r.kind)))].map(esc).join('; ')+'</li>').join('')+'</ul>':'')+'</li>';}
function render(){const year=Number($('connection-edition').value),unit=$('connection-unit').value,rows=M.records(year,R,E,D),x=M.connections(rows,unit),out=$('connection-bars');
$('connection-coverage').textContent=M.yearLabel(year)+' · '+M.coverage(year,rows)+(rows.length?' · '+x.programs+' distinct program records · '+x.mappedUnits+' mapped departments · '+x.unmapped+' distinct unmapped program records':'');
$('connection-source').innerHTML=link(M.sources[year],'Official catalog for '+M.yearLabel(year))+(year===2026?' · '+link(E.source,'CEDAR pathway evidence')+' · '+link(D.source,'CEDAR draft rule evidence'):'')+' · <a href="CONNECTIONS.md">Methods and coverage</a>';
$('connection-measure').textContent=year===2026?'Shared named course codes in captured degree pathways and draft course choices; some are options, not requirements.':'Shared exact compulsory course codes in captured historical requirements.';
if(!rows.length){out.innerHTML='<p class="profile-note">This edition is not captured. No comparison can be calculated; missing data are not zero.</p>';return;}
if(!x.own.length){out.innerHTML='<p class="profile-note">No mapped program records for '+esc(unit)+' in this edition. Connections are unknown, not absent.</p>';return;}
if(!x.ownCodes.length){out.innerHTML='<p class="profile-note">No named course codes were captured for this unit. Connections are unknown.</p>';return;}
if(!x.links.length){out.innerHTML='<p>No shared codes identified in the captured records. Other connections may exist outside this partial dataset.</p>';return;}
const max=Math.max(...x.links.map(l=>l.shared.length));
out.innerHTML=x.links.map(l=>'<details class="connection-row"><summary><span class="connection-name">'+esc(l.department)+'</span><span class="land-track" aria-hidden="true"><i style="width:'+100*l.shared.length/max+'%"></i></span><strong>'+l.shared.length+'</strong></summary><div class="connection-detail"><p><strong>Shared course codes:</strong> '+esc(l.shared.join(', '))+'</p><p><strong>'+esc(unit)+'</strong></p><ul>'+l.own.map(p=>evidence(p,l.shared)).join('')+'</ul><p><strong>'+esc(l.department)+'</strong></p><ul>'+l.programs.map(p=>evidence(p,l.shared)).join('')+'</ul></div></details>').join('');
}
$('connection-edition').addEventListener('change',render);$('connection-unit').addEventListener('change',render);render();
})();
