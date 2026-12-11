/* Explicit local JSON working copies. No network access, automatic persistence or uploads. */
(function(root){'use strict';
function bind({prefix,filename,limit,read,parse,apply}){
 const $=suffix=>document.getElementById(prefix+'-'+suffix);
 const save=$('save'),restore=$('restore'),file=$('file'),paste=$('text'),status=$('message');
 let busy=false;
 const message=v=>{status.textContent=v;};
 function lock(v){busy=v;save.disabled=restore.disabled=v;}
 save.addEventListener('click',()=>{
  if(busy)return;
  try{
   const content=JSON.stringify(read());
   if(content.length>limit)throw Error('Working copy exceeds local size limit.');
   const url=URL.createObjectURL(new Blob([content],{type:'application/json;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   message('Download requested. Keep this editable JSON working copy in appropriate institutional storage.');
  }catch(e){message('Not saved: '+e.message);}
 });
 restore.addEventListener('click',async()=>{
  if(busy)return;const focused=document.activeElement===restore;lock(true);
  try{
   if(file.files.length&&paste.value.trim())throw Error('Choose either a local file or pasted JSON, not both.');
   const selected=file.files[0];
   if(selected&&selected.size>limit*4)throw Error('File exceeds local size limit.');
   const text=selected?await selected.text():paste.value;
   if(!text.trim())throw Error('Choose a saved JSON file or paste its contents.');
   const next=parse(text);
   if(!root.confirm('Replace current worksheet entries with this saved working copy? Save any unsaved work first.')){message('Restore cancelled.');return;}
   apply(next);file.value='';paste.value='';message('Working copy restored. Continue editing and save a new copy when ready.');
  }catch(e){message('Not restored: '+e.message+' Current entries unchanged.');}
  finally{lock(false);if(focused&&(document.activeElement===document.body||document.activeElement===restore))restore.focus();}
 });
}
root.AtlasLocalRecord={bind};
})(window);