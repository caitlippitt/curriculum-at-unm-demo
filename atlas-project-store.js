/* Local project autosave. No server, account, transmission, or implicit conflict overwrite. */
(function(root,factory){
 'use strict';const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./atlas-project-model.js'):root.AtlasProjectModel);
 if(node)module.exports=api;
 else{
  root.AtlasProjectStore=api;
  root.AtlasProject=api.create({getStorage:()=>root.localStorage,eventTarget:root,document:root.document,
   makeId:()=>root.crypto?.randomUUID?.()||'project-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)});
 }
})(typeof window==='object'?window:globalThis,function(M){
 'use strict';
 const KEY='unm-atlas-curriculum-project-v1',ENVELOPE='atlas-project-storage';
 function create(options={}){
  if(!M)throw Error('The Atlas project model must load before project storage.');
  const key=options.key??KEY,delay=options.delay??200;
  const schedule=options.setTimeout??setTimeout,cancel=options.clearTimeout??clearTimeout;
  const clock=options.now??(()=>new Date().toISOString());
  const makeId=options.makeId??(()=> 'project-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const getStorage=options.getStorage??(()=>options.storage);
  const listeners=new Set(),writer=makeId();
  let project=M.blank(makeId()),expectedRaw=null,lastSaved=null,revision=0,savedAt='',dirty=false,blocked=false,timer=null,destroyed=false;
  let currentStatus={state:'new',dirty:false,message:'New project. Changes will be saved on this device.',savedAt:'',revision:0};
  function get(){return M.clone(project);}
  function status(){return {...currentStatus};}
  function state(name,message,extra={}){currentStatus={state:name,dirty,message,savedAt,revision,...extra};}
  function notify(type,sections=[]){
   for(const fn of [...listeners]){
    try{fn(get(),status(),{type,sections:[...sections]});}
    catch(error){if(options.onSubscriberError)options.onSubscriberError(error);}
   }
  }
  function stopTimer(){if(timer!==null){cancel(timer);timer=null;}}
  function storage(){const s=getStorage();if(!s||typeof s.getItem!=='function'||typeof s.setItem!=='function')throw Error('Browser storage is unavailable.');return s;}
  function readEnvelope(raw){
   if(typeof raw!=='string'||raw.length>M.MAX_PROJECT+2000)throw Error('Saved project data exceeds the supported size.');
   const value=JSON.parse(raw);
   if(value?.kind!==ENVELOPE||value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<1||
      typeof value.token!=='string'||!value.token||typeof value.writer!=='string'||
      typeof value.savedAt!=='string'||!Number.isFinite(Date.parse(value.savedAt)))throw Error('Unsupported saved project data.');
   return {...value,project:M.validate(value.project)};
  }
  function adopt(raw,envelope,type){
   project=envelope.project;expectedRaw=raw;lastSaved=JSON.stringify(project);revision=envelope.revision;savedAt=envelope.savedAt;
   dirty=false;blocked=false;stopTimer();state('saved','Saved on this device.');if(type)notify(type);
  }
  function initialLoad(){
   let raw;
   try{raw=storage().getItem(key);}
   catch(error){state('unavailable','Browser saving is unavailable. Export a project file to keep your work.',{error:error.message});return;}
   expectedRaw=raw;
   if(raw===null)return;
   try{adopt(raw,readEnvelope(raw));}
   catch(error){blocked=true;state('invalid','The saved project could not be opened. It has not been overwritten. You can import a valid project or explicitly save this version.',{error:error.message});}
  }
  function unavailable(error){state('unavailable','This version is open but has not been saved on this device. Export it to keep your work, or retry saving.',{error:error.message});notify('save-error');return status();}
  function conflict(message){blocked=true;state('conflict',message);notify('conflict');return status();}
  function save(settings={}){
   if(destroyed)throw Error('This project store has been closed.');
   stopTimer();const force=settings.force===true;
   let s,raw;
   try{s=storage();raw=s.getItem(key);}catch(error){return unavailable(error);}
   if(!force&&(blocked||raw!==expectedRaw))return conflict('A different saved version is present. Your open work is unchanged. Reload the saved project, or explicitly save this version.');
   if(!dirty&&lastSaved!==null&&raw===expectedRaw&&!force){state('saved','Saved on this device.');return status();}
   let remoteRevision=0;
   if(raw!==null){try{remoteRevision=readEnvelope(raw).revision;}catch(error){if(!force){blocked=true;state('invalid','The saved project cannot be read. It has not been overwritten.',{error:error.message});notify('save-error');return status();}}}
   try{
    const next=M.validate(project),time=clock();
    if(typeof time!=='string'||!Number.isFinite(Date.parse(time)))throw Error('The current save time is unavailable.');
    const nextRevision=Math.max(revision,remoteRevision)+1;
    if(!Number.isSafeInteger(nextRevision))throw Error('The saved project revision is out of range.');
    const envelope={kind:ENVELOPE,version:1,revision:nextRevision,token:makeId(),writer,savedAt:time,project:next};
    const serialized=JSON.stringify(envelope);s.setItem(key,serialized);
    // A pre-write comparison and a post-write check detect stale tabs. Storage events catch later changes.
    if(s.getItem(key)!==serialized){dirty=true;return conflict('Another tab saved during this save. Your version remains open. Export it, reload the saved project, or explicitly save this version.');}
    project=next;expectedRaw=serialized;lastSaved=JSON.stringify(next);revision=nextRevision;savedAt=time;dirty=false;blocked=false;
    state('saved','Saved on this device.');notify('saved');return status();
   }catch(error){return unavailable(error);}
  }
  function queue(){
   stopTimer();if(!dirty||blocked)return;
   timer=schedule(()=>{timer=null;save();},delay);
  }
  function replace(next,type,sections=[]){
   if(destroyed)throw Error('This project store has been closed.');
   const checked=M.validate(next),serialized=JSON.stringify(checked);
   if(serialized===JSON.stringify(project))return get();
   project=checked;dirty=lastSaved===null||serialized!==lastSaved;
   if(blocked)state(currentStatus.state,currentStatus.message);
   else if(dirty)state('pending','Saving on this device…');
   else state('saved','Saved on this device.');
   notify(type,sections);queue();return get();
  }
  function update(section,value){const changes=typeof section==='string'?{[section]:value}:section;return replace(M.patch(project,changes),'update',Object.keys(changes));}
  function setRecord(section,value){return replace(M.setRecord(project,section,value),'update',section==='degree'&&value?.kind==='atlas-degree-comparison'?['degree','baseline']:[section]);}
  function selectProgram(program,evidence){return replace(M.selectProgram(project,program,evidence),'select-program',['programId','concentrationId','programName','unit','campus','catalogEdition','sourceSnapshot','sourceBasis','selectedConnection']);}
  function importProject(value,settings={}){return replace(M.importRecord(value,makeId(),settings),'import');}
  function newProject(changes={}){return replace(M.patch(M.blank(makeId()),changes),'new');}
  function reload(){
   if(destroyed)throw Error('This project store has been closed.');
   let raw;try{raw=storage().getItem(key);}catch(error){unavailable(error);return get();}
   if(raw===null){
    project=M.blank(makeId());expectedRaw=null;lastSaved=null;revision=0;savedAt='';dirty=false;blocked=false;stopTimer();
    state('new','No saved project is present. Changes will be saved on this device.');notify('reload');return get();
   }
   try{adopt(raw,readEnvelope(raw),'reload');}
   catch(error){blocked=true;state('invalid','The saved project could not be opened. Your open work is unchanged.',{error:error.message});notify('load-error');}
   return get();
  }
  function externalChange(event){
   if(destroyed||(event.key!==key&&event.key!==null))return;
   let raw;try{const s=storage();if(event.storageArea&&event.storageArea!==s)return;raw=s.getItem(key);}catch(error){unavailable(error);return;}
   if(raw===expectedRaw)return;
   if(dirty||blocked){conflict('Another tab changed the saved project. Your open edits are unchanged. Reload the saved project, or explicitly save this version.');stopTimer();return;}
   if(raw===null){dirty=true;conflict('The saved project was removed in another tab. Your version remains open and can be exported or explicitly saved.');return;}
   try{
    const incoming=readEnvelope(raw);
    // Two tabs can both pass localStorage's pre-write check. A competing revision must not silently replace either open copy.
    if(incoming.revision<=revision){dirty=true;conflict('Another tab saved a competing version. Your version remains open. Export it, reload the saved project, or explicitly save this version.');return;}
    adopt(raw,incoming,'external');
   }
   catch(error){blocked=true;state('invalid','Another tab changed the saved project to an unreadable version. Your open work is unchanged.',{error:error.message});notify('load-error');}
  }
  function flushOnLeave(){if(dirty&&!destroyed)save();}
  function onVisibility(){if(options.document?.visibilityState==='hidden')flushOnLeave();}
  function subscribe(fn){if(typeof fn!=='function')throw Error('A project listener is required.');listeners.add(fn);fn(get(),status(),{type:'subscribe',sections:[]});return ()=>listeners.delete(fn);}
  function destroy(){stopTimer();listeners.clear();destroyed=true;options.eventTarget?.removeEventListener('storage',externalChange);options.eventTarget?.removeEventListener('pagehide',flushOnLeave);options.document?.removeEventListener('visibilitychange',onVisibility);}
  initialLoad();options.eventTarget?.addEventListener('storage',externalChange);options.eventTarget?.addEventListener('pagehide',flushOnLeave);options.document?.addEventListener('visibilitychange',onVisibility);
  return {get,status,getStatus:status,subscribe,update,setRecord,selectProgram,save,export:()=>M.serialize(project),import:importProject,new:newProject,reload,destroy};
 }
 return {KEY,create};
});
