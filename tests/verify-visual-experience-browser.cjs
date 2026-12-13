/* Hosted visual acceptance: actual rendered views, native navigation and project preservation. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const chrome=[process.env.ATLAS_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean).find(p=>fs.existsSync(p));
if(!chrome||typeof WebSocket!=='function'||typeof fetch!=='function'){
 const why=!chrome?'Chromium/Chrome not available':'Node runtime lacks WebSocket/fetch';
 if(process.env.ATLAS_REQUIRE_BROWSER==='1')throw Error('Visual browser gate required: '+why);
 console.log('VISUAL BROWSER CHECK NOT RUN: '+why+'. Model checks do not verify visual presentation.');
 process.exit(0);
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label,ms=20000){
 const end=Date.now()+ms;let last;
 while(Date.now()<end){try{const result=await fn();if(result)return result;}catch(error){last=error;}await sleep(80);}
 throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-visual-browser-'));
const profile=path.join(temp,'profile'),downloads=path.join(temp,'downloads'),artifacts=path.join(os.tmpdir(),'atlas-visual-experience');
fs.mkdirSync(profile,{recursive:true});fs.mkdirSync(downloads);fs.mkdirSync(artifacts,{recursive:true});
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
let child,socket,stderr='',captureFailure,inspectFailure,diagnostics;
const observations={};
function stage(name){observations.stage=name;console.log('VISUAL:',name);}
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 let serial=0;const pending=new Map(),errors=[],missing=[],external=[];diagnostics={errors,missing,external};
 function cmd(method,params={}){
  if(!socket||socket.readyState!==1)return Promise.reject(Error('Chromium is not connected: '+method));
  return new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 }
 const portFile=path.join(profile,'DevToolsActivePort');
 child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-default-apps','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
 child.stderr.on('data',chunk=>stderr=(stderr+chunk.toString()).slice(-6000));let spawnError;child.on('error',error=>spawnError=error);
 const port=await until(()=>{if(spawnError)throw spawnError;if(child.exitCode!==null||child.signalCode!==null)throw Error('Chromium exited: '+stderr);return fs.existsSync(portFile)&&Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);},'Chromium debugging port');
 const target=await until(async()=>{const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();return targets.find(t=>t.type==='page');},'page target');
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 socket.addEventListener('message',event=>{
  const message=JSON.parse(String(event.data));
  if(message.id){const request=pending.get(message.id);if(request){clearTimeout(request.timer);pending.delete(message.id);if(message.error)request.reject(Error(message.error.message));else request.resolve(message.result);}}
  else if(message.method==='Page.javascriptDialogOpening')cmd('Page.handleJavaScriptDialog',{accept:true}).catch(error=>errors.push(error.message));
  else if(message.method==='Runtime.exceptionThrown'){const detail=message.params.exceptionDetails;errors.push(detail.exception?.description||detail.text);}
  else if(message.method==='Network.responseReceived'&&message.params.response.url.startsWith(origin)&&message.params.response.status>=400)missing.push(message.params.response.url+' '+message.params.response.status);
  else if(message.method==='Network.requestWillBeSent'){const url=message.params.request.url;if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))external.push(url);}
 });
 socket.addEventListener('close',()=>{for(const [id,request] of pending){clearTimeout(request.timer);request.reject(Error('Chromium connection closed'));pending.delete(id);}});
 for(const method of ['Page.enable','DOM.enable','Runtime.enable','Network.enable'])await cmd(method);
 await cmd('Page.bringToFront');await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});
 await cmd('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 async function evaluate(expression){const response=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(response.exceptionDetails)throw Error(response.exceptionDetails.exception?.description||response.exceptionDetails.text);return response.result?.value;}
 const browser=(fn,...args)=>evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const project=()=>evaluate('window.AtlasProject.get()');
 const visible=id=>browser(key=>{const node=document.getElementById(key);return !!node&&node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true});},id);
 const text=selector=>browser(s=>document.querySelector(s)?.textContent||'',selector);
 async function stable(){await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');}
 async function viewport(width,height,mobile=false){await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await stable();}
 async function ready(){await until(()=>evaluate('document.readyState==="complete"&&window.AtlasShell?.ready===true&&!!window.AtlasProject'),'native Atlas shell ready',30000);await stable();}
 async function reveal(selector){
  return browser(s=>{const node=document.querySelector(s);if(!node)throw Error('Missing control '+s);const ancestors=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')ancestors.unshift(p);for(const d of ancestors)d.open=true;node.scrollIntoView({block:'center',behavior:'instant'});if(!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||node.disabled)throw Error('Control is unavailable: '+s);return true;},selector);
 }
 async function click(selector,keyboard=false){
  observations.lastAction={type:keyboard?'keyboard Enter':'click',selector};
  await reveal(selector);
  if(!keyboard)return browser(s=>document.querySelector(s).click(),selector);
  assert(await browser(s=>{const node=document.querySelector(s);node.focus();return document.activeElement===node;},selector),'Keyboard focus reaches '+selector);
  observations.keyboardTarget=await browser(()=>{const n=document.activeElement;return {tag:n.tagName,id:n.id,className:n.className,label:(n.getAttribute('aria-label')||n.textContent||'').trim().slice(0,240)};});
  // Native Enter needs its carriage-return text to generate the button's keypress/default activation.
  await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
  await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
 }
 async function set(id,value,type='input'){
  observations.lastAction={type,id};
  await reveal('#'+id);return browser((key,next,event)=>{const node=document.getElementById(key);node.focus();node.value=String(next);if(node.value!==String(next))throw Error('Control rejected value: '+key);node.dispatchEvent(new Event(event,{bubbles:true}));return document.activeElement===node;},id,value,type);
 }
 async function main(view){
  const selector='#hub-nav button[data-hub="'+view+'"]';
  if(!await browser(s=>document.querySelector(s)?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),selector))await click('#mobileNav');
  await click(selector);await until(()=>visible('hub-'+view),'primary view '+view);await stable();
 }
 async function saved(){await until(()=>evaluate('window.AtlasProject.status().state==="saved"&&!window.AtlasProject.status().dirty'),'project autosave');}
 async function top(){await browser(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));await stable();}
 async function screenshot(name,selector=null){
  await stable();const options={format:'png',fromSurface:true,captureBeyondViewport:false};
  if(selector){
   const clip=await browser(s=>{const node=document.querySelector(s);if(!node)throw Error('Missing screenshot region '+s);const r=node.getBoundingClientRect();return {x:0,y:Math.max(0,Math.floor(r.top+scrollY)-12),width:innerWidth,height:Math.min(1600,Math.ceil(r.height)+24),scale:1};},selector);
   Object.assign(options,{captureBeyondViewport:true,clip});
  }
  const result=await cmd('Page.captureScreenshot',options);fs.writeFileSync(path.join(artifacts,name),Buffer.from(result.data,'base64'));
 }
 captureFailure=()=>screenshot('failure.png');
 inspectFailure=()=>browser(()=>{const n=document.activeElement;return {url:location.href,focused:{tag:n?.tagName,id:n?.id,className:n?.className,text:(n?.textContent||'').trim().slice(0,240)},visibleViews:[...document.querySelectorAll('.hub-view')].filter(v=>v.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(v=>v.id),scrollY};});
 async function geometry(){return browser(()=>{const n=document.querySelector('#av-treemap-panel .av-treemap'),r=n?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollY,documentWidth:document.documentElement.scrollWidth,graphic:r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height,visible:n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})}:null};});}
 async function noOverflow(label){const dims=await browser(()=>({content:document.documentElement.scrollWidth,viewport:innerWidth}));assert(dims.content<=dims.viewport+2,label+' has no whole-page horizontal overflow: '+JSON.stringify(dims));}
 const essential=p=>({id:p.id,programId:p.programId,concentrationId:p.concentrationId,catalogEdition:p.catalogEdition,degree:p.degree,baseline:p.baseline,sourceBasis:p.sourceBasis,sourceSnapshot:p.sourceSnapshot});

 // A fresh CI-only browser profile opens Home with real public data. Capture before assertions.
 stage('Opening landscape on desktop and phone');
 await viewport(1280,900);await cmd('Page.navigate',{url:origin+'/index.html'});await ready();
 await until(()=>browser(()=>document.querySelectorAll('#av-treemap-panel .av-tile').length>0&&document.querySelectorAll('#homeConnectionMap a.atlas-preview-node').length>0),'homepage landscape and connection preview');
 assert.equal((await project()).baseline,null,'The fresh test profile has no authored baseline');
 await top();await screenshot('home-desktop.png');observations.homeDesktop=await geometry();
 await viewport(390,844,true);await top();await screenshot('home-mobile.png');observations.homeMobile=await geometry();
 fs.writeFileSync(path.join(artifacts,'layout-observations.json'),JSON.stringify(observations,null,2)+'\n');
 for(const name of ['homeDesktop','homeMobile']){const g=observations[name];
  assert.equal(g.scrollY,0,name+' opens at the top');
  assert(g.graphic?.visible&&g.graphic.width>200&&g.graphic.height>100,name+' contains the rendered map');
  assert(g.graphic.top<g.height-100&&g.graphic.bottom>100,name+' makes at least100px of the first chart visible without scrolling: '+JSON.stringify(g));
  assert(g.documentWidth<=g.width+2,name+' has no whole-page horizontal overflow: '+JSON.stringify(g));
 }
 for(const id of ['av-treemap-panel','av-campus-panel','av-trend-panel','av-path-panel','av-connections-panel'])assert((await text('#'+id)).trim().length>40,'Data visual is populated: '+id);
 await click('#openDashboard',true);await until(()=>browser(()=>document.activeElement.id==='dashboard'),'legacy dashboard link retains keyboard destination');
 assert(await visible('hub-home'),'The dashboard link remains inside Home');
 await viewport(1280,900);await top();

 // A keyboard-selected map tile opens its actual directory, within this document.
 stage('Keyboard navigation from a map tile');
 const epoch=await evaluate('performance.timeOrigin');
 const tile=await browser(()=>{const b=document.querySelector('#av-treemap-panel .av-tile[data-home-key="level"]');return {key:b.dataset.homeKey,value:b.dataset.homeValue};});
 await click('#av-treemap-panel .av-tile[data-home-key="level"]',true);await until(()=>visible('hub-workspace'),'treemap opens the directory');
 assert.equal(await browser(()=>document.getElementById('publicLevel').value),tile.value,'The directory carries the selected credential category');
 assert.equal(await evaluate('performance.timeOrigin'),epoch,'The tile opens a native view');

 // Use the existing fictional example UI; no test-authored content is written to the live site.
 stage('Authored Design pathway and visual-to-editor interaction');
 await main('plan');await click('#degree-example');
 await until(async()=>!!(await project()).sourceBasis?.example&&!!(await project()).degree?.courses.length,'fictional degree example');await saved();
 const example=await project(),course=example.degree.courses.find(c=>c.code==='EX 210'),unplaced=example.degree.courses.find(c=>c.kind==='Credit block'&&c.placement==='Unplaced');
 assert(course&&unplaced,'The example supplies a placed course and unresolved elective block');
 await until(()=>browser(()=>document.querySelectorAll('#degree-visual-overview .pv-term').length===4),'four authored terms appear');
 assert((await text('#degree-visual-overview .pv-tray-prior')).includes('EX 101'),'Prior credit is shown separately');
 assert((await text('#degree-visual-overview .pv-tray-unplaced')).includes(unplaced.title),'Unplaced selections are visible');
 await click('#degree-visual-overview .pv-candidates > summary');
 assert((await text('#degree-visual-overview .pv-candidates')).includes('EX 330'),'Unselected candidates remain inspectable');
 await click('#degree-baseline');await until(async()=>!!(await project()).baseline,'comparison baseline captured');await saved();
 const originalBaseline=(await project()).baseline;
 const baselineKnown=originalBaseline.courses.filter(c=>c.placement!=='Not selected'&&c.credits!==null).reduce((n,c)=>n+c.credits,0);
 const newCredits=course.credits+1;
 assert(await set(course.id+'-credits',newCredits),'Typing a numeric edit retains focus');
 assert(await set(unplaced.id+'-credits',''),'Typing an unknown credit value retains focus');
 const expectedKnown=baselineKnown+1-unplaced.credits;
 await until(async()=>{const p=await project();return p.degree.courses.find(c=>c.id===course.id).credits===newCredits&&p.degree.courses.find(c=>c.id===unplaced.id).credits===null;},'actual field edits reach the project');
 await until(async()=>Number((await text('#degree-visual-overview .pv-credit-number strong')).replace(/,/g,''))===expectedKnown,'visual credit total updates from actual edits');
 assert(/unknown/i.test(await text('#degree-visual-overview .pv-tray-unplaced')),'Unknown credit values remain explicit');
 assert.deepEqual((await project()).baseline,originalBaseline,'Visual updates preserve the captured baseline');
 await screenshot('design-desktop.png','#degree-visual-overview');await noOverflow('Desktop Design');
 await viewport(390,844,true);await screenshot('design-mobile.png','#degree-visual-overview');await noOverflow('Phone Design');
 await viewport(1280,900);
 const beforeChip=essential(await project());
 await click('#degree-visual-overview .pv-course[data-pv-edit="'+course.id+'-placement"]',true);
 await until(()=>browser(id=>document.activeElement.id===id,course.id+'-placement'),'course card focuses the existing editable placement');
 assert.deepEqual(essential(await project()),beforeChip,'Opening a course from the diagram does not edit the project');

 stage('Review baseline, draft and recorded-work visuals');
 await main('reviewers');
 await until(async()=>Number((await text('#review-visual-overview .pv-proposal strong')).replace(/,/g,''))===expectedKnown,'Review displays the current draft');
 assert.equal(Number((await text('#review-visual-overview .pv-baseline strong')).replace(/,/g,'')),baselineKnown,'Review retains the original baseline total');
 assert(/1 unknown/.test(await text('#review-visual-overview .pv-proposal small')),'Review does not display an unknown credit value as known zero');
 assert.equal(await browser(()=>document.querySelectorAll('#review-visual-overview .pv-journey button[data-pv-view]').length),7,'The project journey exposes seven connected records');
 await set('review-consultations','Discuss the fictional methods sequence with the participating faculty.');
 await set('review-change','Compare the entered methods credits and unresolved elective block.');
 await until(async()=>/Consultation notes recorded/.test(await text('#review-visual-overview .pv-journey'))&&/Review notes recorded/.test(await text('#review-visual-overview .pv-journey')),'journey reflects recorded notes');
 const changed=await browser(()=>[...document.querySelectorAll('#review-visual-overview .pv-change-count')].find(n=>n.querySelector('span')?.textContent==='Changed')?.querySelector('strong')?.textContent);
 assert(Number(changed)>=2,'The comparison reports actual edited fields');
 await screenshot('review-desktop.png','#review-visual-overview');await noOverflow('Desktop Review');
 await viewport(390,844,true);await screenshot('review-mobile.png','#review-visual-overview');await noOverflow('Phone Review');await viewport(1280,900);

 // A recorded-work route uses the existing Design view, retaining the authored scenario.
 const reviewState=essential(await project());await click('#review-visual-overview button[data-pv-view="plan"]',true);await until(()=>visible('hub-plan'),'project journey opens Design');
 assert.deepEqual(essential(await project()),reviewState,'The connected-work diagram is read-only');

 // Home previews, supporting visual links and actual requirements keep the project intact.
 stage('Native visual routes preserve the working project');
 await main('home');await set('homeConnectionProgram','868266ab8d980aa6','change');await stable();
 const protectedProject=essential(await project());
 await screenshot('home-connections-desktop.png','#home-program-preview');
 const link=await browser(()=>document.querySelector('#homeConnectionMap a.atlas-preview-node').href),targetUrl=new URL(link),focusId=targetUrl.searchParams.get('connectionsFor'),relatedId=targetUrl.searchParams.get('connection');
 assert(focusId&&relatedId,'A preview link identifies the starting and related programs');
 await click('#homeConnectionMap a.atlas-preview-node',true);await until(()=>visible('hub-collaboration'),'preview opens Collaborate');
 await until(()=>browser(id=>document.getElementById('pcProgram').value===id,focusId),'Collaborate retains the preview focus');
 assert.deepEqual(essential(await project()),protectedProject,'Connection exploration retains the active baseline and draft');
 await click('#pcRequirements');await until(()=>visible('hub-program'),'connection opens native requirements');
 await until(()=>browser(id=>new URL(location.href).searchParams.get('program')===id,relatedId),'related requirements identity');
 assert.deepEqual(essential(await project()),protectedProject,'Reading related requirements does not replace the draft');
 await main('home');await click('#homeConnectionRequirements');await until(()=>visible('hub-program'),'homepage published requirements action');
 assert.deepEqual(essential(await project()),protectedProject,'Homepage requirement preview preserves the project');
 for(const [selector,view] of [['#av-trend-panel a[href*="history"]','history'],['#av-path-panel .av-path-list a','program'],['.atlas-overview-footer a[href*="landscape"]','landscape'],['.atlas-academic-unit-home a','profiles'],['#av-connections-panel a.av-link','profiles']]){
  await main('home');await click(selector);await until(()=>visible('hub-'+view),'visual link opens '+view);assert.deepEqual(essential(await project()),protectedProject,'Exploring '+view+' preserves authored work');
 }
 assert.equal(await evaluate('performance.timeOrigin'),epoch,'All visual routes remain in one native document');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0,'Visual routes introduce no nested workspace');
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();assert.equal(targets.filter(t=>t.type==='page').length,1,'Visual navigation opens no additional browser tab');

 stage('Restore project-derived visuals after reload');
 await main('reviewers');await saved();const persisted=await project();
 await cmd('Page.reload');await until(()=>evaluate('performance.timeOrigin!=='+JSON.stringify(epoch)),'document reload');await ready();
 await until(async()=>Number((await text('#review-visual-overview .pv-proposal strong')).replace(/,/g,''))===expectedKnown,'restored project redraws the visual comparison');
 assert.deepEqual(await project(),persisted,'The visuals restore independently from saved project state');
 assert.deepEqual((await project()).baseline,originalBaseline,'The baseline is unchanged after visual navigation and reload');

 // Check the real published starting state as well as the illustrative authored pathway.
 // Starting it must first download a complete backup of the earlier fictional project.
 stage('Actual Geography published starter and candidate-first visual');
 await main('home');await set('homeConnectionProgram','868266ab8d980aa6','change');await click('#homeConnectionRequirements');
 await until(()=>visible('hub-program'),'actual Geography requirements');
 await until(()=>browser(()=>new URL(location.href).searchParams.get('program')==='868266ab8d980aa6'&&!document.getElementById('catalog-start').disabled),'Geography source ready to use');
 await saved();const beforeStarter=await project(),backupFile=path.join(downloads,'atlas-project-before-new-baseline.json');
 await click('#catalog-start');
 await until(()=>fs.existsSync(backupFile)&&fs.statSync(backupFile).size>0&&!fs.existsSync(backupFile+'.crdownload'),'complete backup before published starter');
 assert.deepEqual(JSON.parse(fs.readFileSync(backupFile,'utf8')),beforeStarter,'Replacing the fictional project retains its complete portable backup');
 await until(async()=>{const p=await project();return p.id!==beforeStarter.id&&p.programId==='868266ab8d980aa6'&&!!p.baseline&&!!p.degree;},'new current Geography project');
 await until(()=>browser(()=>!!document.querySelector('#degree-visual-overview .pv-starter-overview')),'published starter gets its own useful initial visual');
 const geography=await project(),starter=essential(geography);
 assert.equal(geography.catalogEdition,'2026–2027');assert.equal(geography.degree.totalMin,120);
 assert.equal(geography.degree.courses.length,10,'The current Geography source supplies ten named candidates');
 assert(geography.degree.courses.every(c=>c.placement==='Not selected'),'Catalog candidates are not silently selected into the degree');
 await screenshot('design-geography-desktop.png','#degree-visual-overview');await noOverflow('Actual Geography starter on desktop');
 await viewport(390,844,true);await screenshot('design-geography-mobile.png','#degree-visual-overview');await noOverflow('Actual Geography starter on phone');
 assert.equal((await text('#degree-visual-overview .pv-starter-minimum > strong')).trim(),'120','The published degree minimum is shown separately');
 assert(/degree-credit minimum/i.test(await text('#degree-visual-overview .pv-starter-minimum')),'The120-credit value is labeled as a minimum, not selected credits');
 assert.equal((await text('#degree-visual-overview .pv-starter-count > strong')).trim(),'10','The initial visual identifies the candidate count');
 const shownCandidates=await browser(()=>[...document.querySelectorAll('#degree-visual-overview .pv-starter-candidates .pv-course')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(n=>n.querySelector('.pv-course-title')?.textContent));
 assert.equal(shownCandidates.length,10,'All ten Geography candidates are available without opening a disclosure');
 assert.deepEqual(shownCandidates.slice().sort(),geography.degree.courses.map(c=>c.code).sort(),'The visible candidate cards match the actual published source');
 assert(/No draft selections or term placements yet/i.test(await text('#degree-visual-overview')),'The starter describes its unselected state clearly');
 assert.equal(await browser(()=>document.querySelectorAll('#degree-visual-overview .pv-term .pv-course').length),0,'The starter invents no term placement');
 assert(!/EX\s+\d/.test(await text('#degree-visual-overview')),'The published starter contains no fictional example courses');
 assert.deepEqual(essential(await project()),starter,'Opening desktop and phone starter visuals does not alter the project');
 await saved();await viewport(1280,900);
 assert.deepEqual(errors,[],'Browser runtime exceptions');assert.deepEqual(missing,[],'Missing local resources');assert.deepEqual(external,[],'Unexpected page-initiated external requests');
 observations.result='passed';observations.screenshots=fs.readdirSync(artifacts).filter(name=>name.endsWith('.png'));
 fs.writeFileSync(path.join(artifacts,'layout-observations.json'),JSON.stringify(observations,null,2)+'\n');
 console.log('VISUAL BROWSER PASS: visible opening landscape on desktop/phone; keyboard tile and connection navigation; all five data modules; project-derived Design and Review; unknown/unplaced/unselected records; baseline preservation; same-tab native links; save/reload; actual Geography candidate-first starter with portable backup. Screenshots: '+artifacts);
}
run().catch(async error=>{
 console.error(error);observations.result='failed';observations.error=error.message;observations.diagnostics=diagnostics;
 try{observations.failureState=await inspectFailure?.();}catch{}
 fs.writeFileSync(path.join(artifacts,'layout-observations.json'),JSON.stringify(observations,null,2)+'\n');
 try{await captureFailure?.();}catch{}if(diagnostics)console.error('Atlas visual diagnostics: '+JSON.stringify(diagnostics));if(stderr)console.error('Chromium diagnostics: '+stderr);process.exitCode=1;
}).finally(async()=>{
 try{socket?.close();}catch{}if(child&&!child.killed)child.kill('SIGKILL');server.close();await sleep(100);try{fs.rmSync(temp,{recursive:true,force:true});}catch{}
});
