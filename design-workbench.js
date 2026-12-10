(function(){'use strict';
const M=window.AtlasDesign,$=id=>document.getElementById(id),records=Object.create(null),controls=Object.create(null);
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function label(text,id){const n=el('label',text,'design-stage-label');n.htmlFor=id;return n;}
function update(){const c=M.progress(records);$('design-progress').textContent=c['Decision documented']+' of '+M.stages.length+' decisions documented · '+c['In discussion']+' in discussion · '+c['Revisit']+' to revisit · '+c['Not started']+' not started.';}
for(const [i,stage] of M.stages.entries()){
 const number=String(i+1).padStart(2,'0'),id='stage-'+stage.id;
 records[stage.id]={status:M.statuses[0]};
 const nav=el('a',number+'. '+stage.title);nav.href='#'+id;nav.addEventListener('click',()=>{$(id).open=true;});$('design-stage-nav').append(nav);
 const panel=el('details',null,'design-stage');panel.id=id;panel.open=i===0;
 const heading=el('summary',number+'. '+stage.title);panel.append(heading);
 const body=el('div',null,'design-stage-body');body.append(el('p',stage.purpose,'design-stage-purpose'),el('h3','Discuss'));
 const list=el('ul');stage.questions.forEach(q=>list.append(el('li',q)));body.append(list);
 const deliver=el('div',null,'design-deliverable');deliver.append(el('strong','Suggested deliverable'),el('span',stage.output));body.append(deliver);
 if(stage.resources.length){body.append(el('h3','Evidence and resources'));const links=el('ul');for(const [name,href] of stage.resources){const li=el('li'),a=el('a',name);a.href=href;li.append(a);links.append(li);}body.append(links);}
 const select=el('select',null,'design-status');select.id=id+'-status';for(const status of M.statuses){const option=el('option',status);option.value=status;select.append(option);}select.addEventListener('change',()=>{records[stage.id].status=select.value;update();});body.append(label('Stage status',select.id),select);
 const fields=el('div',null,'design-fields');controls[stage.id]={};
 for(const [key,title] of M.fields){const wrap=el('div'),input=el('textarea');input.id=id+'-'+key;input.rows=3;input.addEventListener('input',()=>{records[stage.id][key]=input.value;});wrap.append(label(title,input.id),input);fields.append(wrap);controls[stage.id][key]=input;}
 body.append(fields);panel.append(body);$('design-stages').append(panel);
}
function meta(){return {unit:$('design-unit').value,scope:$('design-scope').value,meeting:$('design-meeting').value};}
$('design-download').addEventListener('click',()=>{
 try{const blob=new Blob([M.brief(meta(),records)],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='curriculum-atlas-working-brief.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('design-message').textContent='Download requested. Check your downloads before leaving this page.';}catch(e){$('design-message').textContent='The download could not be created. Use Print worksheet or copy your entries before leaving.';}
});
let previousOpen=null;
function openForPrint(){const panels=[...document.querySelectorAll('.design-stage')];if(previousOpen===null)previousOpen=panels.map(p=>p.open);panels.forEach(p=>p.open=true);}
function restoreAfterPrint(){if(previousOpen===null)return;[...document.querySelectorAll('.design-stage')].forEach((p,i)=>p.open=previousOpen[i]);previousOpen=null;}
window.addEventListener('beforeprint',openForPrint);window.addEventListener('afterprint',restoreAfterPrint);
$('design-print').addEventListener('click',()=>{openForPrint();window.print();restoreAfterPrint();});update();
})();