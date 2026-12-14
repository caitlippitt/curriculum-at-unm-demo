/* A real-browser faculty project journey through the native Atlas shell. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const chrome=[process.env.ATLAS_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean).find(p=>fs.existsSync(p));
if(!chrome||typeof WebSocket!=='function'||typeof fetch!=='function'){
 const why=!chrome?'Chromium/Chrome not available':'Node runtime lacks WebSocket/fetch';
 if(process.env.ATLAS_REQUIRE_BROWSER==='1')throw Error('Integrated browser gate required: '+why);
 console.log('INTEGRATED BROWSER CHECK NOT RUN: '+why+'. Store/model checks do not verify browser integration.');
 process.exit(0);
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label,ms=20000){
 const end=Date.now()+ms;let last;
 while(Date.now()<end){try{const result=await fn();if(result)return result;}catch(error){last=error;}await sleep(80);}
 throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-integration-browser-'));
const profile=path.join(temp,'profile'),downloads=path.join(temp,'downloads');fs.mkdirSync(downloads);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  let file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep))throw Error('Outside public root');
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.statSync(file).isFile())throw Error('Missing');
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(fs.readFileSync(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
let child,socket,stderr='',runDiagnostics;
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 let serial=0,port;const pending=new Map(),errors=[],missing=[],external=[];runDiagnostics={errors,missing,external};
 function cmd(method,params={}){
  if(!socket||socket.readyState!==1)return Promise.reject(Error('Chromium is not connected: '+method));
  return new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 }
 function received(event){
  const message=JSON.parse(String(event.data));
  if(message.id){const request=pending.get(message.id);if(request){clearTimeout(request.timer);pending.delete(message.id);if(message.error)request.reject(Error(message.error.message));else request.resolve(message.result);}}
  else if(message.method==='Page.javascriptDialogOpening')cmd('Page.handleJavaScriptDialog',{accept:true}).catch(error=>errors.push(error.message));
  else if(message.method==='Runtime.exceptionThrown'){const detail=message.params.exceptionDetails;errors.push(detail.exception?.description||detail.text);}
  else if(message.method==='Network.responseReceived'&&message.params.response.url.startsWith(origin)&&message.params.response.status>=400)missing.push(message.params.response.url+' '+message.params.response.status);
  else if(message.method==='Network.requestWillBeSent'){const url=message.params.request.url;if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))external.push(url);}
 }
 async function launch(profileDirectory){
  fs.mkdirSync(profileDirectory,{recursive:true});const portFile=path.join(profileDirectory,'DevToolsActivePort');
  fs.rmSync(portFile,{force:true}); // A restarted profile must publish a new debugger endpoint.
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-default-apps','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profileDirectory,'about:blank'],{stdio:['ignore','ignore','pipe']});
  const browserProcess=child;browserProcess.stderr.on('data',chunk=>stderr=(stderr+chunk.toString()).slice(-6000));let spawnError;browserProcess.on('error',error=>spawnError=error);
  port=await until(()=>{if(spawnError)throw spawnError;if(browserProcess.exitCode!==null||browserProcess.signalCode!==null)throw Error('Chromium exited: '+stderr);if(!fs.existsSync(portFile))return null;return Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);},'Chromium debugging port');
  const target=await until(async()=>{const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();return targets.find(t=>t.type==='page');},'page target');
  const connection=new WebSocket(target.webSocketDebuggerUrl);socket=connection;
  await new Promise((resolve,reject)=>{connection.addEventListener('open',resolve,{once:true});connection.addEventListener('error',reject,{once:true});});
  connection.addEventListener('message',received);
  connection.addEventListener('close',()=>{if(socket!==connection)return;for(const [id,request] of pending){clearTimeout(request.timer);request.reject(Error('Chromium connection closed'));pending.delete(id);}});
  for(const method of ['Page.enable','DOM.enable','Runtime.enable','Network.enable'])await cmd(method);
  await cmd('Page.bringToFront');await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});
  await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:960,deviceScaleFactor:1,mobile:false});
  await cmd('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 }
 async function closeBrowser(){
  const browserProcess=child,connection=socket;
  // Browser.close lets Chromium finish writing its profile. This is a process restart, not a new tab or reload.
  try{await cmd('Browser.close');}catch(error){if(!/connection closed/i.test(error.message))throw error;}
  await until(()=>browserProcess.exitCode!==null||browserProcess.signalCode!==null,'Chromium process closes and releases its profile');
  assert.equal(browserProcess.signalCode,null,'The persistence check closes Chrome normally rather than killing it');
  try{connection.close();}catch{}if(socket===connection)socket=null;
 }
 await launch(profile);
 async function evaluate(expression){const response=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(response.exceptionDetails)throw Error(response.exceptionDetails.exception?.description||response.exceptionDetails.text);return response.result?.value;}
 const browser=(fn,...args)=>evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const project=()=>evaluate('window.AtlasProject.get()');
 const visible=id=>browser(key=>{const node=document.getElementById(key);return !!node&&node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true});},id);
 async function reveal(id){
  return browser(key=>{if(key.startsWith('pg-field-')&&window.AtlasProposalGuideApp){const section=window.AtlasProposalGuideApp.sectionForField(key.slice(9));if(section&&section!=='administrative')window.AtlasProposalGuideApp.selectSection(section);}const node=document.getElementById(key);if(!node)throw Error('Missing control '+key);if(node.closest('#native-mapping')&&key.startsWith('map-')&&window.AtlasLearningEditor)window.AtlasLearningEditor.open(key,{focus:false});if(node.closest('#degree-workspace')&&!node.closest('#degree-workspace').checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&window.AtlasDesignWorkspace)window.AtlasDesignWorkspace.show('pathway');const ancestors=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')ancestors.unshift(p);for(const d of ancestors)d.open=true;node.scrollIntoView({block:'center'});if(!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))throw Error('Control is not visible: '+key);if(node.disabled)throw Error('Control is disabled: '+key);return true;},id);
 }
 async function click(id){await reveal(id);return browser(key=>document.getElementById(key).click(),id);}
 async function set(id,value,event='input'){
  await reveal(id);return browser((key,next,type)=>{const node=document.getElementById(key);node.value=String(next);if(node.value!==String(next))throw Error('Control rejected value: '+key);node.dispatchEvent(new Event(type,{bubbles:true}));return node.value;},id,value,event);
 }
 async function focusedInput(id,value){
  await reveal(id);
  assert(await browser((key,next)=>{const node=document.getElementById(key);node.focus();node.value=String(next);if(node.value!==String(next))throw Error('Control rejected value: '+key);node.dispatchEvent(new Event('input',{bubbles:true}));return document.activeElement===node&&document.getElementById(key)===node;},id,value),'Typing preserves the focused control: '+id);
 }
 async function ready(){await until(()=>evaluate('document.readyState==="complete"&&document.documentElement.dataset.atlasHub==="true"&&window.AtlasShell?.ready===true&&!!window.AtlasProject'),'native Atlas shell ready',30000);}
 async function enter(selector){
  assert(await browser(s=>{const node=document.querySelector(s);if(!node||node.disabled||!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))return false;node.scrollIntoView({block:'center'});node.focus();return document.activeElement===node;},selector),'The visible control receives keyboard focus: '+selector);
  await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
  await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
 }
 async function main(view){
  await enter('#hub-nav button[data-hub="'+view+'"]');
  await until(()=>visible('hub-'+view),'visible primary view '+view);
 }
 async function route(view,params={}){
  await browser((name,options)=>window.AtlasShell.route(name,options),view,params);
  await until(()=>visible('hub-'+(view==='mapping'?'plan':view)),'visible native view '+view);
  if(view==='mapping')await until(()=>visible('design-outcomes-pane'),'Learning outcomes is part of Design');
 }
 async function saved(){
  await until(()=>evaluate('window.AtlasProject.status().state==="saved"&&!window.AtlasProject.status().dirty'),'project autosaved');
  const label=await browser(()=>document.getElementById('ap-save-state')?.textContent||'');
  assert(/saved/i.test(label)&&!/not saved|unsaved/i.test(label),'The Design project status tracks the successful save');
 }
 async function selectFile(id,file){
  await reveal(id);const {root:document}=await cmd('DOM.getDocument',{depth:0});
  const {nodeId}=await cmd('DOM.querySelector',{nodeId:document.nodeId,selector:'#'+id});assert(nodeId,'Missing import file input');
  await cmd('DOM.setFileInputFiles',{nodeId,files:[file]});assert.equal(await browser(key=>document.getElementById(key).files.length,id),1);
 }
 async function download(file,action){
  const dest=path.join(downloads,file);if(fs.existsSync(dest))fs.unlinkSync(dest);await action();
  await until(()=>fs.existsSync(dest)&&fs.statSync(dest).size>0&&!fs.existsSync(dest+'.crdownload'),'complete project download');return JSON.parse(fs.readFileSync(dest,'utf8'));
 }
 const bs='868266ab8d980aa6';
 // Enter through the same clean URL and visible navigation used by a new faculty visitor.
 await cmd('Page.navigate',{url:origin+'/'});await ready();
 assert(await visible('hub-home'),'The clean canonical entry displays Home');
 assert.equal(await evaluate('location.search'),'','The normal entry needs no cache-busting query');
 assert.equal(await browser(()=>document.getElementById('atlas-release')?.dataset.release),'20261214-division-confirmation-7','The rendered interface identifies the expected release');
 const fresh=await project();assert.equal(fresh.baseline,null);assert.equal(fresh.programId,'');
 await main('explore');
 assert(await browser(()=>document.getElementById('publicQ')?.closest('#hub-explore')&&document.getElementById('publicQ').checkVisibility({checkVisibilityCSS:true,checkOpacity:true})),'Explore opens the usable program directory directly');
 await browser(()=>document.getElementById('publicQ').focus());await cmd('Input.insertText',{text:'Geography'});
 const titleSelector='#publicResults h3 a[href="?program='+bs+'#view=program"]';
 await until(()=>browser(s=>document.querySelector(s)?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),titleSelector),'the visible search returns Geography B.S.');
 await enter(titleSelector);
 await until(()=>visible('catalog-start'),'native published program start action');
 await until(()=>browser(()=>!document.getElementById('catalog-start').disabled&&document.getElementById('catalog-body').textContent.trim().length>40),'published requirements loaded and available for design');
 assert(await visible('hub-program'),'Requirements are rendered in the hub');
 assert.equal(await browser(()=>document.querySelector('#hub-nav [aria-current="page"]')?.dataset.hub),'explore','Published requirements keep Explore as their primary parent');
 assert.deepEqual(await project(),fresh,'Reading published requirements has not chosen or changed the working project');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0,'Native hub has no nested Atlas iframe');
 let documentEpoch=await evaluate('performance.timeOrigin');
 await enter('#catalog-start');
 await until(()=>evaluate('window.AtlasProject.get().programId==='+JSON.stringify(bs)+'&&!!window.AtlasProject.get().degree&&!!window.AtlasProject.get().baseline'),'catalog curriculum becomes an editable project',30000);
 await until(()=>visible('hub-plan'),'Design opens with the selected catalog curriculum');
 const started=await project();assert.equal(started.catalogEdition,'2026–2027');assert.equal(started.programId,bs);
 assert(started.sourceSnapshot&&Object.keys(started.sourceBasis).length,'Published source provenance accompanies the baseline');
 const originalBaseline=started.baseline,sourceSnapshot=started.sourceSnapshot,sourceBasis=started.sourceBasis;
 const candidate=started.degree.courses.find(course=>course.kind==='Course'&&course.code);
 assert(candidate,'Catalog conversion retains an editable named course');
 assert(await visible('program-map'),'A published curriculum starts in Program map');
 await click('pm-mode-map');await click('pm-browse-courses');
 await browser(id=>{const button=document.querySelector('[data-pm-move-course="'+id+'"]');if(!button?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))throw Error('The candidate has no visible section action');button.click();},candidate.id);
 const sectionAssignment=await browser(id=>{const field=document.querySelector('[data-pm-course="'+id+'"]');if(!field?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))throw Error('The candidate has no visible program-section control');const value=[...field.options].find(option=>option.value)?.value;if(!value)throw Error('Program template has no section');field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));return value;},candidate.id);
 await until(async()=>(await project()).programMap?.assignments.some(item=>item.sectionId===sectionAssignment),'an authored program-section assignment joins the shared project');
 const credit=candidate.credits===4?5:4,draftName='Geography integrated browser draft';
 await set('ap-title','One connected faculty project');await set('degree-program',draftName);
 await set(candidate.id+'-placement','Unplaced','change');await focusedInput(candidate.id+'-credits',credit);
 await until(async()=>{const p=await project(),c=p.degree?.courses.find(row=>row.id===candidate.id);return p.degree?.program===draftName&&c?.placement==='Unplaced'&&c.credits===credit;},'degree edits reach the shared project');
 await saved();
 assert.equal(await browser(()=>document.activeElement.id),candidate.id+'-credits','The valid numeric input is in the project before any blur or change event');
 const editedDegree=(await project()).degree;assert.deepEqual((await project()).baseline,originalBaseline,'Draft edits leave the catalog baseline unchanged');

 // Select an actual connection and inspect its requirements without replacing this document or project.
 await main('collaboration');await until(()=>visible('pcProgram'),'connection selector mounted');
 await set('pcProgram',bs,'change');
 const related=await browser(()=>document.querySelector('#pcMap button[data-pc-program]')?.dataset.pcProgram);
 assert(related&&related!==bs,'The current program has an actual related program');
 await browser(id=>document.querySelector('#pcMap button[data-pc-program="'+id+'"]').click(),related);
 await until(()=>browser(id=>document.querySelector('#pcMap button[aria-pressed="true"]')?.dataset.pcProgram===id,related),'actual related program selected');
 await until(async()=>{const p=await project();return p.selectedConnection.programId===bs&&p.selectedConnection.relatedId===related;},'connection selection joins the same saved project');
 await click('pcRequirements');
 await until(()=>visible('hub-program'),'related requirements stay in the native shell');
 await until(()=>browser(id=>new URL(location.href).searchParams.get('program')===id,related),'native related program URL');
 assert.equal(await evaluate('performance.timeOrigin'),documentEpoch,'Requirements navigation does not reload the document');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0,'Related requirements do not open a nested workspace');
 assert.equal((await project()).id,started.id);assert.equal((await project()).programId,bs,'Reading related requirements does not replace the active project');
 assert.deepEqual((await project()).degree,editedDegree);assert.deepEqual((await project()).baseline,originalBaseline);
 await main('plan');assert.equal(await browser(()=>document.getElementById('degree-program').value),draftName);

 // Review notes, learning evidence and rotation assumptions are records in that same project.
 await main('reviewers');
 const review={change:'Revise the field-course pathway.',rationale:'Make the progression visible.',consultations:'Discuss the shared course with its academic unit.',decisions:'Confirm the proposed credit value.',nextSteps:'Bring the draft to the faculty meeting.'};
 for(const [key,value] of Object.entries(review))await set('review-'+key,value);
 await until(async()=>{const p=await project();return Object.entries(review).every(([key,value])=>p.review[key]===value);},'review notes saved with the curriculum');
 await set('hub-type','newcourse','change');await until(()=>visible('pg-field-justification'),'new course proposal guidance');
 const courseJustification='A field inquiry course will give students repeated practice selecting evidence and defending interpretations.';
 await focusedInput('pg-field-justification',courseJustification);
 await set('pg-field-course-description','Students collect, interpret, and communicate field evidence through a supervised investigation.');
 await set('hub-type','programchange','change');await until(()=>visible('pg-field-justification'),'program revision proposal guidance');
 const programJustification='The proposed methods sequence connects the published foundations with the advanced field requirement.';
 await focusedInput('pg-field-justification',programJustification);
 await set('hub-type','newcourse','change');await reveal('pg-field-justification');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseJustification,'Switching proposal types restores the matching draft');
 assert.equal((await project()).review.proposal.drafts.programchange.fields.justification,programJustification,'The program revision remains a separate saved draft');
 await saved();const fiveViewProject=await project();
 await main('home');
 assert.deepEqual(await project(),fiveViewProject,'Returning Home retains the source, baseline, draft, selected relationship and review notes');
 const beforeEntryChecks=await evaluate('performance.timeOrigin');
 assert.equal(beforeEntryChecks,documentEpoch,'The five-view journey stays in one native document');
 // Cait's actual shared entry must identify the same current interface as the clean URL.
 const sharedEntry=origin+'/?v=20261213-visual-2-release#view=home';
 await cmd('Page.navigate',{url:sharedEntry});
 await until(()=>browser((url,previous)=>location.href===url&&performance.timeOrigin!==previous&&document.readyState==='complete',sharedEntry,beforeEntryChecks),'the actual shared URL loads a new document');await ready();
 assert.equal(await evaluate('location.href'),sharedEntry);
 assert(await visible('hub-home'),'The previously supplied visual-2 URL opens the current Home');
 assert.equal(await browser(()=>document.getElementById('atlas-release')?.dataset.release),'20261214-division-confirmation-7');
 assert.deepEqual(await project(),fiveViewProject,'The actual shared entry retains the complete saved project');
 const beforeCleanReload=await evaluate('performance.timeOrigin');
 const cleanEntry=origin+'/';await cmd('Page.navigate',{url:cleanEntry});
 await until(()=>browser((url,previous)=>location.href===url&&performance.timeOrigin!==previous&&document.readyState==='complete',cleanEntry,beforeCleanReload),'clean canonical URL starts a new document');await ready();
 assert.equal(await evaluate('location.href'),cleanEntry);
 assert(await visible('hub-home'),'The clean entry resumes through Home');
 assert.equal(await evaluate('location.search'),'');
 assert.equal(await browser(()=>document.getElementById('atlas-release')?.dataset.release),'20261214-division-confirmation-7');
 assert.deepEqual(await project(),fiveViewProject,'The clean canonical entry resumes the complete saved project');
 await saved();
 documentEpoch=await evaluate('performance.timeOrigin');
 await route('mapping');await until(()=>browser(()=>document.querySelector('#native-mapping[data-ready="true"]')&&!!window.AtlasLearningEditor),'learning map loaded');
 await until(async()=>!!(await project()).mapping,'learning map attached to the project');
 assert.deepEqual((await project()).mapping.degreeContext,editedDegree,'Learning map starts from the active draft');
 if(!(await project()).mapping.courses.length){await click('map-add-course');await until(async()=>!!(await project()).mapping.courses.length,'learning-map course added');}
 let mapping=(await project()).mapping;const mapCourse=mapping.courses.find(course=>course.code===candidate.code)||mapping.courses[0];
 if(!mapCourse.code)await set('map-'+mapCourse.id+'-code',candidate.code);
 await click('map-add-outcome');await until(async()=>((await project()).mapping?.outcomes.length||0)>mapping.outcomes.length,'learning outcome added');
 const outcome=(await project()).mapping.outcomes.at(-1);
 await set('map-'+outcome.id+'-label','Field inquiry');await set('map-'+outcome.id+'-statement','Interpret field observations using appropriate geographic methods.');
 await set('map-stage-'+mapCourse.id+'-'+outcome.id,'D','change');
 const artifact='Annotated field report and map';await set('map-artifact-'+mapCourse.id+'-'+outcome.id,artifact);
 const cellKey=mapCourse.id+':'+outcome.id;
 await until(async()=>{const cell=(await project()).mapping?.cells[cellKey];return cell?.stage==='D'&&cell.artifact===artifact;},'learning evidence reaches the shared project');
 await route('rotation');await until(()=>visible('rot-assumptions'),'rotation planner loaded');
 await until(async()=>!!(await project()).rotation,'rotation attached to the project');
 assert.deepEqual((await project()).rotation.degreeContext,editedDegree,'Rotation starts from the same active draft');
 const assumption='Discuss annual field-course capacity before assigning terms.';await set('rot-assumptions',assumption);
 await until(async()=>(await project()).rotation?.assumptions===assumption,'rotation assumptions reach the shared project');

 const workbenchNotes={evidence:'The current requirements present several field-methods choices.\nDiscuss their place in the pathway.',decision:'Compare the two proposed field-methods pathways at the next faculty meeting.'};
 await route('workbench');await until(()=>visible('workbench-stage-diagnose-evidence'),'native workbench editor loaded');
 await focusedInput('workbench-stage-diagnose-evidence',workbenchNotes.evidence);
 await set('workbench-stage-diagnose-status','In discussion','change');
 await focusedInput('workbench-stage-diagnose-decision',workbenchNotes.decision);
 await until(async()=>{const record=(await project()).workbench;return record&&typeof record==='object'&&record.records.diagnose.evidence===workbenchNotes.evidence&&record.records.diagnose.decision===workbenchNotes.decision&&record.records.diagnose.status==='In discussion';},'workbench notes reach the same project');
 assert.equal(await browser(()=>document.activeElement.id),'workbench-stage-diagnose-decision','Workbench input does not rebuild its focused editor');
 const evidenceNotes={question:'Which requirement choices shape entry into field methods?',source:'Published 2026–2027 Geography B.S. requirements.',finding:'The candidate courses need a deliberate pathway selection before sequencing.'};
 await route('evidence');await until(()=>visible('evidence-question'),'native evidence editor loaded');
 for(const [key,value] of Object.entries(evidenceNotes))await focusedInput('evidence-'+key,value);
 await until(async()=>{const record=(await project()).evidence;return record&&typeof record==='object'&&Object.entries(evidenceNotes).every(([key,value])=>record.values[key]===value);},'evidence interpretation reaches the same project');
 assert.equal(await browser(()=>document.activeElement.id),'evidence-finding','Evidence input does not rebuild its focused editor');
 async function verifyNativeNotes(){
  await route('workbench');await until(()=>visible('workbench-stage-diagnose-evidence'),'saved workbench hydrated');
  for(const [key,value] of Object.entries(workbenchNotes))assert.equal(await browser(id=>document.getElementById(id).value,'workbench-stage-diagnose-'+key),value);
  assert.equal(await browser(()=>document.getElementById('workbench-stage-diagnose-status').value),'In discussion');
  await route('evidence');await until(()=>visible('evidence-question'),'saved evidence note hydrated');
  for(const [key,value] of Object.entries(evidenceNotes))assert.equal(await browser(id=>document.getElementById(id).value,'evidence-'+key),value);
 }

 // Historical exploration has an explicit earlier-year selection; it cannot change the current catalog baseline.
 await route('history');await until(()=>visible('hist-year'),'native history controls loaded');
 const years=await browser(()=>[...document.getElementById('hist-year').options].map(option=>option.value).sort());
 assert.deepEqual(years,['2023','2024','2025','2026'],'History offers the four intended catalog editions');
 await set('hist-year','2023','change');
 await until(()=>browser(()=>document.getElementById('hist-year').value==='2023'&&document.getElementById('hist-scope').textContent.includes('2023')),'earlier historical edition displayed');
 const afterHistory=await project();assert.equal(afterHistory.catalogEdition,'2026–2027');
 assert.deepEqual(afterHistory.baseline,originalBaseline);assert.deepEqual(afterHistory.sourceSnapshot,sourceSnapshot);assert.deepEqual(afterHistory.sourceBasis,sourceBasis);
 assert.equal(await evaluate('performance.timeOrigin'),documentEpoch,'Design, collaboration, requirements, review, mapping, rotation and history remain in one document');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 const duplicates=await browser(()=>{const counts=new Map();for(const node of document.querySelectorAll('[id]'))counts.set(node.id,(counts.get(node.id)||0)+1);return [...counts].filter(([,count])=>count>1).map(([id])=>id);});
 assert.deepEqual(duplicates,[],'Native tool mounting does not create duplicate control IDs');
 assert.equal((await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).filter(t=>t.type==='page').length,1,'Internal work did not open additional windows or tabs');

 // One file and one saved project retain the complete working state across a reload and a fresh project.
 await main('plan');await saved();const complete=await project();
 const exported=await download('atlas-project.json',()=>click('ap-export'));assert.deepEqual(exported,complete,'One export contains all project records');
 await cmd('Page.reload');await until(()=>evaluate('performance.timeOrigin!=='+JSON.stringify(documentEpoch)),'actual browser reload');await ready();
 await until(async()=>(await project()).id===complete.id,'same project automatically resumes');await saved();
 assert.deepEqual(await project(),complete,'Reload resumes the complete project without altering its baseline');
 await main('plan');assert.equal(await browser(()=>document.getElementById('degree-program').value),draftName);
 assert.equal(await browser(id=>document.getElementById(id).value,candidate.id+'-credits'),String(credit));
 await main('reviewers');for(const [key,value] of Object.entries(review))assert.equal(await browser(id=>document.getElementById(id).value,'review-'+key),value);
 await route('mapping');await until(()=>browser(()=>document.querySelector('#native-mapping[data-ready="true"]')&&!!window.AtlasLearningEditor),'saved learning map hydrated');await reveal('map-stage-'+mapCourse.id+'-'+outcome.id);
 assert.equal(await browser(id=>document.getElementById(id).value,'map-stage-'+mapCourse.id+'-'+outcome.id),'D');
 assert.equal(await browser(id=>document.getElementById(id).value,'map-artifact-'+mapCourse.id+'-'+outcome.id),artifact);
 await route('rotation');await until(async()=>await browser(()=>document.getElementById('native-rotation')?.dataset.ready==='true')&&await visible('rot-assumptions'),'saved rotation hydrated');assert.equal(await browser(()=>document.getElementById('rot-assumptions').value),assumption);
 await verifyNativeNotes();
 assert.deepEqual(await project(),complete,'Reopening native tools does not replace saved records');
 await main('plan');await click('ap-new');await until(async()=>{const p=await project();return p.id!==complete.id&&p.degree===null&&p.programId==='';},'explicit new project');
 await main('plan');await selectFile('ap-import-file',path.join(downloads,'atlas-project.json'));await click('ap-import');
 await until(async()=>(await project()).id===complete.id,'imported project identity restored');await saved();
 assert.deepEqual(await project(),complete,'One file restores degree, baseline, source, connections, review, map and rotation together');
 await main('plan');assert.equal(await browser(()=>document.getElementById('degree-program').value),draftName);
 await main('reviewers');assert.equal(await browser(()=>document.getElementById('review-consultations').value),review.consultations);
 await verifyNativeNotes();assert.deepEqual(await project(),complete,'Whole-project import hydrates workbench and evidence controls without changing records');

 // Terminate Chrome, reopen the same on-disk profile, and load the same local origin.
 // A surviving JavaScript document or browser cache cannot satisfy this persistence check.
 await saved();const firstProcessId=child.pid;await closeBrowser();await launch(profile);
 assert.notEqual(child.pid,firstProcessId,'Persistence is checked in a new Chrome process');
 await cmd('Page.navigate',{url:origin+'/index.html#view=plan'});await ready();
 await until(async()=>(await project()).id===complete.id,'same project resumes after Chrome restart');await saved();
 assert.deepEqual(await project(),complete,'Browser restart with the same profile retains every project record and baseline');
 assert.equal(await browser(id=>document.getElementById(id).value,candidate.id+'-credits'),String(credit),'The numeric input-only edit survives browser restart');
 await verifyNativeNotes();assert.deepEqual(await project(),complete);

 // A different profile has no saved project. Restore solely from the downloaded portable file.
 const freshProfile=path.join(temp,'fresh-profile');assert(!fs.existsSync(freshProfile),'The import profile has never been used');
 await closeBrowser();await launch(freshProfile);
 await cmd('Page.navigate',{url:origin+'/index.html'});await ready();
 const emptyProfile=await project();assert.notEqual(emptyProfile.id,complete.id);assert.equal(emptyProfile.programId,'');
 for(const key of ['degree','baseline','mapping','rotation','workbench','evidence'])assert.equal(emptyProfile[key],null,'Fresh profile has no '+key+' record');
 assert.equal(emptyProfile.review.change,'');assert.equal(emptyProfile.review.consultations,'');
 await main('plan');await selectFile('ap-import-file',path.join(downloads,'atlas-project.json'));await click('ap-import');
 await until(async()=>(await project()).id===complete.id,'project file opens in the fresh browser profile');await saved();
 assert.deepEqual(await project(),complete,'Portable import reconstructs the complete project with no prior browser storage');
 await verifyNativeNotes();assert.deepEqual(await project(),complete,'Fresh-profile import restores both native note editors');

 // A legacy learning map is real authored work even when it has no degree record.
 // Merely reading requirements must not label it as current; replacing it must retain a complete backup.
 await main('collaboration');await until(()=>browser(id=>document.getElementById('pcProgram').value===id,bs),'original program focus before replacement');
 const legacyMap=await browser(()=>{
  const M=window.AtlasCurriculumMap,value=M.empty();value.unit='Earlier faculty working group';value.program='Earlier map without a degree draft';value.edition='2023–2024';
  const course=M.addCourse(value);Object.assign(course,{code:'GEOG 381L',title:'Field methods',role:'Required'});
  const outcome=M.addOutcome(value);outcome.label='Preserved older outcome';outcome.statement='Interpret field observations.';
  M.setCell(value,course.id,outcome.id,'D','Keep this earlier assessment evidence');return M.validate(value);
 });
 const legacyMapFile=path.join(temp,'legacy-learning-map.json');fs.writeFileSync(legacyMapFile,JSON.stringify(legacyMap));
 await main('plan');await selectFile('ap-import-file',legacyMapFile);
 const beforeLegacyImport=await download('atlas-project-before-import.json',()=>click('ap-import'));
 assert.deepEqual(beforeLegacyImport,complete,'Import backs up the complete prior project');
 await until(async()=>{const p=await project();return p.id!==complete.id&&p.degree===null&&p.mapping?.program===legacyMap.program;},'legacy map opened without a synthetic degree');
 await saved();const mappingProject=await project();assert.equal(mappingProject.programId,'');assert.equal(mappingProject.sourceSnapshot,null);
 assert.deepEqual(mappingProject.mapping,legacyMap,'Earlier learning evidence survives import');
 const ba='0b8a8b54b09b795d';await route('program',{program:ba});
 await until(()=>browser(()=>!document.getElementById('catalog-start').disabled&&document.getElementById('catalog-body').textContent.trim().length>40),'replacement catalog requirements loaded');
 assert.deepEqual(await project(),mappingProject,'Reading a current program does not reidentify or discard an imported map');
 const beforeBaseline=await download('atlas-project-before-new-baseline.json',()=>click('catalog-start'));
 await until(async()=>{const p=await project();return p.id!==mappingProject.id&&p.programId===ba&&!!p.degree&&!!p.baseline;},'explicit new catalog baseline');
 assert.deepEqual(beforeBaseline,mappingProject,'A map-only project is backed up before a new baseline replaces it');
 assert.equal(beforeBaseline.mapping.cells['c1:o1'].artifact,'Keep this earlier assessment evidence');
 const replacement=await project();assert.equal(replacement.mapping,null);assert.equal(replacement.catalogEdition,'2026–2027');
 assert(replacement.sourceBasis.records.some(record=>record.id===ba),'Replacement source identifies the newly selected published program');
 await main('collaboration');
 await until(()=>browser(id=>document.getElementById('pcProgram').value===id&&new URL(location.href).searchParams.get('connectionsFor')===id,ba),'main Collaborate button follows the replacement program');
 assert.equal((await project()).programId,ba);assert.deepEqual((await project()).baseline,replacement.baseline);

 // The legacy degree restore controls must not relabel an imported comparison as the current published baseline.
 await main('plan');const legacyComparison=await browser(()=>{
  const D=window.AtlasDegreeDesign,baseline=D.empty();Object.assign(baseline,{unit:'Imported academic unit',program:'Earlier comparison',edition:'2023–2024'});
  const course=D.addCourse(baseline);Object.assign(course,{code:'GEOG 381L',title:'Imported field course',credits:3,placement:'Unplaced'});
  const proposal=D.validate(baseline);proposal.program='Imported proposal';proposal.courses[0].credits=4;return D.comparisonRecord(baseline,proposal);
 });
 const comparisonFile=path.join(temp,'legacy-degree-comparison.json');fs.writeFileSync(comparisonFile,JSON.stringify(legacyComparison));
 await selectFile('degree-restore-file',comparisonFile);await click('degree-restore');
 await until(async()=>{const p=await project();return p.id!==replacement.id&&p.degree?.program===legacyComparison.proposal.program&&p.baseline?.program===legacyComparison.baseline.program;},'legacy comparison restored through the embedded degree controls');
 await saved();const comparisonProject=await project();
 assert.equal(comparisonProject.programId,'');assert.equal(comparisonProject.concentrationId,'');assert.equal(comparisonProject.sourceSnapshot,null);
 assert.equal(comparisonProject.sourceBasis.importedFormat,'atlas-degree-comparison');assert(!comparisonProject.sourceBasis.records);
 assert.deepEqual(comparisonProject.degree,legacyComparison.proposal);assert.deepEqual(comparisonProject.baseline,legacyComparison.baseline);
 assert(!/published baseline/i.test(await browser(()=>document.getElementById('ap-edition').textContent)),'Imported comparison is not labeled as a current published baseline');
 await main('reviewers');assert((await browser(()=>document.getElementById('review-project-summary').textContent)).includes('Imported comparison'));
 const comparisonEpoch=await evaluate('performance.timeOrigin');await cmd('Page.reload');
 await until(()=>evaluate('performance.timeOrigin!=='+JSON.stringify(comparisonEpoch)),'reload after asynchronous file restore');await ready();
 assert.deepEqual(await project(),comparisonProject,'Asynchronous legacy file restore is saved before any later worksheet interaction');
 assert.deepEqual(errors,[],'Browser runtime exceptions');assert.deepEqual(missing,[],'Missing local resources');assert.deepEqual(external,[],'Unexpected page-initiated external requests');
 console.log('INTEGRATED BROWSER PASS: current catalog → editable draft → related program requirements → review → learning evidence → rotation → workbench → evidence → historical comparison; authored program sections and independently saved proposal drafts, focused numeric input, one document, unchanged source baseline, autosave/reload, real Chrome restart, fresh-profile portable import, map-only backup before baseline replacement, new-program navigation, and legacy comparison identity.');
}
run().catch(error=>{console.error(error);if(runDiagnostics)console.error('Atlas browser diagnostics: '+JSON.stringify(runDiagnostics));if(stderr)console.error('Chromium diagnostics: '+stderr);process.exitCode=1;}).finally(async()=>{
 try{socket?.close();}catch{}if(child&&!child.killed)child.kill('SIGKILL');server.close();await sleep(100);try{fs.rmSync(temp,{recursive:true,force:true});}catch{}
});
