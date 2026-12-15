/* The faculty-facing Program map and visible Kuali proposal workspace in a real browser. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const chrome=[process.env.ATLAS_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean).find(file=>fs.existsSync(file));
if(!chrome||typeof WebSocket!=='function'||typeof fetch!=='function'){
 const why=!chrome?'Chromium/Chrome is unavailable':'Node lacks WebSocket/fetch';
 if(process.env.ATLAS_REQUIRE_BROWSER==='1')throw Error('Design and Review browser gate required: '+why);
 console.log('DESIGN AND REVIEW BROWSER CHECK NOT RUN: '+why);process.exit(0);
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label,ms=20000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const value=await fn();if(value)return value;}catch(error){last=error;}await sleep(80);}throw Error('Timed out: '+label+(last?' ('+last.message+')':''));}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-design-review-browser-')),profile=path.join(temp,'profile'),downloads=path.join(temp,'downloads'),artifacts=path.join(os.tmpdir(),'atlas-design-review');
fs.mkdirSync(downloads);fs.mkdirSync(artifacts,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1');if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}let file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep))throw Error('Outside public root');if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.statSync(file).isFile())throw Error('Missing');res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end('Not found');}});
let child,socket,stderr='',failureState;
const observations={};
const stage=name=>{observations.stage=name;console.log('DESIGN/REVIEW:',name);};
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-default-apps','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
 child.stderr.on('data',chunk=>stderr=(stderr+chunk.toString()).slice(-5000));let launchError;child.on('error',error=>launchError=error);
 const portFile=path.join(profile,'DevToolsActivePort'),port=await until(()=>{if(launchError)throw launchError;if(child.exitCode!==null||child.signalCode!==null)throw Error('Chromium exited: '+stderr);return fs.existsSync(portFile)&&Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);},'Chromium starts');
 const target=await until(async()=>(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(item=>item.type==='page'),'browser page');
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 let serial=0;const pending=new Map(),errors=[],missing=[],external=[];
 function cmd(method,params={}){return new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});}
 socket.addEventListener('message',event=>{const message=JSON.parse(String(event.data));if(message.id){const request=pending.get(message.id);if(request){clearTimeout(request.timer);pending.delete(message.id);if(message.error)request.reject(Error(message.error.message));else request.resolve(message.result);}}else if(message.method==='Page.javascriptDialogOpening')cmd('Page.handleJavaScriptDialog',{accept:true}).catch(error=>errors.push(error.message));else if(message.method==='Runtime.exceptionThrown'){const d=message.params.exceptionDetails;errors.push(d.exception?.description||d.text);}else if(message.method==='Network.responseReceived'){const r=message.params.response;if(r.url.startsWith(origin)&&r.status>=400)missing.push(r.url+' '+r.status);}else if(message.method==='Network.requestWillBeSent'){const url=message.params.request.url;if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))external.push(url);}});
 for(const method of ['Page.enable','Runtime.enable','DOM.enable','Network.enable'])await cmd(method);
 await cmd('Page.bringToFront');await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});await cmd('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 async function evaluate(expression){const result=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value;}
 const browser=(fn,...args)=>evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const project=()=>browser(()=>window.AtlasProject.get());
 const visible=selector=>browser(s=>!!document.querySelector(s)?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),selector);
 async function ready(){await until(()=>browser(()=>document.readyState==='complete'&&window.AtlasShell?.ready&&!!window.AtlasProject&&!!window.AtlasDesignWorkspace),'native redesigned shell ready',30000);}
 async function stable(){await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');}
 async function viewport(width,height,mobile=false){await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await stable();}
 async function reveal(selector){return browser(s=>{
  const field=s.match(/^#pg-field-(.+)$/)?.[1]||s.match(/data-pg-(?:example-next|field-block|help-details|micro-example)="([^"]+)"/)?.[1];
  const option=s.match(/data-pg-option="([^"]+)"/)?.[1];
  const app=window.AtlasProposalGuideApp;
  if(field&&app){const section=app.sectionForField(field);if(section&&section!=='administrative'&&app.activeField()!==field)app.selectField(field);}
  if(option&&app&&!document.querySelector(s)){const studio=window.AtlasProposalGuide.studio(app.activeTemplate()),section=studio.sections.find(item=>item.options.some(item=>item.id===option));if(section)app.selectSection(section.id);}
  let node=document.querySelector(s);if(!node)throw Error('Missing control '+s);
  if(node.closest('#native-mapping')&&node.id.startsWith('map-')&&window.AtlasLearningEditor)window.AtlasLearningEditor.open(node.id,{focus:false});
  node=document.querySelector(s);const ancestors=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!(node.tagName==='SUMMARY'&&p===node.parentElement))ancestors.unshift(p);for(const item of ancestors)item.open=true;node.scrollIntoView({block:'center',behavior:'instant'});if(!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||node.disabled)throw Error('Unavailable control '+s);return true;
 },selector);}
 async function click(selector,keyboard=false){observations.lastAction={type:keyboard?'Enter':'click',selector};await reveal(selector);if(!keyboard)return browser(s=>document.querySelector(s).click(),selector);assert(await browser(s=>{const node=document.querySelector(s);node.focus();return document.activeElement===node;},selector),'Keyboard focus reaches '+selector);await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});}
 async function set(selector,value,event='input'){observations.lastAction={type:event,selector};await reveal(selector);return browser((s,v,type)=>{const node=document.querySelector(s);node.focus();node.value=String(v);if(node.value!==String(v))throw Error('Rejected field value '+s);node.dispatchEvent(new Event(type,{bubbles:true}));return node.isConnected&&document.activeElement===node;},selector,value,event);}
 async function main(name){await click('#hub-nav [data-hub="'+name+'"]',true);await until(()=>visible('#hub-'+name),'primary '+name+' page');}
 async function design(name,keyboard=true){await click('#design-view-tabs [data-design-view="'+name+'"]',keyboard);await until(()=>visible('#design-'+name+'-pane'),'Design '+name+' pane');await stable();}
 async function saved(){await until(()=>browser(()=>window.AtlasProject.status().state==='saved'&&!window.AtlasProject.status().dirty),'project autosave');}
 async function screenshot(name,selector){await reveal(selector);await browser(s=>document.querySelector(s).scrollIntoView({block:'start',behavior:'instant'}),selector);await stable();const result=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(artifacts,name),Buffer.from(result.data,'base64'));}
 async function noOverflow(label){const size=await browser(()=>({width:innerWidth,content:document.documentElement.scrollWidth}));assert(size.content<=size.width+2,label+' has no whole-page horizontal overflow: '+JSON.stringify(size));}
 async function accessibleInputs(selector){const issues=await browser(s=>[...document.querySelectorAll(s)].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).flatMap(n=>{const label=!!n.labels?.length||!!n.getAttribute('aria-label')||!!n.getAttribute('aria-labelledby'),ids=(n.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);return label&&ids.length&&ids.every(id=>document.getElementById(id)?.textContent.trim())?[]:[n.id||n.name||n.outerHTML.slice(0,100)];}),selector);assert.deepEqual(issues,[],'Visible proposal fields have labels and linked descriptive guidance');}
 const sources=p=>({id:p.id,programId:p.programId,concentrationId:p.concentrationId,catalogEdition:p.catalogEdition,baseline:p.baseline,sourceSnapshot:p.sourceSnapshot,sourceBasis:p.sourceBasis});
 failureState=async()=>{try{await screenshot('failure.png','#hub-nav');observations.failure=await browser(()=>({url:location.href,focus:document.activeElement.id,visible:[...document.querySelectorAll('.hub-view')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.id),notice:document.getElementById('ap-message')?.textContent}));}catch{}observations.errors=errors;observations.missing=missing;fs.writeFileSync(path.join(artifacts,'observations.json'),JSON.stringify(observations,null,2)+'\n');};

 stage('A non-Geography published curriculum opens as a complete program map');
 const computer='264c85d84fe72f4a';
 await viewport(1280,960);await cmd('Page.navigate',{url:origin+'/?program='+computer+'#view=program'});await ready();
 await until(()=>browser(()=>document.getElementById('catalog-start')?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&!document.getElementById('catalog-start').disabled),'Computer Science published requirements ready');
 await click('#catalog-start',true);await until(async()=>(await project()).programId===computer&&!!(await project()).baseline&&await visible('#program-map'),'published Computer Science program map');
 const initial=await project(),protectedSources=sources(initial),inventory=initial.degree.courses.map(c=>c.id).sort();
 assert(/Computer Science/i.test(initial.degree.program),'The workflow uses an academic unit beyond Geography');
 assert(initial.degree.courses.length>4&&initial.degree.courses.every(c=>c.placement==='Not selected'),'The complete source inventory begins without an invented student pathway');
 assert(!initial.programMap||initial.programMap.assignments.length===0,'The program template does not invent faculty stage assignments');
 assert.deepEqual(await browser(()=>[...document.querySelectorAll('#design-view-tabs [data-design-view]')].map(n=>[n.dataset.designView,n.textContent.trim(),n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})])),[['map','Program map',true],['outcomes','Learning outcomes',true],['pathway','Student pathway',true]],'Three visible Design choices share one project');
 const beforeIllustration=await project();
 assert(await visible('[data-pm-illustration]')&&!await visible('[data-pm-row]'),'An untouched catalog starter shows a compact, explicitly illustrative blueprint rather than the full course list');
 assert((await browser(()=>document.getElementById('program-map').textContent)).includes('Illustrative'),'The abstract program example is labeled as an illustration');
 await screenshot('program-map-illustration-desktop.png','#program-map');
 await click('[data-pm-illustration]',true);assert.deepEqual(await project(),beforeIllustration,'Opening an illustrative tile never imports sample courses or changes the curriculum');
 await click('#pm-mode-map',true);assert.deepEqual(await project(),beforeIllustration,'Switching from the illustration to Your map is read-only');
 assert.equal(await browser(()=>document.querySelectorAll('[data-pm-tile]').length),6,'The undergraduate template has six compact editable sections');
 assert(!await visible('[data-pm-row]'),'The actual blueprint keeps the full inventory behind an explicit action');
 await click('#pm-browse-courses',true);
 assert.deepEqual(await browser(()=>[...document.querySelectorAll('#program-map [data-pm-row]')].map(n=>n.dataset.pmRow).sort()),inventory,'The requested inventory contains every source course, including all unselected candidates');
 for(const [code,role] of [['CS 341L','required'],['ASTR 2110','choice'],['ENGL 1120','unresolved']]){
  const id=initial.degree.courses.find(c=>c.code===code)?.id;assert(id,'Published Computer Science retains '+code);
  assert.equal(await browser(key=>document.querySelector('[data-pm-role="'+key+'"]')?.dataset.role,id),role,'Program map preserves the catalog distinction for '+code+' independently of pathway selection');
 }
 assert(await visible('#design-map-pane')&&!await visible('#design-outcomes-pane')&&!await visible('#design-pathway-pane'),'Only Program map is initially active');
 assert.equal(await browser(()=>document.querySelectorAll('#degree-workspace').length),1,'The project has one shared degree editor');
 const first=initial.degree.courses.find(c=>c.kind==='Course'&&c.code),assignmentSelector='[data-pm-course="'+first.id+'"]';
 await click('[data-pm-move-course="'+first.id+'"]',true);
 const section=await browser(s=>[...document.querySelector(s).options].find(o=>o.value)?.value,assignmentSelector);assert(section,'The program template offers an editable section');
 await set(assignmentSelector,section,'change');await until(async()=>(await project()).programMap?.assignments.some(a=>a.sectionId===section),'authored stage assignment persists');
 assert.deepEqual((await project()).degree,initial.degree,'Organizing a program section does not edit degree credits, requirements, or pathway placement');
 await click('[data-pm-tile="'+section+'"]',true);await click('[data-pm-edit-section="'+section+'"]',true);await set('#pm-section-title','Computational foundations');await click('#pm-save-section',true);
 await until(async()=>(await project()).programMap.sections.some(item=>item.id===section&&item.title==='Computational foundations'),'faculty-renamed template section persists');
 assert((await project()).programMap.assignments.some(item=>item.sectionId===section),'Renaming a section preserves its course membership');
 const beforeEditor=await project();await click('[data-pm-edit-course="'+first.id+'"]',true);
 await until(()=>browser(id=>document.getElementById('degree-workspace').parentElement.id==='design-course-editor'&&document.activeElement.id===id+'-code',first.id),'map course action opens and focuses the shared editor');
 assert.equal(await browser(()=>document.querySelectorAll('#degree-workspace').length),1,'Opening a course reuses the same inventory editor');
 assert.deepEqual(await project(),beforeEditor,'Opening the shared course editor preserves the complete project');
 const workingTitle=first.title+' — working description';
 assert(await set('#'+first.id+'-title',workingTitle),'Typing in the shared course editor preserves focus while the map updates');
 await until(async()=>(await project()).degree.courses.find(c=>c.id===first.id).title===workingTitle,'the shared inventory saves the course edit');
 const authoredDegree=(await project()).degree;
 assert.equal(authoredDegree.courses.length,initial.degree.courses.length,'Editing from the map updates the existing course without duplicating inventory');
 assert.deepEqual((await project()).programMap.assignments,beforeEditor.programMap.assignments,'The edited course keeps its program-section identity');
 assert.deepEqual(sources(await project()),protectedSources,'Editing a working course leaves the captured published baseline intact');
 await click('#design-editor-done',true);assert(await visible('#program-map')&&!await visible('#design-course-editor'),'Done editing returns to the program structure');
 assert.equal(await browser(()=>document.activeElement.id),'pm-course-'+first.id,'Done editing returns keyboard focus to the current course launcher');
 const sectionCount=(await project()).programMap.sections.length;
 await click('#pm-add-section',true);await set('#pm-section-title','Temporary seminar grouping');await click('#pm-save-section',true);
 await until(async()=>(await project()).programMap.sections.length===sectionCount+1,'a faculty-added section is saved');
 const temporarySection=(await project()).programMap.sections.find(item=>item.title==='Temporary seminar grouping');
 await click('[data-pm-tile="'+temporarySection.id+'"]',true);await click('[data-pm-edit-section="'+temporarySection.id+'"]',true);await click('#pm-remove-section',true);
 await until(async()=>(await project()).programMap.sections.length===sectionCount,'removing an empty section returns to the intended template');
 assert.deepEqual((await project()).degree,authoredDegree,'Editing the map template never deletes or duplicates inventory courses');
 await screenshot('program-map-desktop.png','#program-map');

 stage('Learning outcomes use every eligible course independently of one student pathway');
 await browser(()=>document.getElementById('design-tab-map').focus());
 await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});
 await until(()=>visible('#design-outcomes-pane'),'Arrow Right activates the next Design view');assert.equal(await browser(()=>document.activeElement.id),'design-tab-outcomes','The active tab receives focus after keyboard navigation');
 await until(()=>browser(()=>document.querySelector('#native-mapping')?.dataset.ready==='true'&&!!window.AtlasLearningEditor),'native learning map ready');
 assert(!await visible('#native-mapping')&&await visible('#learning-visual-overview'),'Learning outcomes starts with its visual overview and keeps the worksheet closed');
 const beforeLearningGuide=await project();
 for(const selector of ['#lv-outcome-guide','#lv-course-definition','#lv-program-definition','#lv-course-example','#lv-program-example','#lv-example-subject'])assert(await visible(selector),'The initial learning view explains course and program outcomes with a visible example: '+selector);
 assert(await browser(()=>{const guide=document.getElementById('lv-outcome-guide'),map=document.querySelector('#learning-visual-overview .lv-empty');return !!map&&!!(guide.compareDocumentPosition(map)&Node.DOCUMENT_POSITION_FOLLOWING);}),'The definition and paired example come before the actual mapping controls');
 assert(await browser(()=>!document.getElementById('lv-teaching-guide').open&&!document.getElementById('lv-guidance-sources').open),'Teaching detail and source links begin closed');
 assert.equal(await browser(()=>[...document.querySelectorAll('#lv-outcome-guide a')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).length),0,'The first learning explanation is usable without opening external resources');
 const pairedExamples=[];
 for(const subject of ['geography','history','art']){
  assert(await set('#lv-example-subject',subject,'change'),'Changing a learning example preserves keyboard focus');
  pairedExamples.push(await browser(()=>({course:document.getElementById('lv-course-example').textContent.trim(),program:document.getElementById('lv-program-example').textContent.trim()})));
  assert.equal(await browser(()=>document.querySelectorAll('#lv-course-example').length),1,'Only the selected course example is displayed');
  assert.equal(await browser(()=>document.querySelectorAll('#lv-program-example').length),1,'Only the selected program example is displayed');
 }
 assert.equal(new Set(pairedExamples.map(example=>example.course)).size,3,'The selector offers three distinct course examples');
 assert.equal(new Set(pairedExamples.map(example=>example.program)).size,3,'Each course example has its corresponding program example');
 assert(pairedExamples.every(example=>example.course.length>30&&example.program.length>30&&example.course!==example.program),'Course and program examples make the difference in scope explicit');
 await set('#lv-example-subject','history','change');
 await screenshot('learning-guidance-desktop.png','#lv-outcome-guide');
 await click('#lv-teaching-guide > summary',true);
 assert(await browser(()=>{const detail=document.getElementById('lv-teaching-guide');return detail.open&&/practice/i.test(detail.textContent)&&/feedback/i.test(detail.textContent)&&/evidence/i.test(detail.textContent);}),'The optional teaching explanation connects practice, feedback and evidence in place');
 await click('#lv-teaching-guide > summary',true);
 assert.deepEqual(await project(),beforeLearningGuide,'Reading guidance and switching illustrative outcomes never writes examples into the faculty project');
 const mapping=(await project()).mapping,eligible=initial.degree.courses.filter(c=>c.kind==='Course').map(c=>c.code).sort();
 assert.deepEqual(mapping.courses.map(c=>c.code).sort(),eligible,'The learning map retains all eligible named courses even when none are selected');
 const unused=mapping.courses.find(c=>c.code==='ASTR 2110L'),degreeUnused=initial.degree.courses.find(c=>c.code===unused?.code);
 assert(degreeUnused&&degreeUnused.placement==='Not selected','The outcome fixture is outside the current student pathway');
 await set('#map-'+unused.id+'-role','Choice or elective','change');
 await click('#map-add-outcome',true);await until(async()=>(await project()).mapping.outcomes.length===1,'authored outcome added');
 const outcome=(await project()).mapping.outcomes[0];
 await set('#map-'+outcome.id+'-label','Explain a computational solution');
 await set('#map-'+outcome.id+'-statement','Explain the evidence and assumptions supporting an algorithmic solution.');
 await set('#map-stage-'+unused.id+'-'+outcome.id,'D','change');
 const evidence='A faculty-reviewed algorithm analysis and annotated implementation.';
 await set('#map-artifact-'+unused.id+'-'+outcome.id,evidence);
 const cellKey=unused.id+':'+outcome.id;await until(async()=>(await project()).mapping.cells[cellKey]?.artifact===evidence,'unused elective keeps authored outcome evidence');
 assert.equal(await browser(()=>document.getElementById('lv-example-subject').value),'history','Mapping updates retain the selected explanatory example');
 const beforeMatrix=await project();await click('#learning-visual-overview [data-lv-section="map-matrix"]',true);
 assert(await visible('#map-matrix')&&await visible('#native-mapping'),'The explicit Full matrix action opens the retained worksheet');
 assert.equal(await browser(()=>[...document.querySelectorAll('#map-matrix select[id^="map-stage-"]')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).length),eligible.length,'The complete matrix keeps every course relationship available');
 assert.deepEqual(await project(),beforeMatrix,'Opening the full matrix does not author evidence');
 await click('#le-done',true);assert(!await visible('#native-mapping')&&await visible('#learning-visual-overview'),'Done editing restores the compact learning overview');
 const outcomeRoute=await browser(()=>location.href);assert.equal(new URL(outcomeRoute).searchParams.get('designView'),'outcomes');assert.equal(new URL(outcomeRoute).hash,'#view=plan');
 await design('pathway');const pathwayRoute=await browser(()=>location.href);
 await set('#'+first.id+'-placement','Unplaced','change');await until(async()=>(await project()).degree.courses.find(c=>c.id===first.id).placement==='Unplaced','one course enters the draft pathway');
 await design('outcomes');await until(async()=>(await project()).mapping.degreeContext.courses.find(c=>c.id===first.id).placement==='Unplaced','outcome degree context synchronizes');
 assert.deepEqual((await project()).mapping.courses.map(c=>c.code).sort(),eligible,'Changing the pathway does not remove eligible courses from the learning map');
 assert.equal((await project()).mapping.cells[cellKey].artifact,evidence,'Evidence for an unselected elective survives pathway changes');
 assert.deepEqual(sources(await project()),protectedSources,'Program organization, outcome authorship, and pathway edits preserve the captured source baseline');
 const populated=await project();await saved();const epoch=await browser(()=>performance.timeOrigin);await cmd('Page.reload');await until(()=>browser(old=>document.readyState==='complete'&&performance.timeOrigin!==old,epoch),'reload of direct outcomes route');await ready();await until(()=>browser(()=>document.querySelector('#native-mapping')?.dataset.ready==='true'&&!!window.AtlasLearningEditor),'saved outcome workspace restored');
 assert.equal(await browser(()=>location.href),outcomeRoute,'Reload retains the direct Design outcomes URL');
 assert.deepEqual(await project(),populated,'Reload retains the exact map organization, degree, learning evidence, and source baseline');
 await design('pathway');assert.equal(await browser(()=>location.href),pathwayRoute,'The Student pathway URL is stable');
 await browser(()=>history.back());await until(()=>visible('#design-outcomes-pane'),'Back restores Learning outcomes');
 assert.deepEqual(await project(),populated,'Design Back navigation is read-only');
 await design('map');await click('#pm-browse-courses',true);assert.deepEqual(await browser(()=>[...document.querySelectorAll('#program-map [data-pm-row]')].map(n=>n.dataset.pmRow).sort()),inventory,'Program map retains the full inventory after selection and reload');

 stage('Kuali-oriented Review renders complete sections, readable fields, and an embedded live draft');
 await main('reviewers');await until(()=>visible('#proposal-guide'),'proposal workspace ready');
 const reviewOrder=await browser(()=>{const approval=document.getElementById('review-approval'),guide=document.getElementById('proposal-guide'),planning=document.getElementById('review-planning-notes');return {approvalVisible:approval.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),typeVisible:document.getElementById('hub-type').checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),approvalBeforeGuide:!!(approval.compareDocumentPosition(guide)&Node.DOCUMENT_POSITION_FOLLOWING),guideBeforeNotes:!!(guide.compareDocumentPosition(planning)&Node.DOCUMENT_POSITION_FOLLOWING),planningOpen:planning.open};});
 assert.deepEqual(reviewOrder,{approvalVisible:true,typeVisible:true,approvalBeforeGuide:true,guideBeforeNotes:true,planningOpen:false},'The proposal selector and workspace lead Review, with planning notes secondary');
 assert(!await browser(()=>document.getElementById('review-context')?.open),'Advanced routing context starts collapsed');
 assert(await visible('#pg-preview')&&!await visible('#pg-field-select'),'The live preview is embedded and the former question dropdown is absent');
 assert(await visible('.pg-process-steps'),'The indicative approval path is visible without opening a disclosure');
 const types=await browser(()=>[...document.getElementById('hub-type').options].filter(o=>o.value&&!o.disabled).map(o=>({value:o.value,label:o.textContent.trim()})));
 assert(types.length>=10,'All proposal processes are available');observations.proposalTypes=[];
 assert.deepEqual(types.map(t=>t.value),await browser(()=>window.AtlasProposalGuideData.types.map(t=>t.id)),'Proposal selector uses the complete official-guidance type registry');
 for(const type of types){
  await set('#hub-type',type.value,'change');
  await until(()=>browser(()=>document.querySelectorAll('#pg-active-section [data-pg-field]').length>0),'initial fields for '+type.label);
  const beforeSectionNavigation=await project();
  const expectedSections=await browser(()=>window.AtlasProposalGuideApp.activeTemplate().sections.map(section=>section.id));
  const sections=await browser(()=>[...document.querySelectorAll('#pg-nav [data-pg-section]')].map(n=>n.dataset.pgSection));
  assert.deepEqual(sections,expectedSections,type.label+' uses its Kuali-oriented section titles and order');
  const seen=[];
  for(const sectionId of sections){
   await click('#pg-nav [data-pg-section="'+sectionId+'"]',true);
   assert.deepEqual(await browser(()=>[...document.querySelectorAll('#proposal-guide [data-pg-active-section]')].map(n=>n.dataset.pgActiveSection)),[sectionId],'The selected section is active');
   assert.equal(await browser(()=>document.activeElement.id),'pg-section-'+sectionId,'Section navigation focuses its heading');
   const expectedFields=await browser(id=>window.AtlasProposalGuideApp.activeTemplate().sections.find(section=>section.id===id).fields.map(field=>field.id),sectionId);
   const visibleFields=await browser(()=>[...document.querySelectorAll('#pg-active-section [data-pg-field]')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.dataset.pgField));
   assert.deepEqual(visibleFields,expectedFields,'All fields in '+sectionId+' are available together without a question chooser');
   await accessibleInputs('#pg-active-section [data-pg-field]');
   for(const fieldId of expectedFields)assert(await browser(id=>document.querySelector('[data-pg-self-check="'+id+'"]')?.textContent.trim(),fieldId),'Field has review guidance');
   seen.push(...expectedFields);
  }
  assert.deepEqual(seen.sort(),await browser(()=>window.AtlasProposalGuideApp.activeTemplate().fields.map(f=>f.id).sort()),'No applicable field is missing for '+type.label);
  const previewFields=await browser(()=>document.querySelectorAll('#pg-preview-outline .pg-preview-entry').length);
  assert.equal(previewFields,seen.length,'Complete formatted draft is visible with the selected proposal structure');
  assert.deepEqual(await project(),beforeSectionNavigation,'Navigating the form does not author faculty responses');
  if(type.value==='programchange'){await click('#review-context > summary',true);assert(!await visible('#hub-level')&&!await visible('#hub-gen')&&await visible('#hub-proglevel'),'Program revisions show relevant context, not course-only questions');await click('#review-context > summary',true);}
  if(type.value==='catalog')assert.deepEqual(await browser(()=>[...document.querySelectorAll('#review-approval select')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.id)),['hub-type'],'Informational catalog edits avoid unrelated routing dropdowns');
  observations.proposalTypes.push({...type,fields:seen,sections});
 }
 await set('#hub-type','programchange','change');await set('[data-pg-option="program-change-kind"]','concentration','change');
 assert.deepEqual(await browser(()=>window.AtlasProposalGuideApp.activeTemplate().fields.map(f=>f.id)),['sponsor','affiliation','effective','justification','linked','parent-program','program-title','program-requirements'],'A concentration revision retains its exact distinct documented fields');
 await reveal('#pg-field-program-requirements');
 assert(!(await browser(()=>document.querySelector('[data-pg-micro-example="program-requirements"]')?.textContent||'')).includes('Adapted from a public UNM proposal'),'A concentration does not receive the whole-program choose-a-concentration example');
 assert(!(await browser(()=>document.querySelector('[data-pg-example="program-requirements"]')?.textContent||'')).includes('Complete the common core, choose one concentration'),'The inapplicable public adaptation is also absent from optional guidance');
 await reveal('#pg-field-program-title');
 assert((await browser(()=>document.querySelector('label[for="pg-field-program-title"]').textContent)).includes('Concentration'),'The concentration name uses its applicable label');
 await set('[data-pg-option="program-change-kind"]','program','change');await reveal('#pg-field-program-description');assert(await visible('#pg-field-program-description'),'Switching back restores the degree, minor, or certificate guide');

 stage('Illustrative examples never become faculty answers, and each type keeps its own draft');
 await set('#hub-type','newcourse','change');await reveal('#pg-field-justification');
 assert.equal(await browser(()=>document.querySelector('[data-pg-example="justification"] strong')?.textContent),'Illustrative example: A new course','The initial justification example matches the selected proposal type and keeps the historical adaptation secondary');
 assert(!await visible('#pg-field-graduate-expectations'),'Graduate course guidance is conditional');
 await set('[data-pg-option="course-arrangement"]','double','change');await reveal('#pg-field-graduate-expectations');assert(await visible('#pg-field-graduate-expectations'),'Double-numbered course guidance appears in the learning section');
 const graduateText='Graduate students will evaluate competing approaches and defend an independent analysis using advanced disciplinary literature.';
 await set('#pg-field-graduate-expectations',graduateText);
 await set('[data-pg-option="course-arrangement"]','single','change');assert(!await visible('#pg-field-graduate-expectations'),'Returning to a single course hides the inapplicable guidance');
 await set('[data-pg-option="course-arrangement"]','double','change');
 await reveal('#pg-field-graduate-expectations');
 assert.equal(await browser(()=>document.getElementById('pg-field-graduate-expectations').value),graduateText,'Changing context preserves an authored conditional response for later use');
 const courseText='This course provides a documented bridge between foundational programming and the analysis expected in advanced study.';
 assert(await set('#pg-field-justification',courseText),'Typing a justification preserves the focused text field');
 const beforeQuestionNavigation=await project(),courseSections=await browser(()=>window.AtlasProposalGuideApp.activeTemplate().sections.map(section=>section.id));
 assert(courseSections.length>2,'New course includes multiple Kuali-oriented sections');
 await click('#pg-next-section',true);
 assert.equal(await browser(()=>window.AtlasProposalGuideApp.activeSection()),courseSections[1],'Next moves between complete proposal sections');
 await click('#pg-previous-section',true);
 assert.equal(await browser(()=>window.AtlasProposalGuideApp.activeSection()),courseSections[0],'Previous returns to the first section');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText,'Navigation preserves the justification');
 assert.deepEqual(await project(),beforeQuestionNavigation,'Section navigation is read-only');
 await set('#pg-field-course-description','Students compare algorithms, analyze tradeoffs, and communicate the assumptions behind a computational solution.');
 const beforeExamples=await project(),exampleSelector='[data-pg-example-next="justification"]';
 await reveal('#pg-field-justification');assert(!await visible(exampleSelector),'Full examples begin inside optional guidance');
 await click('[data-pg-help-details="justification"] > summary',true);
 assert(await visible(exampleSelector),'A single consistent control reveals another justification example');
 const examples=[];
 for(let i=0;i<4;i++){
  examples.push(await browser(()=>{const example=document.querySelector('[data-pg-example="justification"]');return {text:example.textContent.trim(),links:[...example.querySelectorAll('a')].map(a=>({href:a.href,target:a.target}))};}));
  if(examples.at(-1).text.includes('legacy form'))await screenshot('review-public-record-desktop.png','[data-pg-example="justification"]');
  await click(exampleSelector,true);
 }
 assert(new Set(examples.map(e=>e.text)).size>=2,'The justification offers multiple distinct illustrative examples');
 const historical=examples.find(e=>e.text.includes('legacy form'));assert(historical&&historical.text.includes('PDF page 325')&&historical.text.includes('Identifying details omitted'),'The historical course adaptation has a form-era label and precise public source locator');
 assert.deepEqual(historical.links,[{href:'https://regents.unm.edu/meetings/documents/2015/bor-ebook-2015-04-10.pdf#page=325',target:'_blank'}],'The visible public-record source opens the exact inspected page');
 assert.deepEqual(await project(),beforeExamples,'Browsing examples does not insert draft text or change saved faculty work');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText);
 await set('#hub-type','programchange','change');await reveal('#pg-field-justification');
 const programText='The revision makes the relationship between foundational study, advanced requirements, and electives explicit while preserving documented catalog requirements.';
 assert(await set('#pg-field-justification',programText),'Typing in a second proposal type preserves focus');
 const originalRequirements='Keep these faculty notes while preparing the final catalog requirements.';
 await set('#pg-field-program-requirements',originalRequirements);await click('#pg-use-program-map',true);
 assert((await browser(()=>document.querySelector('[data-pg-micro-example="program-requirements"]').textContent)).includes('Adapted from a public UNM proposal'),'Program requirements prefer the newer public Kuali adaptation');
 const requirementsWithMap=await browser(()=>document.getElementById('pg-field-program-requirements').value);
 assert(requirementsWithMap.startsWith(originalRequirements+'\n\n')&&requirementsWithMap.includes('Computational foundations')&&requirementsWithMap.includes(first.code),'The explicit map transfer appends the actual program structure and preserves existing faculty prose');
 const transferred=await project();await click('#pg-use-program-map',true);assert.deepEqual(await project(),transferred,'Repeating the map action does not duplicate the same program summary');
 const existingOutcomeText='Retain the faculty-approved scope while considering these working statements.';
 await set('#pg-field-program-outcomes',existingOutcomeText);await click('#pg-use-program-outcomes',true);
 const outcomesWithDesign=await browser(()=>document.getElementById('pg-field-program-outcomes').value);
 assert(outcomesWithDesign.startsWith(existingOutcomeText+'\n\n')&&outcomesWithDesign.includes('Explain the evidence and assumptions supporting an algorithmic solution.'),'Explicit outcome reuse appends the actual saved Design statements and retains existing prose');
 assert(!pairedExamples.some(example=>outcomesWithDesign.includes(example.course)||outcomesWithDesign.includes(example.program)),'Illustrative teaching examples never become proposal outcomes');
 const transferredOutcomes=await project();await click('#pg-use-program-outcomes',true);assert.deepEqual(await project(),transferredOutcomes,'Repeating outcome reuse does not duplicate saved statements');
 const consultationText='The participating faculty discussed the methods sequence and identified a question to resolve before submission.';
 await set('#review-consultations',consultationText);
 const existingConnectionText='Retain this comparison of the related curricula.';
 await set('#pg-field-program-duplication',existingConnectionText);await click('#pg-use-consultations',true);
 const connectionsWithNotes=await browser(()=>document.getElementById('pg-field-program-duplication').value);
 assert(connectionsWithNotes.startsWith(existingConnectionText+'\n\n')&&connectionsWithNotes.includes(consultationText),'Explicit consultation reuse retains the response and appends only the saved notes');
 const transferredNotes=await project();await click('#pg-use-consultations',true);assert.deepEqual(await project(),transferredNotes,'Repeating consultation reuse does not duplicate the same notes');
 assert.deepEqual((await project()).mapping,transferred.mapping,'Reusing Design outcomes and consultation notes does not change the learning map');
 await browser(()=>{document.getElementById('review-planning-notes').open=false;});
 await set('#hub-type','newcourse','change');await reveal('#pg-field-justification');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText,'Returning to New course restores its exact draft');
 await reveal('[data-pg-option="course-arrangement"]');
 assert.equal(await browser(()=>document.querySelector('[data-pg-option="course-arrangement"]').value),'double','Each proposal restores its own context choices');
 await reveal('#pg-field-graduate-expectations');
 assert.equal(await browser(()=>document.getElementById('pg-field-graduate-expectations').value),graduateText,'Its conditional response is retained alongside the context');
 assert.equal((await project()).review.proposal.drafts.programchange.fields.justification,programText,'The program revision is retained independently');
 await browser(()=>{for(const detail of document.querySelectorAll('[data-pg-help-details]'))detail.open=false;});
 await reveal('#pg-field-justification');await browser(()=>{document.querySelector('[data-pg-help-details="justification"]').open=false;});
 await screenshot('review-studio-desktop.png','#proposal-guide');
 await screenshot('review-justification-desktop.png','[data-pg-field-block="justification"]');
 await click('#pg-preview-toggle',true);await until(()=>visible('#pg-preview'),'proposal preview visible');
 const preview=await browser(()=>window.AtlasProposalGuideApp.previewText());assert(preview.includes(courseText),'Preview includes the actual faculty-authored justification');assert(!preview.includes(programText),'Preview includes only the chosen proposal type');
 assert(!await browser(text=>Object.values(window.AtlasProposalRecordExamples.fields).flat().some(example=>text.includes(example.text)),preview),'Public examples never enter the proposal preview');
 const oldDownloads=new Set(fs.readdirSync(downloads));await click('#pg-download',true);
 const draftDownload=await until(()=>fs.readdirSync(downloads).find(file=>!oldDownloads.has(file)&&file.endsWith('.txt')&&!fs.existsSync(path.join(downloads,file+'.crdownload'))),'actual proposal text download');
 assert.equal(fs.readFileSync(path.join(downloads,draftDownload),'utf8'),preview,'The downloaded proposal is exactly the preview of the selected draft');
 assert.deepEqual(sources(await project()),protectedSources,'Guided drafting preserves the published source baseline');
 await screenshot('review-guide-desktop.png','#review-approval');
 await saved();const beforeReload=await project(),reviewEpoch=await browser(()=>performance.timeOrigin);await cmd('Page.reload');await until(()=>browser(old=>document.readyState==='complete'&&performance.timeOrigin!==old,reviewEpoch),'Review reload');await ready();await until(()=>visible('#pg-field-justification'),'saved proposal worksheet restored');
 assert.deepEqual(await project(),beforeReload,'Reload retains every independently authored proposal type and the complete curriculum project');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText,'The selected proposal reopens with its saved justification');

 stage('Phone layout, keyboard access, legacy links, and source preservation');
 for(const width of [390,320]){
  await viewport(width,844,true);await main('plan');await design('map');await noOverflow('Program map at '+width+'px');
  assert(await browser(()=>[...document.querySelectorAll('#design-view-tabs [data-design-view]')].every(n=>{const r=n.getBoundingClientRect();return n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&r.height>=44;})),'All three Design controls remain visible and tappable on a phone');
  if(width===390)await screenshot('program-map-phone.png','#design-view-tabs');
  await design('outcomes');await noOverflow('Learning guidance at '+width+'px');
  assert(await visible('#lv-course-definition')&&await visible('#lv-program-definition')&&await visible('#lv-course-example')&&await visible('#lv-program-example'),'Course/program explanations remain readable on a phone');
  assert(await browser(()=>document.getElementById('lv-example-subject').getBoundingClientRect().height>=44),'The example selector remains tappable on a phone');
  if(width===390)await screenshot('learning-guidance-phone.png','#lv-outcome-guide');
  await main('reviewers');await noOverflow('Guided Review at '+width+'px');await accessibleInputs('#proposal-guide [data-pg-field]');
  const mobileSectionLayout=await browser(()=> {
   const nav=document.querySelector('#proposal-guide .pg-nav'), links=nav?.querySelector('.pg-nav-links');
   const boxes=[...document.querySelectorAll('#proposal-guide .pg-nav [data-pg-section]')];
   return {columns:getComputedStyle(links).gridTemplateColumns.split(' ').filter(Boolean).length,
    cards:boxes.map(node=>{
     const box=node.getBoundingClientRect(), title=node.querySelector('strong'), count=node.querySelector('small'), number=node.querySelector('.pg-section-number');
     const tr=title.getBoundingClientRect(),cr=count.getBoundingClientRect(),nr=number.getBoundingClientRect();
     return {height:box.height,width:box.width,within:box.left>=0&&box.right<=innerWidth+1,
      titleFont:parseFloat(getComputedStyle(title).fontSize),countFont:parseFloat(getComputedStyle(count).fontSize),
      titleVisible:tr.width>0&&tr.left>=box.left&&tr.right<=box.right+1,
      countBelowTitle:cr.top>=tr.bottom-2,
      numberBesideTitle:nr.right<=tr.left+1};
    })};
  });
  assert.equal(mobileSectionLayout.columns,1,'Phone proposal sections use one readable column at '+width+'px');
  assert(mobileSectionLayout.cards.length>=3&&mobileSectionLayout.cards.every(c=>c.height>=44&&c.within&&c.titleFont>=14&&c.countFont>=12&&c.titleVisible&&c.countBelowTitle&&c.numberBesideTitle),'Phone proposal sections avoid tiny stacked or overlapping labels at '+width+'px: '+JSON.stringify(mobileSectionLayout));
  if(width===390){await screenshot('review-guide-phone.png','#review-approval');await screenshot('review-justification-phone.png','[data-pg-field-block="justification"]');}
 }
 await viewport(1280,960);await saved();const beforeAlias=await project();
 await cmd('Page.navigate',{url:origin+'/#view=mapping'});await ready();await until(()=>visible('#design-outcomes-pane')&&visible('#learning-visual-overview'),'old learning-map link resolves inside Design');
 assert.equal(await browser(()=>document.querySelector('#hub-nav [aria-current="page"]')?.dataset.hub),'plan','An old mapping link retains Design as the primary page');
 assert.deepEqual(await project(),beforeAlias,'Legacy deep-link migration retains the complete saved project');
 assert.deepEqual(sources(await project()),protectedSources);
 assert.equal(await browser(()=>document.querySelectorAll('iframe').length),0,'The redesigned workflow uses one native document');
 assert.deepEqual(await browser(()=>{const ids=new Map();for(const n of document.querySelectorAll('[id]'))ids.set(n.id,(ids.get(n.id)||0)+1);return [...ids].filter(([,count])=>count>1).map(([id])=>id);}),[],'Shared editors and proposal fields have unique control IDs');
 assert.deepEqual(errors,[],'No browser runtime exceptions');assert.deepEqual(missing,[],'No missing local resources');assert.deepEqual(external,[],'The local planning workflow performs no external requests or submissions');
 observations.result='passed';fs.writeFileSync(path.join(artifacts,'observations.json'),JSON.stringify(observations,null,2)+'\n');
 console.log('DESIGN AND REVIEW BROWSER PASS: complete non-Geography program map; separate curriculum and student-pathway membership; retained unused-elective evidence; native outcomes; all proposal processes; linked field guidance; illustrative examples without mutation; independent persisted drafts; explicit program-map transfer without replacing prose; exact reload/source preservation; direct routes and Back; keyboard and phone layout. Screenshots: '+artifacts);
}
run().catch(async error=>{if(failureState)await failureState();console.error(error);if(stderr)console.error(stderr.slice(-1800));process.exitCode=1;}).finally(()=>{try{socket?.close();}catch{}if(child&&!child.killed)child.kill('SIGKILL');server.close();fs.rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
