'use strict';
(function(){
const C=window.CurriculumCatalog,H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),R=window.CurriculumRequirements,D=window.CurriculumDependencyEvidence,M=window.AtlasImpactModel,$=id=>document.getElementById(id);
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
function impact(){
 const raw=$('course').value, q=M.normalize(raw);
 if(!q){$('impact').innerHTML='<p>Enter a course code to inspect captured references.</p>';return;}
 const x=M.lookup(R,D,q,$('edition').value);
 if(!x.valid){$('impact').innerHTML='<p>Enter a subject and course number, e.g., GEOG 381L.</p>';return;}
 const year=M.editionLabel(x.edition), rulesYear=M.editionLabel(D.ruleYear), genYear=M.editionLabel(D.genEdYear);
 const source=safeLink(D.ruleSource,rulesYear+' UNM Geography course catalog');
 const ruleCell=r=>esc(M.ruleText(r));
 const units=ordered(x.programs.map(r=>r.department).filter(Boolean));
 let out='<h3>Evidence for '+esc(x.code)+'</h3><p><strong>'+x.programs.length+'</strong> captured program versions explicitly require this code in '+esc(year)+'.</p>';
 out+=table(['Program version','Academic unit','Captured scope','Source'],x.programs.map(r=>[esc(label(r)),esc(r.department),esc(r.scope),reqSource(r)]),'No exact compulsory references in this captured edition; this does not establish no impact.');
 if(units.length)out+='<p><strong>Academic units to investigate:</strong> '+esc(units.join('; '))+'. These are reported affiliations, not verified current ownership or a complete consultation list.</p>';
 out+='<h4>Upstream course rules ('+esc(year)+')</h4>';
 if(!x.ruleCoverageAvailable){
   out+='<p>No prerequisite rule dataset captured for this edition. The pilot rule dataset is '+esc(rulesYear)+' only.</p><h4>Downstream references</h4><p>Not evaluated for this edition.</p>';
 }else{
   out+=table(['Course','Rule type','Captured rule','Evidence'],x.upstream.map(r=>[esc(r.course),esc(r.type),ruleCell(r),source]),'No upstream rule captured for this code. Other conditions may apply.');
   out+='<h4>Downstream course references ('+esc(year)+')</h4><p>Named course references within captured rules only. OR alternatives do not establish a universal dependency.</p>';
   out+=table(['Course referencing this code','Rule type','Reference status','Full captured rule','Evidence'],x.downstream.map(({rule,relation})=>[esc(rule.course),esc(rule.type),esc(relation),ruleCell(rule),source]),'No downstream reference captured; coverage is limited to selected GEOG rules.');
 }
 out+='<h4>General Education observations ('+esc(genYear)+')</h4><p>Separate evidence layer; confirm paired lecture/lab conditions and current designation in the official list.</p>';
 out+=table(['Course','Reported area','Evidence'],x.genEd.map(r=>[esc(r.course),esc(r.area),safeLink(r.source,'Official General Education area')]),'No designation captured for this code; not evidence that the course lacks a designation.');
 out+='<p class="profile-note">Confirm current requirements and additional dependencies with the <a href="https://catalog.unm.edu/">UNM Catalog</a>, <a href="https://degrees.unm.edu/name_search">Degree Roadmaps</a>, <a href="https://unm.cedarplatform.org/">CEDAR</a> and affected academic units. These findings support consultation; they do not determine approval, curricular redundancy or student impact.</p>';
 $('impact').innerHTML=out;
}
function programCell(r){const kids=H.childrenOf(r);return '<a href="workspace/?v=20261212-4#program='+esc(r.id)+'">'+esc(r.name)+'</a>'+(kids.length?'<details class="atlas-nested-concentrations"><summary>Concentrations &amp; specializations ('+kids.length+')</summary><ul>'+kids.map(c=>'<li><a href="workspace/?v=20261212-4#program='+esc(c.id)+'">'+esc(c.name)+'</a></li>').join('')+'</ul></details>':'');}
function render(){const unit=$('unit').value,year=Number($('edition').value),inv=H.parents.filter(r=>eq(r.department,unit)),all=byEdition(),own=all.filter(r=>eq(r.department,unit)),other=all.filter(r=>r.department&&!eq(r.department,unit));$('status').textContent=unit+' · '+inv.length+' parent program, credential and pathway records · '+own.length+' captured historical program versions in '+year+'–'+(year+1)+'.';$('offerings').innerHTML=table(['Offering','Award','Category','Academic group / campus','Source'],inv.map(r=>[programCell(r),esc(r.award),esc(r.level),esc(r.unit+' / '+r.campus),safeLink(r.catalog,r.direct?'Official catalog entry':'Official campus catalog')]),'No mapped public listings for this unit.');$('reqs').innerHTML=table(['Program version','Captured compulsory codes','Scope and other rules','Source'],own.map(r=>[esc(label(r)),esc(codes(r).join(', ')||'No captured codes'),esc(r.scope)+'<br>'+esc((r.other||[]).join(' ')),reqSource(r)]),'No historical requirements captured for this unit and edition.');const union=ordered(own.flatMap(codes));const shared=[];for(const code of union){const peers=other.filter(r=>codes(r).includes(code));if(peers.length)shared.push([esc(code),esc(ordered(peers.map(r=>r.department)).join('; ')),esc(peers.map(label).join('; ')),peers.map(reqSource).join('<br>')]);}$('shared').innerHTML=table(['Course code','Other academic units','Other captured program versions','Evidence'],shared,own.length?'No exact shared compulsory codes in this captured scope.':'Insufficient captured requirements to evaluate shared codes.');impact();}
const units=ordered([...H.parents.map(r=>r.department),...R.records.map(r=>r.department)].filter(Boolean));
const years=[...new Set(R.records.map(r=>r.year))].sort((a,b)=>b-a);
options('unit',units.map(u=>[u,u]),'Geography & Environmental Studies');
options('edition',years.map(y=>[y,y+'–'+(y+1)]),years[0]);
$('unit').addEventListener('change',render);$('edition').addEventListener('change',render);$('course').addEventListener('input',impact);render();
})();