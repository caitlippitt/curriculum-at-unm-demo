(function(){'use strict';
const embedded=document.documentElement.dataset.atlasHub==='true',root=embedded?document.getElementById('hub-workbench'):document;
if(!root||root.dataset?.atlasWorkbenchBound)return;if(embedded)root.dataset.atlasWorkbenchBound='true';
const M=window.AtlasDesign,dynamicId=id=>embedded?'workbench-'+id:id,$=id=>embedded?(root.querySelector('[id="'+id+'"]')||root.querySelector('[id="'+dynamicId(id)+'"]')):document.getElementById(id),records=Object.create(null),controls=Object.create(null);
let projectBinding=null,legacyNote=null,legacyPanel=null,legacyInput=null;
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function label(text,id){const n=el('label',text,'design-stage-label');n.htmlFor=id;return n;}
function update(){if(legacyNote!==null){$('design-progress').textContent='Freeform working note retained in this project.';return;}const c=M.progress(records);$('design-progress').textContent=c['Decision documented']+' of '+M.stages.length+' decisions documented · '+c['In discussion']+' in discussion · '+c['Revisit']+' to revisit · '+c['Not started']+' not started.';}
for(const [i,stage] of M.stages.entries()){
 const number=String(i+1).padStart(2,'0'),id=dynamicId('stage-'+stage.id);
 records[stage.id]={status:M.statuses[0]};
 const nav=el('a',number+'. '+stage.title);nav.href='#'+id;nav.addEventListener('click',event=>{const panel=$(id);panel.open=true;if(embedded){event.preventDefault();panel.scrollIntoView({block:'start'});}});$('design-stage-nav').append(nav);
 const panel=el('details',null,'design-stage');panel.id=id;panel.open=i===0;
 const heading=el('summary',number+'. '+stage.title);panel.append(heading);
 const body=el('div',null,'design-stage-body');body.append(el('p',stage.purpose,'design-stage-purpose'),el('h3','Discuss'));
 const list=el('ul');stage.questions.forEach(q=>list.append(el('li',q)));body.append(list);
 const deliver=el('div',null,'design-deliverable');deliver.append(el('strong','Suggested deliverable'),el('span',stage.output));body.append(deliver);
 if(stage.resources.length){body.append(el('h3','Evidence and resources'));const links=el('ul');for(const [name,href] of stage.resources){const li=el('li'),a=el('a',name);a.href=href;li.append(a);links.append(li);}body.append(links);}
 const select=el('select',null,'design-status');select.id=id+'-status';for(const status of M.statuses){const option=el('option',status);option.value=status;select.append(option);}select.addEventListener('change',()=>{records[stage.id].status=select.value;update();});body.append(label('Stage status',select.id),select);
 const fields=el('div',null,'design-fields');controls[stage.id]={status:select};
 for(const [key,title] of M.fields){const wrap=el('div'),input=el('textarea');input.id=id+'-'+key;input.rows=3;input.maxLength=M.FIELD_LIMIT;input.addEventListener('input',()=>{records[stage.id][key]=input.value;});wrap.append(label(title,input.id),input);fields.append(wrap);controls[stage.id][key]=input;}
 body.append(fields);panel.append(body);$('design-stages').append(panel);
}
function meta(){return {unit:$('design-unit').value,scope:$('design-scope').value,meeting:$('design-meeting').value};}
const sessionRecords=Object.create(null),sessionList=$('session-steps');
if(sessionList){
 const items=[...sessionList.children];
 M.sessionSteps.forEach((step,i)=>{
  const item=items[i];if(!item)return;
  const group=el('div',null,'design-fields session-fields');
  for(const [key,title] of step.fields){
   const wrap=el('div'),input=el(key==='owner'||key==='date'?'input':'textarea');
   input.id=dynamicId('session-'+key);
   if(input.tagName==='TEXTAREA')input.rows=3;
   else input.type=key==='date'?'date':'text';if(key!=='date')input.maxLength=key==='owner'?M.META_LIMIT:M.FIELD_LIMIT;
   input.addEventListener('input',()=>{sessionRecords[key]=input.value;});
   wrap.append(label(title,input.id),input);group.append(wrap);
  }
  item.append(group);
 });
 $('session-download').addEventListener('click',()=>download(legacyNote!==null?legacyInput.value:M.sessionBrief(meta(),sessionRecords),'curriculum-atlas-session-record.md','session-message'));
}
function download(content,filename,messageId){
 try{const blob=new Blob([content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$(messageId).textContent='Download requested. Check your downloads before leaving this page.';}catch(e){$(messageId).textContent='The download could not be created. Use Print worksheet or copy your entries before leaving.';}
}
$('design-download').addEventListener('click',()=>download(legacyNote!==null?legacyInput.value:M.brief(meta(),records,sessionRecords),'curriculum-atlas-working-brief.md','design-message'));
function showLegacy(active){
 if(!embedded)return;
 if(!legacyPanel){legacyPanel=el('div',null,'design-fields');legacyPanel.hidden=true;legacyInput=el('textarea');legacyInput.id='workbench-legacy-note';legacyInput.rows=16;legacyInput.maxLength=1000000;legacyInput.addEventListener('input',()=>{legacyNote=legacyInput.value;});legacyPanel.append(label('Working note',legacyInput.id),el('p','Your saved freeform note is retained here. You can continue editing it as part of this project.','muted'),legacyInput);$('design-context').prepend(legacyPanel);}
 legacyPanel.hidden=!active;legacyPanel.style.display=active?'':'none';for(const node of [root.querySelector('.design-meta'),$('focused-session'),$('design-stages').closest('section')]){node.hidden=active;node.style.display=active?'none':'';}
 if(active)legacyInput.value=legacyNote;else legacyInput.value='';
}
function readRecord(){return legacyNote!==null?legacyInput.value:M.record(meta(),records,sessionRecords);}
function applyRecord(value){
 if(embedded&&typeof value==='string'){legacyNote=value;showLegacy(true);update();return;}
 const next=value?M.validateRecord(value):M.record({}, {}, {});legacyNote=null;showLegacy(false);
 for(const k of ['unit','scope','meeting'])$('design-'+k).value=next.meta[k];
 for(const stage of M.stages){const row=next.records[stage.id];records[stage.id]={...row};controls[stage.id].status.value=row.status;for(const [key] of M.fields)controls[stage.id][key].value=row[key];}
 for(const step of M.sessionSteps)for(const [key] of step.fields){sessionRecords[key]=next.session[key];$('session-'+key).value=next.session[key];}
 update();$('design-message').textContent='';$('session-message').textContent='';
}
function parseRecord(text){if(embedded){if(typeof text!=='string'||text.length>M.RECORD_LIMIT)throw Error('Workbench file exceeds local size limit.');const value=JSON.parse(text);if(typeof value==='string')return value;}return M.parseRecord(text);}
window.AtlasLocalRecord.bind({prefix:'design-record',filename:'atlas-design-workbench.json',limit:M.RECORD_LIMIT,read:readRecord,parse:parseRecord,apply:next=>{applyRecord(next);projectBinding?.flush();}});
let previousOpen=null;
function openForPrint(){if(embedded&&(root.hidden||root.closest('[hidden]')||getComputedStyle(root).display==='none'))return;const panels=[...root.querySelectorAll('.design-stage, #focused-session details')];if(previousOpen===null)previousOpen=panels.map(p=>[p,p.open]);panels.forEach(p=>p.open=true);}
function restoreAfterPrint(){if(previousOpen===null)return;previousOpen.forEach(([panel,open])=>panel.open=open);previousOpen=null;}
window.addEventListener('beforeprint',openForPrint);window.addEventListener('afterprint',restoreAfterPrint);
$('design-print').addEventListener('click',()=>{openForPrint();window.print();restoreAfterPrint();});update();
if(embedded&&window.AtlasProject&&window.AtlasToolProject)projectBinding=window.AtlasToolProject.bind({root,keys:['workbench'],read:()=>({workbench:readRecord()}),apply:project=>{applyRecord(project.workbench);$('design-record-text').value='';$('design-record-file').value='';$('design-record-message').textContent='';},onError:error=>{$('design-message').textContent='This working record could not be saved to the project: '+error.message;}});
})();
