(function(){
'use strict';
const M=window.AtlasProjectReview,$=id=>document.getElementById(id);
let state=M.blank(),busy=false;
const controls=Object.create(null),summaryKeys=['change','rationale','decisions'];
const presentation={
 workbench:['Faculty discussions','Decisions and notes from the Faculty design workbench.'],
 evidence:['Evidence and rationale','A source, its interpretation, and the reasoning for a proposed action.'],
 degree:['Degree plan','A proposed set of requirements, or a comparison with the current design.'],
 mapping:['Curriculum map','Courses, program learning outcomes and possible assessment evidence.'],
 rotation:['Course rotation','A proposed schedule and its instructional resource assumptions.']
};
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
const label=(txt,id)=>{const n=el('label',txt,'design-stage-label');n.htmlFor=id;return n;};
function meta(){state.title=$('project-title').value;state.notes=$('project-notes').value;for(const k of summaryKeys)state.summary[k]=$('project-'+k).value;}
function showMessage(s){$('project-message').textContent=s;}
function showRestoreMessage(s){$('project-restore-message').textContent=s;showMessage(s);}
function preview(){
 meta();const value=M.summary(state);$('project-output').value=value;
 const host=$('project-summary-preview');host.replaceChildren();
 const hasContent=state.title.trim()||state.notes.trim()||summaryKeys.some(k=>state.summary[k].trim())||M.fields.some(([k])=>state.artifacts[k]);
 if(hasContent)host.append(el('div',value,'project-preview-text'));
 else host.append(el('p','Your summary will appear here as you write. No saved files are needed.','project-empty'));
 return value;
}
function refreshButtons(){
 for(const [k] of M.fields){const c=controls[k];if(!c)continue;c.load.disabled=busy;c.remove.disabled=c.save.disabled=busy||!state.artifacts[k];}
 for(const id of ['project-restore','project-save','project-download','project-preview','project-detail-download'])$(id).disabled=busy;
}
function beginMutation(button){if(busy)return null;const hadFocus=document.activeElement===button;busy=true;refreshButtons();return ()=>{busy=false;refreshButtons();if(hadFocus&&(document.activeElement===document.body||document.activeElement===button))button.focus();};}
function info(k){const a=state.artifacts[k];return a?(typeof a==='string'?'Included as a readable note.':'Included as an editable working copy.'):'Optional. No saved work included.';}
function update(){
 meta();preview();const q=M.review(state),host=$('project-findings'),included=M.fields.filter(([k])=>state.artifacts[k]).length;host.replaceChildren();
 if(!included){host.append(el('p','Your summary can stand on its own. Add saved work only when it helps the discussion.','project-hint'));}
 else{
  host.append(el('h3',included+' saved '+(included===1?'item':'items')+' included'));
  const stats=el('div',null,'project-stat');
  const card=(heading,body)=>{const c=el('div');c.append(el('strong',heading),el('span',body));stats.append(c);};
  if(q.degree)card('Degree plan',q.degree.total.known+' known unique credits; '+q.degree.conflicts+' modeled conflicts; '+q.degree.reviews+' items to review');
  if(q.mapping)card('Learning outcomes',q.mapping.length+' outcomes; '+q.mapping.reduce((n,o)=>n+o.evidence.length,0)+' examples of assessment evidence');
  if(q.rotation)card('Course rotation',q.rotation.conflicts+' modeled conflicts; '+q.rotation.reviews+' items to review');
  if(stats.childNodes.length)host.append(stats);
  if(q.issues.length){const details=el('details',null,'project-summary');details.append(el('summary','Questions raised by the saved work ('+q.issues.length+')'),el('p','These checks identify differences to discuss. They do not determine whether a proposal is ready for approval.'));const list=el('ul',null,'project-findings');for(const i of q.issues)list.append(el('li',i.area+': '+i.message));details.append(list);host.append(details);}
  if(q.mapping?.length){const details=el('details',null,'project-summary');details.append(el('summary','Learning outcomes and assessment evidence'));const ul=el('ul',null,'project-findings');for(const o of q.mapping){const li=el('li',(o.label||'Unnamed outcome')+': '+(o.statement||'No statement'));const nested=el('ul');for(const e of o.evidence)nested.append(el('li',e.course+' · '+e.role+' · '+e.artifact));if(!o.evidence.length)nested.append(el('li','No example of assessment evidence entered.'));li.append(nested);ul.append(li);}details.append(ul);host.append(details);}
  if(q.degree?.issues.length||q.rotation?.issues.length){const details=el('details',null,'project-summary');details.append(el('summary','Detailed degree and rotation checks'));const list=el('ul',null,'project-findings');for(const i of q.degree?.issues||[])list.append(el('li','Degree | '+i.level+' | '+i.category+': '+i.message));for(const i of q.rotation?.issues||[])list.append(el('li','Rotation | '+i.level+' | '+i.category+' | '+i.course+' | '+i.term+': '+i.message));details.append(list);host.append(details);}
 }
 $('project-detail').hidden=!included;
 for(const [k] of M.fields)controls[k].status.textContent=info(k);
 refreshButtons();
}
async function readFile(file,limit){if(file.size>limit*4)throw Error('File exceeds the local size limit.');const value=await file.text();if(value.length>limit)throw Error('File exceeds the local size limit.');return value;}
function download(content,filename,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showMessage('Download requested. Check your downloads before leaving.');}
for(const [k,,type,href] of M.fields){
 const [title,description]=presentation[k],isMixed=type==='mixed';
 const panel=el('div',null,'project-attachment'),heading=el('h3',title),link=el('a','Open the original worksheet');link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','Open original worksheet: '+title);
 const status=el('p',null,'muted');status.id='project-'+k+'-status';heading.id='project-'+k+'-heading';panel.setAttribute('role','group');panel.setAttribute('aria-labelledby',heading.id);
 const file=el('input');file.id='project-'+k+'-file';file.type='file';file.setAttribute('aria-describedby',status.id);file.accept=isMixed?'.json,.md,.txt,application/json,text/plain,text/markdown':'.json,application/json';
 const details=el('details'),paste=el('textarea',null,'project-input');paste.id='project-'+k+'-paste';paste.rows=4;paste.maxLength=type==='json'?M.maxJson:M.maxText;details.append(el('summary','Or paste saved file contents'));
 const format=el('select');format.id='project-'+k+'-format';if(isMixed){for(const [v,t] of [['auto','Detect file format'],['json','Editable Atlas working copy (JSON)'],['text','Readable note (text or Markdown)']]){const option=el('option',t);option.value=v;format.append(option);}details.append(label('Pasted file format',format.id),format);}details.append(label('Saved file contents',paste.id),paste);
 const buttons=el('div',null,'design-actions'),load=el('button','Include this work'),remove=el('button','Remove'),save=el('button','Save a copy');load.id='project-'+k+'-load';remove.id='project-'+k+'-remove';save.id='project-'+k+'-save';load.type=remove.type=save.type='button';
 for(const [button,name] of [[load,'Include this work'],[remove,'Remove saved work'],[save,'Save a copy']])button.setAttribute('aria-label',name+': '+title);
 buttons.append(load,remove,save);const msg=el('p');msg.id='project-'+k+'-message';msg.setAttribute('role','status');
 panel.append(heading,el('p',description),link,status,label('Choose a saved Atlas file',file.id),file,details,buttons,msg);$('project-artifacts').append(panel);controls[k]={status,file,paste,msg,save,remove,load};
 load.addEventListener('click',async()=>{const finish=beginMutation(load);if(!finish)return;try{
  if(file.files.length&&paste.value.trim())throw Error('Choose either a local file or pasted contents, not both.');
  const raw=file.files[0]?await readFile(file.files[0],type==='json'?M.maxJson:M.maxText):paste.value;if(!raw.trim())throw Error('Select a file or paste its contents first.');
  const selected=file.files[0],inputFormat=isMixed?(selected?(/\.json$/i.test(selected.name)||selected.type==='application/json'?'json':'text'):format.value):'json';
  const next=M.parse(k,raw,inputFormat);if(next===null)throw Error('The record is empty.');state.artifacts[k]=next;file.value='';paste.value='';update();msg.textContent='Included. Your summary and detailed checks have been updated.';
 }catch(e){msg.textContent='Not included: '+e.message+' Your existing saved work is unchanged.';}finally{finish();}});
 remove.addEventListener('click',()=>{if(busy)return;const hadFocus=document.activeElement===remove;state.artifacts[k]=null;file.value=paste.value='';update();msg.textContent='Saved work removed from this project.';if(hadFocus)load.focus();});
 save.addEventListener('click',()=>{const a=state.artifacts[k];if(!a)return;try{const isJSON=typeof a!=='string';download(isJSON?JSON.stringify(a)+'\n':a,'atlas-project-'+k+(isJSON?'.json':k==='workbench'?'.md':'.txt'),isJSON?'application/json;charset=utf-8':'text/plain;charset=utf-8');msg.textContent=isJSON?'Download requested. Reopen this working copy in the original worksheet to continue editing.':'Download requested. This copy keeps the original readable note.';}catch(e){msg.textContent='Download unavailable: '+e.message;}});
}
for(const id of ['project-title','project-notes',...summaryKeys.map(k=>'project-'+k)])$(id).addEventListener('input',preview);
$('project-preview').addEventListener('click',()=>{preview();$('project-copy-text').open=true;$('project-output').focus();$('project-output').select();showMessage('Summary text selected for copying.');});
$('project-download').addEventListener('click',()=>{try{download(preview(),'atlas-planning-summary.txt','text/plain;charset=utf-8');}catch(e){showMessage('Download unavailable: '+e.message);}});
$('project-detail-download').addEventListener('click',()=>{try{meta();download(M.brief(state),'atlas-curricular-review-brief.txt','text/plain;charset=utf-8');}catch(e){showMessage('Download unavailable: '+e.message);}});
$('project-save').addEventListener('click',()=>{try{meta();const v=JSON.stringify(M.validate(state),null,2)+'\n';if(v.length>M.maxBundle)throw Error('Project exceeds the supported file size. Save the original worksheets separately.');download(v,'atlas-project-review.json','application/json;charset=utf-8');}catch(e){showMessage('Project not saved: '+e.message);}});
$('project-restore').addEventListener('click',async()=>{
 const b=$('project-restore'),f=$('project-restore-file'),p=$('project-restore-text'),finish=beginMutation(b);if(!finish)return;
 try{if(f.files.length&&p.value.trim())throw Error('Choose either a file or pasted contents, not both.');const next=M.parseBundle(f.files[0]?await readFile(f.files[0],M.maxBundle):p.value);
  if(!window.confirm('Replace your current summary and saved work with this project?')){showRestoreMessage('Restore cancelled.');return;}
  state=next;$('project-title').value=state.title;$('project-notes').value=state.notes;for(const k of summaryKeys)$('project-'+k).value=state.summary[k];
  for(const [k] of M.fields){controls[k].file.value='';controls[k].paste.value='';controls[k].msg.textContent='';}f.value=p.value='';update();showRestoreMessage('Project restored. Your summary and saved work are ready.');
 }catch(e){showRestoreMessage('Not restored: '+e.message+' Current project unchanged.');}finally{finish();}
});
update();
})();
