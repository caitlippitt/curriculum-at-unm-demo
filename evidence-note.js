(function(){'use strict';
const M=window.AtlasEvidence,$=id=>document.getElementById(id),controls=Object.create(null);
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
for(const [i,group] of M.groups.entries()){
 const panel=el('fieldset',null,'evidence-group'),legend=el('legend',group.title);panel.append(legend);
 for(const [key,title,help,type] of group.fields){const id='evidence-'+key,wrap=el('div',null,'evidence-field'),label=el('label',title,'design-stage-label');label.htmlFor=id;const input=el(type==='textarea'?'textarea':'input');input.id=id;if(type==='textarea')input.rows=3;else input.type='text';input.autocomplete='off';input.setAttribute('aria-describedby',id+'-help');const guidance=el('p',help,'muted');guidance.id=id+'-help';wrap.append(label,guidance,input);panel.append(wrap);controls[key]=input;input.addEventListener('input',()=>{update();$('evidence-output').value='';$('evidence-message').textContent='Entries changed. Update the preview or download a fresh note.';});}
 $('evidence-fields').append(panel);
}
function values(){return Object.fromEntries(Object.entries(controls).map(([k,n])=>[k,n.value]));}
function update(){const c=M.completeness(values());$('evidence-progress').textContent=c.documented+' of '+c.total+' core evidence fields documented.'+(c.missing.length?' Unresolved: '+c.missing.join('; ')+'.':' Source accuracy still needs review.');}
function refresh(){const note=M.note(values());$('evidence-output').value=note;return note;}
$('evidence-preview').addEventListener('click',()=>{refresh();$('evidence-output').focus();$('evidence-output').select();$('evidence-message').textContent='Preview updated and selected for copying.';});
$('evidence-download').addEventListener('click',()=>{try{const note=refresh(),url=URL.createObjectURL(new Blob([note],{type:'text/plain;charset=utf-8'})),a=el('a');a.href=url;a.download='curriculum-atlas-evidence-note.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('evidence-message').textContent='Download requested. Check your downloads before leaving.';}catch(e){$('evidence-message').textContent='Download unavailable. Update the preview and copy the note.';}});update();refresh();
})();