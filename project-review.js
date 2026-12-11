(function(){'use strict';
const M=window.AtlasProjectReview,$=id=>document.getElementById(id);let state=M.blank();
const controls=Object.create(null);
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
const label=(txt,id)=>{const n=el('label',txt,'design-stage-label');n.htmlFor=id;return n;};
function meta(){state.title=$('project-title').value;state.notes=$('project-notes').value;}
function invalidate(){ $('project-output').value='';}
function showMessage(s){$('project-message').textContent=s;}
function info(k){const a=state.artifacts[k];return a?'Attached; source supplied by user.':'Not attached.';}
function update(){
 meta();invalidate();const q=M.review(state),host=$('project-findings');host.replaceChildren();
 const stats=el('div',null,'project-stat');
 const card=(heading,body)=>{const c=el('div');c.append(el('strong',heading),el('span',body));stats.append(c);};
 card('Artifacts',M.fields.filter(([k])=>state.artifacts[k]).length+' of '+M.fields.length+' attached');
 card('Degree design',q.degree?q.degree.total.known+' known unique credits; '+q.degree.conflicts+' modeled conflicts; '+q.degree.reviews+' review items':'Not attached');
 card('Learning alignment',q.mapping?q.mapping.length+' outcomes; '+q.mapping.reduce((n,o)=>n+o.evidence.length,0)+' candidate course/outcome artifacts':'Not attached');
 card('Rotation',q.rotation?q.rotation.conflicts+' modeled conflicts; '+q.rotation.reviews+' review items':'Not attached');
 host.append(stats,el('h3','Reconciliation and open questions'));
 if(q.issues.length){const list=el('ul',null,'project-findings');for(const i of q.issues)list.append(el('li',i.area+': '+i.message));host.append(list);}
 else host.append(el('p','No differences flagged by these limited checks. Verify all source assumptions and requirements independently.'));
 if(q.mapping?.length){const details=el('details',null,'project-summary');details.append(el('summary','Review candidate assessment evidence'));const ul=el('ul',null,'project-findings');for(const o of q.mapping){const li=el('li',(o.label||'Unnamed outcome')+' — '+(o.statement||'No statement')+'; required I/R/D '+[o.required.I,o.required.R,o.required.D].join('/')+'.');const nested=el('ul');for(const e of o.evidence)nested.append(el('li',e.course+' · '+e.role+' · '+e.artifact));if(!o.evidence.length)nested.append(el('li','No demonstration artifact entered.'));li.append(nested);ul.append(li);}details.append(ul);host.append(details);}
 if(q.degree?.issues.length||q.rotation?.issues.length){const details=el('details',null,'project-summary');details.append(el('summary','Review modeled degree and rotation findings'));const list=el('ul',null,'project-findings');for(const i of q.degree?.issues||[])list.append(el('li','Degree | '+i.level+' | '+i.category+': '+i.message));for(const i of q.rotation?.issues||[])list.append(el('li','Rotation | '+i.level+' | '+i.category+' | '+i.course+' | '+i.term+': '+i.message));details.append(list);host.append(details);}
 for(const [k] of M.fields){controls[k].status.textContent=info(k);controls[k].save.disabled=!state.artifacts[k];controls[k].remove.disabled=!state.artifacts[k];}
}
async function readFile(file,limit){if(file.size>limit*4)throw Error('File exceeds the local size limit.');const value=await file.text();if(value.length>limit)throw Error('File exceeds the local size limit.');return value;}
for(const [k,title,type,href] of M.fields){
 const panel=el('div',null,'project-attachment'),heading=el('h3',title),link=el('a','Open source tool in a new tab');link.href=href;link.target='_blank';link.rel='noopener noreferrer';const status=el('p','Not attached.','muted');status.id='project-'+k+'-status';
 const file=el('input');file.id='project-'+k+'-file';file.type='file';file.accept=type==='json'?'.json,application/json':'.md,.txt,text/plain,text/markdown';
 const details=el('details'),summary=el('summary','Or paste saved contents'),paste=el('textarea',null,'project-input');paste.id='project-'+k+'-paste';paste.rows=4;paste.maxLength=type==='json'?M.maxJson:M.maxText;details.append(summary,label('Saved '+(type==='json'?'JSON':'text')+' contents',paste.id),paste);
 const buttons=el('div',null,'design-actions'),load=el('button','Attach / replace'),remove=el('button','Remove attachment');load.id='project-'+k+'-load';remove.id='project-'+k+'-remove';load.type=remove.type='button';const msg=el('p');msg.id='project-'+k+'-message';msg.setAttribute('role','status');const save=el('button','Save attached record');save.type='button';save.id='project-'+k+'-save';buttons.append(load,remove,save);
 panel.append(heading,link,status,label('Choose local '+(type==='json'?'JSON':'text or Markdown')+' file',file.id),file,details,buttons,msg);$('project-artifacts').append(panel);controls[k]={status,file,paste,msg,save,remove};
 load.addEventListener('click',async()=>{load.disabled=remove.disabled=save.disabled=true;try{if(file.files.length&&paste.value.trim())throw Error('Choose either a local file or pasted contents, not both.');const raw=file.files[0]?await readFile(file.files[0],type==='json'?M.maxJson:M.maxText):paste.value;if(!raw.trim())throw Error('Select a file or paste its contents first.');const next=M.parse(k,raw);if(next===null)throw Error('The record is empty.');state.artifacts[k]=next;file.value='';paste.value='';update();msg.textContent='Attached. Review the combined findings below.';}catch(e){msg.textContent='Not attached: '+e.message+' Existing attachment unchanged.';}finally{load.disabled=false;remove.disabled=save.disabled=!state.artifacts[k];}});
 remove.addEventListener('click',()=>{state.artifacts[k]=null;file.value=paste.value='';update();msg.textContent='Attachment removed.';});
 save.addEventListener('click',()=>{const a=state.artifacts[k];if(!a)return;try{const isJSON=type==='json';download(isJSON?JSON.stringify(a,null,2)+'\n':a,'atlas-project-'+k+(isJSON?'.json':k==='workbench'?'.md':'.txt'),isJSON?'application/json;charset=utf-8':'text/plain;charset=utf-8');msg.textContent='Download requested. Use the source tool to continue editing its JSON record, where supported.';}catch(e){msg.textContent='Download unavailable: '+e.message;}});
}
$('project-title').addEventListener('input',()=>{meta();invalidate();});$('project-notes').addEventListener('input',()=>{meta();invalidate();});
function download(content,filename,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showMessage('Download requested. Check your downloads before leaving.');}
function preview(){meta();const v=M.brief(state);$('project-output').value=v;return v;}
$('project-preview').addEventListener('click',()=>{preview();$('project-output').focus();$('project-output').select();showMessage('Preview updated and selected for copying.');});
$('project-download').addEventListener('click',()=>{try{download(preview(),'atlas-curricular-review-brief.txt','text/plain;charset=utf-8');}catch(e){showMessage('Download unavailable: '+e.message);}});
$('project-save').addEventListener('click',()=>{try{meta();const v=JSON.stringify(M.validate(state),null,2)+'\n';if(v.length>M.maxBundle)throw Error('Project exceeds the supported bundle size. Save source records separately.');download(v,'atlas-project-review.json','application/json;charset=utf-8');}catch(e){showMessage('Bundle not saved: '+e.message);}});
$('project-restore').addEventListener('click',async()=>{const b=$('project-restore'),f=$('project-restore-file'),p=$('project-restore-text');b.disabled=true;try{if(f.files.length&&p.value.trim())throw Error('Choose either a local file or pasted JSON, not both.');const next=M.parseBundle(f.files[0]?await readFile(f.files[0],M.maxBundle):p.value);if(!window.confirm('Replace all current project entries and attachments with this bundle?')){showMessage('Restore cancelled.');return;}state=next;$('project-title').value=state.title;$('project-notes').value=state.notes;for(const [k] of M.fields){controls[k].file.value='';controls[k].paste.value='';controls[k].msg.textContent='';}f.value=p.value='';update();showMessage('Project bundle restored. Review the findings and source context.');}catch(e){showMessage('Not restored: '+e.message+' Current project unchanged.');}finally{b.disabled=false;}});
update();
})();