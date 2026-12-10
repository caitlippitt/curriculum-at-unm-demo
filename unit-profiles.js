'use strict';
(function(){
const C=window.CurriculumCatalog,R=window.CurriculumRequirements,$=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=r=>r.title+' · '+r.award;
const eq=(a,b)=>a===b;
const ordered=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y));
const codes=r=>Array.isArray(r.required)?r.required:[];
function options(id,values,chosen){const e=$(id);e.replaceChildren();values.forEach(v=>{const o=document.createElement('option');o.value=v[0];o.textContent=v[1];e.append(o)});if(values.some(v=>String(v[0])===String(chosen)))e.value=chosen;}
function table(head,rows,empty){if(!rows.length)return '<p>'+esc(empty)+'</p>';return '<div class="profile-table" role="region" aria-label="Evidence table" tabindex="0"><table><thead><tr>'+head.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function safeLink(u,t){return typeof u==='string'&&u.startsWith('https://')?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':esc(t||'Source not recorded');}
function catSource(r,k){const s=C.sources[k||r.source];return s?safeLink(s[1],s[0]):'Source not recorded';}
function reqSource(r){const s=R.sources[r.source];return s?safeLink(s.url,s.label):'Source not recorded';}
function byEdition(){return R.records.filter(r=>r.year===Number($('edition').value));}
function impact(){const q=$('course').value.trim().toUpperCase().replace(/\s+/g,' ');if(!q){$('impact').innerHTML='<p>Enter a course code to inspect captured references.</p>';return;}const hits=byEdition().filter(r=>codes(r).includes(q));$('impact').innerHTML='<p>'+hits.length+' captured program versions explicitly require '+esc(q)+'.</p>'+table(['Program version','Unit','Scope','Source'],hits.map(r=>[esc(label(r)),esc(r.department),esc(r.scope),reqSource(r)]),'No exact compulsory references in this pilot; this does not establish no impact.');}
function render(){const unit=$('unit').value,year=Number($('edition').value),inv=C.records.filter(r=>eq(r.department,unit)),all=byEdition(),own=all.filter(r=>eq(r.department,unit)),other=all.filter(r=>r.department&&!eq(r.department,unit));$('status').textContent=unit+' · '+inv.length+' mapped public listings · '+own.length+' captured historical program versions in '+year+'–'+(year+1)+'.';$('offerings').innerHTML=table(['Offering','Award','Category','Academic group / campus','Source'],inv.map(r=>[esc(r.name),esc(r.award),esc(r.level),esc(r.unit+' / '+r.campus),catSource(r)+(r.departmentSource?' · '+catSource(r,r.departmentSource):'')]),'No mapped public listings for this unit.');$('reqs').innerHTML=table(['Program version','Captured compulsory codes','Scope and other rules','Source'],own.map(r=>[esc(label(r)),esc(codes(r).join(', ')||'No captured codes'),esc(r.scope)+'<br>'+esc((r.other||[]).join(' ')),reqSource(r)]),'No historical requirements captured for this unit and edition.');const union=ordered(own.flatMap(codes));const shared=[];for(const code of union){const peers=other.filter(r=>codes(r).includes(code));if(peers.length)shared.push([esc(code),esc(ordered(peers.map(r=>r.department)).join('; ')),esc(peers.map(label).join('; ')),peers.map(reqSource).join('<br>')]);}$('shared').innerHTML=table(['Course code','Other academic units','Other captured program versions','Evidence'],shared,own.length?'No exact shared compulsory codes in this captured scope.':'Insufficient captured requirements to evaluate shared codes.');impact();}
const units=ordered([...C.records.map(r=>r.department),...R.records.map(r=>r.department)].filter(Boolean));
const years=[...new Set(R.records.map(r=>r.year))].sort((a,b)=>b-a);
options('unit',units.map(u=>[u,u]),'Geography & Environmental Studies');
options('edition',years.map(y=>[y,y+'–'+(y+1)]),years[0]);
$('unit').addEventListener('change',render);$('edition').addEventListener('change',render);$('course').addEventListener('input',impact);render();
})();