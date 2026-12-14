/* The faculty-facing Program map and guided proposal workflow in a real browser. */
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
 async function reveal(selector){return browser(s=>{const node=document.querySelector(s);if(!node)throw Error('Missing control '+s);const ancestors=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!(node.tagName==='SUMMARY'&&p===node.parentElement))ancestors.unshift(p);for(const item of ancestors)item.open=true;node.scrollIntoView({block:'center',behavior:'instant'});if(!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||node.disabled)throw Error('Unavailable control '+s);return true;},selector);}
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
 assert.deepEqual(await browser(()=>[...document.querySelectorAll('#program-map [data-pm-row]')].map(n=>n.dataset.pmRow).sort()),inventory,'Program map contains every source course, including all unselected candidates');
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
 await click('[data-pm-edit-section="'+section+'"]',true);await set('#pm-section-title','Computational foundations');await click('#pm-save-section',true);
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
 await click('[data-pm-edit-section="'+temporarySection.id+'"]',true);await click('#pm-remove-section',true);
 await until(async()=>(await project()).programMap.sections.length===sectionCount,'removing an empty section returns to the intended template');
 assert.deepEqual((await project()).degree,authoredDegree,'Editing the map template never deletes or duplicates inventory courses');
 await screenshot('program-map-desktop.png','#program-map');

 stage('Learning outcomes use every eligible course independently of one student pathway');
 await browser(()=>document.getElementById('design-tab-map').focus());
 await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39});
 await until(()=>visible('#design-outcomes-pane'),'Arrow Right activates the next Design view');assert.equal(await browser(()=>document.activeElement.id),'design-tab-outcomes','The active tab receives focus after keyboard navigation');
 await until(async()=>await visible('#map-add-outcome')&&await browser(()=>document.querySelector('#native-mapping')?.dataset.ready==='true'),'native learning map ready');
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
 const outcomeRoute=await browser(()=>location.href);assert.equal(new URL(outcomeRoute).searchParams.get('designView'),'outcomes');assert.equal(new URL(outcomeRoute).hash,'#view=plan');
 await design('pathway');const pathwayRoute=await browser(()=>location.href);
 await set('#'+first.id+'-placement','Unplaced','change');await until(async()=>(await project()).degree.courses.find(c=>c.id===first.id).placement==='Unplaced','one course enters the draft pathway');
 await design('outcomes');await until(async()=>(await project()).mapping.degreeContext.courses.find(c=>c.id===first.id).placement==='Unplaced','outcome degree context synchronizes');
 assert.deepEqual((await project()).mapping.courses.map(c=>c.code).sort(),eligible,'Changing the pathway does not remove eligible courses from the learning map');
 assert.equal((await project()).mapping.cells[cellKey].artifact,evidence,'Evidence for an unselected elective survives pathway changes');
 assert.deepEqual(sources(await project()),protectedSources,'Program organization, outcome authorship, and pathway edits preserve the captured source baseline');
 const populated=await project();await saved();const epoch=await browser(()=>performance.timeOrigin);await cmd('Page.reload');await until(()=>browser(old=>document.readyState==='complete'&&performance.timeOrigin!==old,epoch),'reload of direct outcomes route');await ready();await until(()=>visible('#map-add-outcome'),'saved outcome workspace restored');
 assert.equal(await browser(()=>location.href),outcomeRoute,'Reload retains the direct Design outcomes URL');
 assert.deepEqual(await project(),populated,'Reload retains the exact map organization, degree, learning evidence, and source baseline');
 await design('pathway');assert.equal(await browser(()=>location.href),pathwayRoute,'The Student pathway URL is stable');
 await browser(()=>history.back());await until(()=>visible('#design-outcomes-pane'),'Back restores Learning outcomes');
 assert.deepEqual(await project(),populated,'Design Back navigation is read-only');
 await design('map');assert.deepEqual(await browser(()=>[...document.querySelectorAll('#program-map [data-pm-row]')].map(n=>n.dataset.pmRow).sort()),inventory,'Program map retains the full inventory after selection and reload');

 stage('Approval comes first and every proposal type has visible field guidance');
 await main('reviewers');await until(()=>visible('#proposal-guide'),'proposal worksheet ready');
 const reviewOrder=await browser(()=>{const approval=document.getElementById('review-approval'),guide=document.getElementById('proposal-guide'),planning=document.getElementById('review-planning-notes');return {approvalVisible:approval.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),typeVisible:document.getElementById('hub-type').checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),approvalBeforeGuide:!!(approval.compareDocumentPosition(guide)&Node.DOCUMENT_POSITION_FOLLOWING),guideBeforeNotes:!!(guide.compareDocumentPosition(planning)&Node.DOCUMENT_POSITION_FOLLOWING),planningOpen:planning.open};});
 assert.deepEqual(reviewOrder,{approvalVisible:true,typeVisible:true,approvalBeforeGuide:true,guideBeforeNotes:true,planningOpen:false},'Approval and the guided draft lead Review; planning notes follow as an optional disclosure');
 const types=await browser(()=>[...document.getElementById('hub-type').options].filter(o=>o.value&&!o.disabled).map(o=>({value:o.value,label:o.textContent.trim()})));
 assert(types.length>=10,'Every supported approval process is available');observations.proposalTypes=[];
 assert.deepEqual(types.map(t=>t.value),await browser(()=>window.AtlasProposalGuideData.types.map(t=>t.id)),'The single proposal selector exposes every supported guide');
 for(const type of types){
  await set('#hub-type',type.value,'change');await until(()=>browser(()=>document.querySelectorAll('#proposal-guide [data-pg-field]').length>0),'field guide for '+type.label);
  const fields=await browser(()=>[...document.querySelectorAll('#proposal-guide [data-pg-field]')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.dataset.pgField));
  assert(fields.length>=2,type.label+' has useful proposal-specific drafting fields');await accessibleInputs('#proposal-guide [data-pg-field]');
  assert((await browser(()=>document.getElementById('proposal-guide').textContent)).trim().length>400,type.label+' supplies substantive drafting guidance');
  if(type.value==='programchange')assert(!await visible('#hub-level')&&!await visible('#hub-gen')&&await visible('#hub-proglevel'),'Program revisions show their relevant context and hide course-only questions');
  if(type.value==='catalog')assert.deepEqual(await browser(()=>[...document.querySelectorAll('#review-approval select')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.id)),['hub-type'],'An informational catalog edit requires no irrelevant routing dropdowns');
  observations.proposalTypes.push({...type,fields});
 }
 await set('#hub-type','programchange','change');await set('[data-pg-option="program-change-kind"]','concentration','change');
 assert.deepEqual(await browser(()=>[...document.querySelectorAll('#proposal-guide [data-pg-field]')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.dataset.pgField)),['sponsor','affiliation','effective','justification','linked','parent-program','program-title','program-requirements'],'A concentration revision shows its distinct documented fields');
 assert((await browser(()=>document.querySelector('label[for="pg-field-program-title"]').textContent)).includes('Concentration'),'The concentration name uses its applicable label');
 await set('[data-pg-option="program-change-kind"]','program','change');assert(await visible('#pg-field-program-description'),'Switching back restores the degree, minor, or certificate guide');

 stage('Illustrative examples never become faculty answers, and each type keeps its own draft');
 await set('#hub-type','newcourse','change');await until(()=>visible('#pg-field-course-description'),'new course fields shown');
 assert.equal(await browser(()=>document.querySelector('[data-pg-example="justification"] strong')?.textContent),'Example: A new course','The initial justification example matches the selected proposal type');
 assert(!await visible('#pg-field-graduate-expectations'),'Graduate course guidance is conditional');
 await set('[data-pg-option="course-arrangement"]','double','change');await until(()=>visible('#pg-field-graduate-expectations'),'double-numbered course guidance appears');
 const graduateText='Graduate students will evaluate competing approaches and defend an independent analysis using advanced disciplinary literature.';
 await set('#pg-field-graduate-expectations',graduateText);
 await set('[data-pg-option="course-arrangement"]','single','change');assert(!await visible('#pg-field-graduate-expectations'),'Returning to a single course hides the inapplicable guidance');
 await set('[data-pg-option="course-arrangement"]','double','change');
 assert.equal(await browser(()=>document.getElementById('pg-field-graduate-expectations').value),graduateText,'Changing context preserves an authored conditional response for later use');
 const courseText='This course provides a documented bridge between foundational programming and the analysis expected in advanced study.';
 assert(await set('#pg-field-justification',courseText),'Typing a justification preserves the focused text field');
 await set('#pg-field-course-description','Students compare algorithms, analyze tradeoffs, and communicate the assumptions behind a computational solution.');
 const beforeExamples=await project(),exampleSelector='[data-pg-example-next="justification"]';
 assert(await visible(exampleSelector),'A single consistent control reveals another justification example');
 const examples=[];
 for(let i=0;i<3;i++){examples.push(await browser(()=>[...document.querySelectorAll('.pg-example')].map(n=>n.textContent.trim()).join('\n')));await click(exampleSelector,true);}
 assert(new Set(examples).size>=2,'The justification offers multiple distinct illustrative examples');
 assert.deepEqual(await project(),beforeExamples,'Browsing examples does not insert draft text or change saved faculty work');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText);
 await set('#hub-type','programchange','change');await until(()=>visible('#pg-field-justification'),'program revision guide shown');
 const programText='The revision makes the relationship between foundational study, advanced requirements, and electives explicit while preserving documented catalog requirements.';
 assert(await set('#pg-field-justification',programText),'Typing in a second proposal type preserves focus');
 const originalRequirements='Keep these faculty notes while preparing the final catalog requirements.';
 await set('#pg-field-program-requirements',originalRequirements);await click('#pg-use-program-map',true);
 const requirementsWithMap=await browser(()=>document.getElementById('pg-field-program-requirements').value);
 assert(requirementsWithMap.startsWith(originalRequirements+'\n\n')&&requirementsWithMap.includes('Computational foundations')&&requirementsWithMap.includes(first.code),'The explicit map transfer appends the actual program structure and preserves existing faculty prose');
 const transferred=await project();await click('#pg-use-program-map',true);assert.deepEqual(await project(),transferred,'Repeating the map action does not duplicate the same program summary');
 await set('#hub-type','newcourse','change');await until(()=>visible('#pg-field-course-description'),'course proposal restored');
 assert.equal(await browser(()=>document.getElementById('pg-field-justification').value),courseText,'Returning to New course restores its exact draft');
 assert.equal(await browser(()=>document.querySelector('[data-pg-option="course-arrangement"]').value),'double','Each proposal restores its own context choices');
 assert.equal(await browser(()=>document.getElementById('pg-field-graduate-expectations').value),graduateText,'Its conditional response is retained alongside the context');
 assert.equal((await project()).review.proposal.drafts.programchange.fields.justification,programText,'The program revision is retained independently');
 await screenshot('review-justification-desktop.png','[data-pg-field-block="justification"]');
 await click('#pg-preview-toggle',true);await until(()=>visible('#pg-preview'),'proposal preview visible');
 const preview=await browser(()=>window.AtlasProposalGuideApp.previewText());assert(preview.includes(courseText),'Preview includes the actual faculty-authored justification');assert(!preview.includes(programText),'Preview includes only the chosen proposal type');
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
  await main('reviewers');await noOverflow('Guided Review at '+width+'px');await accessibleInputs('#proposal-guide [data-pg-field]');
  if(width===390){await screenshot('review-guide-phone.png','#review-approval');await screenshot('review-justification-phone.png','[data-pg-field-block="justification"]');}
 }
 await viewport(1280,960);await saved();const beforeAlias=await project();
 await cmd('Page.navigate',{url:origin+'/#view=mapping'});await ready();await until(()=>visible('#design-outcomes-pane')&&visible('#map-add-outcome'),'old learning-map link resolves inside Design');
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
