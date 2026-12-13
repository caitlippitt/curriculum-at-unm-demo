/* Bind a native worksheet to the active project without rebuilding focused controls. */
(function(global){'use strict';
 const bindings=new Set();
 const stable=value=>JSON.stringify(value,function(key,item){if(item&&typeof item==='object'&&!Array.isArray(item))return Object.fromEntries(Object.keys(item).sort().map(k=>[k,item[k]]));return item;});
 function bind(options){
  const api=global.AtlasProject,host=options.root||document,keys=[...new Set(options.keys||[])];
  if(!api||!keys.length||typeof options.read!=='function'||typeof options.apply!=='function')throw Error('A worksheet project binding needs a project, record keys, read and apply functions.');
  let applying=false,disposed=false,projectId,projectSignature,renderedSignature,unsubscribe=()=>{};
  const records=project=>Object.fromEntries(keys.map(key=>[key,project[key]??null]));
  const read=()=>{const value=options.read();return Object.fromEntries(keys.map(key=>{if(!Object.prototype.hasOwnProperty.call(value,key))throw Error('Missing worksheet record: '+key);return [key,value[key]??null];}));};
  function report(error){if(typeof options.onError==='function')options.onError(error);}
  function receive(project,status,event,force=false){
   if(disposed)return;
   const incoming=records(project),signature=stable(incoming),newProject=projectId!==project.id;
   if(!force&&!newProject&&signature===projectSignature)return;
   try{
    // A local update is already reflected in the controls. Reapplying it would
    // replace rows, reset disclosures and move the insertion point on each key.
    let current;if(!force&&!newProject){try{current=stable(read());}catch{}}
    if(!force&&!newProject&&signature===current){projectSignature=signature;renderedSignature=current;return;}
    applying=true;options.apply(incoming,{project,status,event});
    projectId=project.id;projectSignature=signature;renderedSignature=stable(read());
   }catch(error){report(error);}finally{applying=false;}
  }
  function flush(){
   if(disposed||applying)return true;
   try{
    const next=read(),signature=stable(next);
    // In particular, a null record displayed as an empty worksheet stays null
    // until the person actually changes the worksheet.
    if(signature===renderedSignature)return true;
    const previous=renderedSignature;renderedSignature=signature;
    try{api.update(next);}catch(error){renderedSignature=previous;throw error;}
    projectSignature=stable(records(api.get()));projectId=api.get().id;return true;
   }catch(error){report(error);return false;}
  }
  function changed(){flush();}
  const binding={flush,reload(){const p=api.get();receive(p,typeof api.status==='function'?api.status():{}, {type:'reload',sections:keys},true);},dispose(){if(disposed)return;disposed=true;unsubscribe();for(const type of ['input','change','click'])host.removeEventListener(type,changed);bindings.delete(binding);}};
  for(const type of ['input','change','click'])host.addEventListener(type,changed);
  bindings.add(binding);unsubscribe=api.subscribe(receive);return binding;
 }
 function flushAll(){let valid=true;for(const binding of bindings)valid=binding.flush()&&valid;return valid;}
 global.addEventListener('pagehide',()=>{flushAll();global.AtlasProject?.save();});
 global.AtlasToolProject=Object.freeze({bind,flushAll});
})(window);
