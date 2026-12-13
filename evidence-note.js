(function(){'use strict';
const embedded=document.documentElement.dataset.atlasHub==='true',root=embedded?document.getElementById('hub-evidence'):document;
if(!root||root.dataset?.atlasEvidenceBound)return;if(embedded)root.dataset.atlasEvidenceBound='true';
const M=window.AtlasEvidence,$=id=>embedded?root.querySelector('[id="'+id+'"]'):document.getElementById(id),controls=Object.create(null);
let projectBinding=null,legacyNote=null,legacyPanel=null,legacyInput=null;
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
for(const [i,group] of M.groups.entries()){
 const panel=el('fieldset',null,'evidence-group'),legend=el('legend',group.title);panel.append(legend);
 for(const [key,title,help,type] of group.fields){const id='evidence-'+key,wrap=el('div',null,'evidence-field'),label=el('label',title,'design-stage-label');label.htmlFor=id;const input=el(type==='textarea'?'textarea':'input');input.id=id;input.maxLength=M.FIELD_LIMIT;if(type==='textarea')input.rows=3;else input.type='text';input.autocomplete='off';input.setAttribute('aria-describedby',id+'-help');const guidance=el('p',help,'muted');guidance.id=id+'-help';wrap.append(label,guidance,input);panel.append(wrap);controls[key]=input;input.addEventListener('input',()=>{update();$('evidence-output').value='';$('evidence-message').textContent='Entries changed. Update the preview or download a fresh note.';});}
 $('evidence-fields').append(panel);
}
function values(){return Object.fromEntries(Object.entries(controls).map(([k,n])=>[k,n.value]));}
function update(){if(legacyNote!==null){$('evidence-progress').textContent='Freeform evidence note retained in this project.';return;}const c=M.completeness(values());$('evidence-progress').textContent=c.documented+' of '+c.total+' core evidence fields documented.'+(c.missing.length?' Unresolved: '+c.missing.join('; ')+'.':' Source accuracy still needs review.');}
function refresh(){const note=legacyNote!==null?legacyInput.value:M.note(values());$('evidence-output').value=note;return note;}
$('evidence-preview').addEventListener('click',()=>{refresh();$('evidence-output').focus();$('evidence-output').select();$('evidence-message').textContent='Preview updated and selected for copying.';});
$('evidence-download').addEventListener('click',()=>{try{const note=refresh(),url=URL.createObjectURL(new Blob([note],{type:'text/plain;charset=utf-8'})),a=el('a');a.href=url;a.download='curriculum-atlas-evidence-note.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('evidence-message').textContent='Download requested. Check your downloads before leaving.';}catch(e){$('evidence-message').textContent='Download unavailable. Update the preview and copy the note.';}});
function showLegacy(active){
 if(!embedded)return;
 if(!legacyPanel){legacyPanel=el('div',null,'evidence-field');legacyPanel.hidden=true;legacyInput=el('textarea');legacyInput.id='evidence-legacy-note';legacyInput.rows=16;legacyInput.maxLength=1000000;const label=el('label','Evidence note','design-stage-label');label.htmlFor=legacyInput.id;legacyInput.addEventListener('input',()=>{legacyNote=legacyInput.value;$('evidence-output').value='';$('evidence-message').textContent='Entries changed. Update the preview or download a fresh note.';});legacyPanel.append(label,el('p','Your saved freeform note is retained here. You can continue editing it as part of this project.','muted'),legacyInput);$('evidence-fields').before(legacyPanel);}
 legacyPanel.hidden=!active;legacyPanel.style.display=active?'':'none';$('evidence-fields').hidden=active;$('evidence-fields').style.display=active?'none':'';legacyInput.value=active?legacyNote:'';
}
function readRecord(){return legacyNote!==null?legacyInput.value:M.record(values());}
function applyRecord(value){if(embedded&&typeof value==='string'){legacyNote=value;showLegacy(true);}else{const next=value?M.validateRecord(value):M.record({});legacyNote=null;showLegacy(false);for(const [key] of M.fields)controls[key].value=next.values[key];}update();refresh();$('evidence-message').textContent='';}
function parseRecord(text){if(embedded){if(typeof text!=='string'||text.length>M.RECORD_LIMIT)throw Error('Evidence file exceeds local size limit.');const value=JSON.parse(text);if(typeof value==='string')return value;}return M.parseRecord(text);}
window.AtlasLocalRecord.bind({prefix:'evidence-record',filename:'atlas-evidence-note.json',limit:M.RECORD_LIMIT,read:readRecord,parse:parseRecord,apply:next=>{applyRecord(next);projectBinding?.flush();}});update();refresh();
if(embedded&&window.AtlasProject&&window.AtlasToolProject)projectBinding=window.AtlasToolProject.bind({root,keys:['evidence'],read:()=>({evidence:readRecord()}),apply:project=>{applyRecord(project.evidence);$('evidence-record-text').value='';$('evidence-record-file').value='';$('evidence-record-message').textContent='';},onError:error=>{$('evidence-message').textContent='This evidence note could not be saved to the project: '+error.message;}});
})();
