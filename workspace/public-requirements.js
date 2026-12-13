/* Public, factual projection; no raw Kuali text or internal workflow fields. */
(function(root){
'use strict';
const cache=new Map();let serial=0;
const node=(tag,value,cls)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;};
async function shard(prefix){
 if(!/^[0-9a-f]$/.test(prefix))throw Error('Invalid program identifier.');
 if(!cache.has(prefix)){
  const pending=fetch('public-requirements/'+prefix+'.json?v=1',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Requirements unavailable.');const d=await r.json();if(d.schema!==1||d.edition!=='2026–2027'||!d.records)throw Error('Unexpected catalog data.');return d;}).catch(e=>{cache.delete(prefix);throw e;});cache.set(prefix,pending);
 }return cache.get(prefix);
}
function programLink(record){const a=node('a',record.name);a.href='#program='+record.id;return a;}
function ruleTree(rows){
 const tree=[],stack=[];
 for(const row of rows){
  if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<0||row[0]>20||!['rule','course','note'].includes(row[1]))continue;
  const depth=row[0],item={row,depth,children:[]};
  while(stack.length&&stack[stack.length-1].depth>=depth)stack.pop();
  (stack.length?stack[stack.length-1].children:tree).push(item);stack.push(item);
 }
 function build(items){
  const ul=node('ul',undefined,'requirement-list');
  for(const {row,children} of items){
   const li=node('li',undefined,'requirement-'+row[1]);
   if(row[1]==='course'){li.append(node('span',row[2],'requirement-course-code'));if(row[3])li.append(node('span',row[3]+' cr','requirement-course-credit'));}
   else if(row[1]==='rule')li.append(node('span',row[2],'requirement-rule-label'));
   else li.append(node('span','Additional condition or course-type detail: see official catalog.','requirement-omission'));
   if(children.length)li.append(build(children));ul.append(li);
  }return ul;
 }return build(tree);
}
async function render(program,target){
 const token=++serial;target.dataset.state='loading';target.dataset.program=program.id;target.setAttribute('aria-busy','true');target.replaceChildren(node('p','Loading catalog requirements…'));
 try{
  const d=await shard(program.id[0]);if(token!==serial)return;const item=d.records[program.id];if(!item)throw Error('No matching published program record.');
  const result=document.createDocumentFragment();
  result.append(node('p','2026–2027 catalog · structured summary from the December 9, 2026 snapshot. Catalog identities were matched to dated catalog-facing fields; verify all rules in the official catalog.','requirement-scope'));
  if(item.credits.length){const dl=node('dl',undefined,'requirement-credit-grid');for(const [label,value] of item.credits){const group=node('div');group.append(node('dt',label),node('dd',value));dl.append(group);}result.append(dl);}
  const catalog=root.AtlasProgramDirectory||[];
  if(item.parent){const parent=catalog.find(x=>x.id===item.parent);if(parent){const p=node('p','Parent program: ');p.append(programLink(parent));result.append(p);}}
  else if(catalog.filter(x=>x.campus===program.campus&&x.name===program.name&&!x.parent).length===1){const children=catalog.filter(x=>x.campus===program.campus&&x.parent===program.name);if(children.length){const section=node('section',undefined,'requirement-section');section.append(node('h4','Concentrations'));const list=node('ul',undefined,'requirement-list');for(const child of children){const li=node('li');li.append(programLink(child));list.append(li);}section.append(list);result.append(section);}}
  const hasStructured=item.groups.some(g=>g[1].some(r=>r[1]!=='note'));
  if(!hasStructured)result.append(node('p','Detailed structured course rules are not available in this public record. This does not mean the program has no requirements. Use the official catalog link below.','requirement-notice'));
  for(const [label,rows] of item.groups){if(!rows.length)continue;const section=node('section',undefined,'requirement-section');section.append(node('h4',label),ruleTree(rows));result.append(section);}
  if(item.unresolved)result.append(node('p','Some course references in the source record require confirmation.','requirement-notice'));
  result.append(node('p','This public summary retains named course codes, reported credits and recognized selection rules. It does not reproduce free-text descriptions, admission criteria or every exception and elective condition. Course references are not necessarily required for every student.','requirement-scope'));
  target.replaceChildren(result);target.dataset.state='ready';
 }catch(e){if(token!==serial)return;const retry=node('button','Retry loading');retry.type='button';retry.addEventListener('click',()=>render(program,target));target.replaceChildren(node('p','The structured requirements could not be loaded. Use the official catalog link below or retry.','requirement-notice'),retry);target.dataset.state='error';}
 finally{if(token===serial)target.setAttribute('aria-busy','false');}
}
root.AtlasPublicRequirements=Object.freeze({render});
})(window);
