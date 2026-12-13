/* Catalog-facing fields matched to published 2026–2027 identities.
   Render only inert, allowlisted markup; never execute source markup or attributes. */
(function(root){
'use strict';
const version='20261212-4',cache=new Map();let serial=0,childIndex;
const node=(tag,value,cls)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;};
const allowed=new Set('p br span ul li div b strong em i h4 ol h3 hr table tbody tr td h2 h1'.split(' '));
const markup=/<\/?(?:p|br|span|ul|li|div|b|strong|em|i|h[1-4]|ol|hr|table|tbody|tr|td)\b[^>]*>/i;
function decodeText(s){if(!/&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/i.test(s))return s;return new DOMParser().parseFromString(s.replace(/</g,'&lt;').replace(/>/g,'&gt;'),'text/html').body.textContent;}
function appendText(target,value){
 if(!markup.test(value)){target.append(document.createTextNode(decodeText(value)));return;}
 const source=new DOMParser().parseFromString(value,'text/html');
 function copy(original,parent){
  if(original.nodeType===3){parent.append(document.createTextNode(original.textContent));return;}
  if(original.nodeType!==1)return;
  const name=original.localName.toLowerCase();
  if(!allowed.has(name)){if(!['script','style','iframe','object','embed'].includes(name))for(const child of original.childNodes)copy(child,parent);return;}
  const el=node(/^h[1-4]$/.test(name)?'h5':name);
  for(const child of original.childNodes)copy(child,el);
  if(name==='table'){const wrap=node('div',undefined,'catalog-table-scroll');wrap.append(el);parent.append(wrap);}else parent.append(el);
 }
 for(const child of source.body.childNodes)copy(child,target);
}
async function json(path){const r=await fetch('public-requirements-full/'+path+'?v='+version,{credentials:'same-origin'});if(!r.ok)throw Error('Catalog data unavailable.');return r.json();}
async function shard(prefix){
 if(!/^[0-9a-f]$/.test(prefix))throw Error('Invalid program identity.');
 if(!cache.has(prefix))cache.set(prefix,json(prefix+'.json').then(d=>{if(d.schema!==2||d.edition!=='2026–2027'||!d.records||!Array.isArray(d.lines)||!Array.isArray(d.fieldNames))throw Error('Invalid catalog data.');return d;}).catch(e=>{cache.delete(prefix);throw e;}));
 return cache.get(prefix);
}
async function childrenIndex(){if(!childIndex)childIndex=json('concentrations.json').then(d=>{if(d.schema!==1||!d.children)throw Error('Invalid concentration index.');return d.children;}).catch(e=>{childIndex=null;throw e;});return childIndex;}
const labels=['Admissions requirements','Certificate requirements','Concentration description','Concentration required','Concentration requirements','Degree hours','Emphasis hours','Emphasis rules','Graduation requirements','Minimum major hours','Minor requirements','Program description','Program requirements'];
const ruleFields=new Set([1,4,7,10,12]),present=a=>!!a?.some(v=>v.some(x=>x.trim()));
function fieldsOf(d,r){const m=new Map();for(const [k,vals] of r.fields){if(!labels[k]||!Array.isArray(vals))throw Error('Invalid field.');m.set(k,[...(m.get(k)||[]),...vals.map(a=>a.map(i=>{if(!Number.isInteger(i)||typeof d.lines[i]!=='string')throw Error('Invalid catalog line.');return d.lines[i];}))]);}return m;}
function credits(s){return s+(Number(s)===1?' credit':' credits');}
function renderLine(raw,hasChildren){
 const text=raw.trim(),m=text.match(/^([A-Z][A-Z&]{1,14})\s*(\d{2,4}[A-Z]{0,3})\s+-\s+(.+?)\s+\((\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?)\)$/);
 if(m){const row=node('div',undefined,'requirement-course-row'),title=node('span',undefined,'requirement-course-title');appendText(title,m[3]);row.append(node('span',m[1]+' '+m[2],'requirement-course-code'),title,node('span',credits(m[4]),'requirement-course-credit'));return row;}
 const content=node('div',undefined,'requirement-line');
 if(markup.test(text)){appendText(content,text);return content;}
 const parts=text.split(/\s*•\s*/),heading=/^(?:complete|earn|choose|select|take|completed|required|minimum|maximum|grand total|total credits)\b/i.test(parts[0])&&parts[0].length<140;
 if(parts[0]){const p=node('div',undefined,(heading||(hasChildren&&parts[0].length<95))?'requirement-rule-label':'requirement-condition');appendText(p,parts[0]);content.append(p);}
 if(parts.length>1){const ul=node('ul',undefined,'catalog-bullets');for(const part of parts.slice(1)){if(!part.trim())continue;const li=node('li');appendText(li,part);ul.append(li);}if(ul.childNodes.length)content.append(ul);}
 return content;
}
function ruleTree(lines){
 const tree=[],stack=[];for(const raw of lines){if(!raw.trim())continue;const indent=raw.match(/^[ \t]*/)[0].replace(/\t/g,'  ').length,item={raw,indent,children:[]};while(stack.length&&stack[stack.length-1].indent>=indent)stack.pop();(stack.length?stack[stack.length-1].children:tree).push(item);stack.push(item);}
 function build(items){const ul=node('ul',undefined,'requirement-list');for(const item of items){const li=node('li');li.append(renderLine(item.raw,item.children.length>0));if(item.children.length)li.append(build(item.children));ul.append(li);}return ul;}return build(tree);
}
function narrative(values){const wrap=node('div',undefined,'catalog-narrative');for(const lines of values){if(!lines.some(x=>x.trim()))continue;const value=lines.join('\n'),block=node('div',undefined,'catalog-value');if(markup.test(value))appendText(block,value);else for(const paragraph of value.split(/\n\s*\n/)){const p=node('p',decodeText(paragraph));p.style.whiteSpace='pre-line';block.append(p);}wrap.append(block);}return wrap;}
function renderFields(d,item){
 const f=fieldsOf(d,item),result=document.createDocumentFragment(),dl=node('dl',undefined,'requirement-credit-grid');
 for(const k of [5,9,6]){if(!present(f.get(k)))continue;const group=node('div');group.dataset.field=String(k);group.append(node('dt',labels[k]));for(const lines of f.get(k)){if(!lines.some(x=>x.trim()))continue;const s=lines.join('\n').trim(),dd=node('dd');if(/^\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?$/.test(s))dd.textContent=credits(s);else appendText(dd,s);group.append(dd);}dl.append(group);}
 if(dl.childNodes.length)result.append(dl);
 for(const k of [11,2,0,12,4,10,1,7,8,3]){const vals=f.get(k);if(!present(vals))continue;const section=node('section',undefined,'requirement-section');section.dataset.field=String(k);section.append(node('h4',labels[k]));if(ruleFields.has(k)){for(const lines of vals)if(lines.some(x=>x.trim()))section.append(ruleTree(lines));}else section.append(narrative(vals));result.append(section);}
 if(![...ruleFields].some(k=>present(f.get(k))))result.append(node('p','Course-selection requirements are not present in this catalog record.','requirement-notice'));
 return result;
}
function programLink(record,label){const a=node('a',label||record.name);a.href='#program='+record.id;return a;}
function concentrations(program,catalog,index){
 const children=(index[program.id]||[]).map(id=>catalog.find(x=>x.id===id)).filter(Boolean);if(!children.length)return null;
 const section=node('section',undefined,'requirement-section concentration-section');section.append(node('h4','Concentrations'));
 for(const child of children){const details=node('details',undefined,'concentration-detail'),summary=node('summary',child.name),body=node('div',undefined,'concentration-body');details.append(summary,body);section.append(details);
  async function load(){if(body.dataset.state==='ready'||body.dataset.state==='loading')return;body.dataset.state='loading';body.replaceChildren(node('p','Loading concentration requirements…'));try{const d=await shard(child.id[0]),r=d.records[child.id];if(!r||r.parent!==program.id)throw Error('Concentration parent mismatch.');body.replaceChildren(renderFields(d,r),programLink(child,'Open concentration profile'));body.dataset.state='ready';}catch(e){const retry=node('button','Retry loading');retry.type='button';retry.addEventListener('click',load);body.replaceChildren(node('p','The concentration requirements could not be loaded.'),programLink(child,'Open concentration profile'),retry);body.dataset.state='error';}}
  details.addEventListener('toggle',()=>{if(details.open)load();});
 }
 return section;
}
async function render(program,target){
 const token=++serial;target.dataset.state='loading';target.dataset.program=program.id;target.setAttribute('aria-busy','true');target.replaceChildren(node('p','Loading catalog requirements…'));
 try{const [d,index]=await Promise.all([shard(program.id[0]),childrenIndex()]);if(token!==serial)return;const item=d.records[program.id];if(!item)throw Error('No matching published program record.');
  const result=document.createDocumentFragment(),catalog=root.AtlasProgramDirectory||[];
  if(item.parent){const parent=catalog.find(x=>x.id===item.parent);if(parent){const p=node('p','Parent program: ');p.append(programLink(parent));result.append(p);}}
  result.append(renderFields(d,item));const children=concentrations(program,catalog,index);if(children)result.append(children);
  target.replaceChildren(result);target.dataset.state='ready';
 }catch(e){if(token!==serial)return;const retry=node('button','Retry loading');retry.type='button';retry.addEventListener('click',()=>render(program,target));target.replaceChildren(node('p','The catalog requirements could not be loaded. Use the official catalog link below or retry.','requirement-notice'),retry);target.dataset.state='error';}
 finally{if(token===serial)target.setAttribute('aria-busy','false');}
}
root.AtlasPublicRequirements=Object.freeze({render});
})(window);
