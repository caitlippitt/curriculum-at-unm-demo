/* One portable faculty project. Published source evidence and authored records stay separate. */
(function(root,factory){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const models=node?{
  AtlasDegreeDesign:require('./degree-design-model.js'),
  AtlasCurriculumMap:require('./curriculum-map-model.js'),
  AtlasRotation:require('./rotation-model.js'),
  AtlasDesign:require('./design-model.js'),
  AtlasEvidence:require('./evidence-model.js'),
  AtlasProjectReview:require('./project-review-model.js'),
  AtlasProgramMap:require('./program-map-model.js'),
  AtlasProposalGuide:require('./proposal-guide-model.js')
 }:root;
 const api=factory(models);
 if(node)module.exports=api;else root.AtlasProjectModel=api;
})(typeof window==='object'?window:globalThis,function(models){
 'use strict';
 const KIND='atlas-curriculum-project',VERSION=2,CURRENT_EDITION='2026–2027';
 const MAX_PROJECT=12000000,MAX_SOURCE=1500000,MAX_TEXT=1000000;
 const recordKeys=['degree','baseline','mapping','rotation','workbench','evidence','programMap'];
 const reviewKeys=['change','rationale','decisions','consultations','nextSteps'];
 const processKeys=['type','level','gen','term','campus','programLevel'];
 const metadataKeys=['title','programId','concentrationId','programName','unit','campus','catalogEdition','sourceSnapshot','sourceBasis','selectedConnection'];
 const projectKeys=['kind','version','id',...metadataKeys,...recordKeys,'review'];
 const editableKeys=[...metadataKeys,...recordKeys,'review'];
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
 function text(v,max,label){if(typeof v!=='string'||v.length>max)throw Error('Invalid or excessively long '+label+'.');return v;}
 function exact(value,keys,label){
  if(!object(value)||Object.keys(value).length!==keys.length||keys.some(k=>!own(value,k)))throw Error('Incomplete or unexpected '+label+' fields.');
 }
 function clone(value){return JSON.parse(JSON.stringify(value));}
 // Metadata can contain catalog record locators and unresolved conversion notes, but no executable values.
 function source(value,label,nullable=false){
  if(value===null&&nullable)return null;
  if(!object(value))throw Error(label+' must be a plain JSON object.');
  let nodes=0;
  function visit(v,depth){
   if(++nodes>100000||depth>24)throw Error(label+' is too complex.');
   if(v===null||typeof v==='boolean'||typeof v==='string')return;
   if(typeof v==='number'&&Number.isFinite(v))return;
   if(Array.isArray(v)){for(const item of v)visit(item,depth+1);return;}
   if(!object(v)||Object.prototype.toString.call(v)!=='[object Object]')throw Error(label+' contains a non-JSON value.');
   for(const k of Object.keys(v)){
    if(['__proto__','prototype','constructor'].includes(k))throw Error(label+' contains an unsupported metadata key.');
    visit(v[k],depth+1);
   }
  }
  visit(value,0);const serialized=JSON.stringify(value);
  if(serialized.length>MAX_SOURCE)throw Error(label+' exceeds the source metadata size limit.');
  return JSON.parse(serialized);
 }
 function model(name){const m=models[name];if(!m)throw Error('The '+name+' model is not available. Reload Atlas before opening this record.');return m;}
 function record(key,value){
  if(!recordKeys.includes(key))throw Error('Unknown project record: '+key);
  if(value===null)return null;
  if(key==='degree'||key==='baseline')return model('AtlasDegreeDesign').validate(value);
  if(key==='mapping')return model('AtlasCurriculumMap').validate(value);
  if(key==='rotation')return model('AtlasRotation').validate(value);
  if(key==='programMap')return model('AtlasProgramMap').validate(value);
  if(typeof value==='string')return text(value,MAX_TEXT,key+' note');
  return model(key==='workbench'?'AtlasDesign':'AtlasEvidence').validateRecord(value);
 }
 function blank(id='unsaved-project'){
  return {
   kind:KIND,version:VERSION,id,title:'',programId:'',concentrationId:'',programName:'',unit:'',campus:'',
   catalogEdition:CURRENT_EDITION,sourceSnapshot:null,sourceBasis:{},selectedConnection:{programId:'',relatedId:''},
   degree:null,baseline:null,mapping:null,rotation:null,workbench:null,evidence:null,programMap:null,
   review:{...Object.fromEntries(reviewKeys.map(k=>[k,''])),process:Object.fromEntries(processKeys.map(k=>[k,''])),proposal:model('AtlasProposalGuide').blank()}
  };
 }
 function validate(raw){
  if(!object(raw)||raw.kind!==KIND||![1,VERSION].includes(raw.version))throw Error('Not a supported Atlas curriculum project.');
  if(raw.version===1){
   exact(raw,projectKeys.filter(k=>k!=='programMap'),'legacy project');
   exact(raw.review,[...reviewKeys,'process'],'legacy review');
   raw={...raw,version:VERSION,programMap:null,review:{...raw.review,proposal:model('AtlasProposalGuide').blank()}};
  }
  exact(raw,projectKeys,'project');const out=blank(text(raw.id,160,'project identifier'));
  if(!out.id.trim())throw Error('A project identifier is required.');
  for(const k of ['title','programId','concentrationId','campus'])out[k]=text(raw[k],240,k);
  for(const k of ['programName','unit'])out[k]=text(raw[k],500,k);
  out.catalogEdition=text(raw.catalogEdition,40,'catalog edition');
  if(!/^20\d{2}[–-]20\d{2}$/.test(out.catalogEdition))throw Error('Use a complete catalog edition, for example 2026–2027.');
  if(out.concentrationId&&!out.programId)throw Error('A concentration requires its parent program identifier.');
  out.sourceSnapshot=source(raw.sourceSnapshot,'Source snapshot',true);
  out.sourceBasis=source(raw.sourceBasis,'Source basis');
  exact(raw.selectedConnection,['programId','relatedId'],'selected connection');
  for(const k of ['programId','relatedId'])out.selectedConnection[k]=text(raw.selectedConnection[k],240,'connection identifier');
  exact(raw.review,[...reviewKeys,'process','proposal'],'review');
  for(const k of reviewKeys)out.review[k]=text(raw.review[k],20000,'review '+k);
  exact(raw.review.process,processKeys,'review process');
  for(const k of processKeys)out.review.process[k]=text(raw.review.process[k],240,'review process '+k);
  out.review.proposal=model('AtlasProposalGuide').validate(raw.review.proposal);
  for(const k of recordKeys)out[k]=record(k,raw[k]);
  if(JSON.stringify(out).length>MAX_PROJECT)throw Error('Project exceeds the supported file size. Export individual records separately.');
  return out;
 }
 function patch(current,changes){
  if(!object(changes)||Object.keys(changes).some(k=>!editableKeys.includes(k)))throw Error('Unknown or protected project field.');
  const out=validate(current);
  for(const [k,v] of Object.entries(changes)){
   if(k==='review'){
    if(!object(v)||Object.keys(v).some(key=>![...reviewKeys,'process','proposal'].includes(key)))throw Error('Unknown review field.');
    out.review={...out.review,...v};
    if(own(v,'process')){
     if(!object(v.process)||Object.keys(v.process).some(key=>!processKeys.includes(key)))throw Error('Unknown review process field.');
     out.review.process={...current.review.process,...v.process};
    }
   }else if(k==='selectedConnection'){
    if(!object(v)||Object.keys(v).some(key=>!['programId','relatedId'].includes(key)))throw Error('Unknown connection field.');
    out.selectedConnection={...out.selectedConnection,...v};
   }else out[k]=v;
  }
  return validate(out);
 }
 function setRecord(current,key,value){
  if(key==='degree'&&value?.kind==='atlas-degree-comparison'){
   const pair=model('AtlasDegreeDesign').validateComparison(value);
   return patch(current,{degree:pair.proposal,baseline:pair.baseline});
  }
  if(!recordKeys.includes(key))throw Error('Unknown project record: '+key);
  return patch(current,{[key]:record(key,value)});
 }
 function selectProgram(current,program,evidence={}){
  if(!object(program)||!object(evidence))throw Error('A published program and its source metadata are required.');
  const programId=program.programId??program.id??'',concentrationId=program.concentrationId??'';
  const catalogEdition=evidence.catalogEdition??program.catalogEdition??CURRENT_EDITION;
  const changed=programId!==current.programId||concentrationId!==current.concentrationId||catalogEdition!==current.catalogEdition;
  const updates={programId,concentrationId,programName:program.programName??program.name??'',
   unit:program.unit??program.department??'',campus:program.campus??'',
   catalogEdition};
  if(!current.title)updates.title=(updates.programName||'Curriculum project').slice(0,240);
  if(changed){updates.sourceSnapshot=null;updates.sourceBasis={};updates.selectedConnection={programId,relatedId:''};}
  for(const key of ['sourceSnapshot','sourceBasis'])if(own(evidence,key))updates[key]=evidence[key];
  // Selection never replaces a faculty-authored record or changes the published catalog data.
  return patch(current,updates);
 }
 function parse(value){
  if(typeof value==='string'){
   text(value,MAX_PROJECT,'project file');
   return JSON.parse(value.replace(/^\uFEFF/,''));
  }
  if(!object(value))throw Error('Choose a supported saved Atlas JSON record.');
  return value;
 }
 function importRecord(value,id='imported-project',options={}){
  let raw;
  if(options.type==='workbench'||options.type==='evidence'){
   const out=blank(id);out[options.type]=model('AtlasProjectReview').parse(options.type,value,options.format??'auto');
   out.title='Imported '+(options.type==='workbench'?'faculty workbench':'evidence note');
   out.sourceBasis={importedFormat:options.type};return validate(out);
  }
  raw=parse(value);if(raw.kind===KIND)return validate(raw);
  let out=blank(id),type='';
  if(raw.kind==='atlas-project-review'){
   const p=model('AtlasProjectReview').validate(raw);out.title=p.title;
   out.review={...out.review,...p.summary,nextSteps:p.notes};
   for(const key of ['workbench','evidence','mapping','rotation'])out[key]=p.artifacts[key];
   if(p.artifacts.degree)out=setRecord(out,'degree',p.artifacts.degree);
   type=raw.kind;
  }else if(raw.kind==='atlas-degree-comparison'){
   out=setRecord(out,'degree',raw);out.title=out.degree.program;type=raw.kind;
  }else if(raw.kind==='atlas-design-workbench'||raw.kind==='atlas-evidence-note'){
   const key=raw.kind==='atlas-design-workbench'?'workbench':'evidence';
   out=setRecord(out,key,raw);type=raw.kind;
  }else if(!raw.kind){
   const candidates=[['degree',Array.isArray(raw.courses)&&Array.isArray(raw.groups)],
    ['rotation',Array.isArray(raw.courses)&&Array.isArray(raw.pools)],
    ['mapping',Array.isArray(raw.courses)&&Array.isArray(raw.outcomes)&&object(raw.cells)]].filter(([,matches])=>matches);
   if(candidates.length!==1)throw Error('This file does not identify one supported Atlas working record.');
   const key=candidates[0][0];out=setRecord(out,key,raw);out.title=String(raw.program??raw.scope??'').slice(0,240);type='atlas-'+key;
  }else throw Error('This saved Atlas record type is not supported.');
  if(!out.title)out.title='Imported Atlas project';
  // An imported worksheet is not evidence that it matches a currently selected catalog identity.
  out.sourceBasis={importedFormat:type};return validate(out);
 }
 function serialize(value){return JSON.stringify(validate(value),null,2)+'\n';}
 return {KIND,VERSION,CURRENT_EDITION,MAX_PROJECT,recordKeys,reviewKeys,processKeys,blank,validate,patch,record,setRecord,selectProgram,importRecord,serialize,clone};
});
