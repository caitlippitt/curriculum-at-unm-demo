/* Real Chromium smoke and interaction tests. No private fixtures or external browser packages. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const root=process.cwd();
const candidates=[process.env.ATLAS_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
const chrome=candidates.find(p=>fs.existsSync(p));
if(!chrome||typeof WebSocket!=='function'||typeof fetch!=='function'){
 const why=!chrome?'Chromium/Chrome not available':'Node runtime lacks WebSocket/fetch';
 if(process.env.ATLAS_REQUIRE_BROWSER==='1')throw Error(why);
 console.log('BROWSER CHECK NOT RUN: '+why+'. A model-test pass is not a browser-test pass.');
 process.exit(0);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=15000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const x=await fn();if(x)return x;}catch(e){last=e;}await sleep(100);}throw Error('Timed out: '+label+(last?' ('+last.message+')':''));}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-browser-')),downloads=path.join(temp,'downloads'),profile=path.join(temp,'profile');fs.mkdirSync(downloads);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1');let p=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error('Missing');res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(fs.readFileSync(p));}catch{res.writeHead(404);res.end('Not found');}});
let child,socket;
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-default-apps','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 let spawnError;child.on('error',e=>spawnError=e);
 const portFile=path.join(profile,'DevToolsActivePort');
 const port=await until(()=>{if(spawnError)throw spawnError;if(!fs.existsSync(portFile))return null;return Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);},'Chromium debugging port',20000);
 const target=await until(async()=>{const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();return targets.find(t=>t.type==='page');},'page target');
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 let id=0,acceptDialog=true;const pending=new Map(),errors=[],missing=[],external=[],overflow=[];
 function cmd(method,params={}){return new Promise((resolve,reject)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method));},15000);pending.set(n,{resolve,reject,t});socket.send(JSON.stringify({id:n,method,params}));});}
 socket.addEventListener('message',event=>{const m=JSON.parse(String(event.data));if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.t);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}}else if(m.method==='Page.javascriptDialogOpening'){cmd('Page.handleJavaScriptDialog',{accept:acceptDialog}).catch(e=>errors.push(e.message));}else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push(d.exception?.description||d.text);}else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith(origin)&&m.params.response.status>=400){missing.push(m.params.response.url+' '+m.params.response.status);}else if(m.method==='Network.requestWillBeSent'){const u=m.params.request.url;if(/^https?:/.test(u)&&!u.startsWith(origin+'/'))external.push(u);}});
 await cmd('Page.enable');await cmd('Page.bringToFront');await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});await cmd('DOM.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 async function evaluate(expression){const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;}
 async function nav(file){const address=new URL(origin+'/'+file);if(address.pathname!=='/index.html'&&address.pathname!=='/')address.searchParams.set('standalone','1');const url=address.href;await cmd('Page.navigate',{url});await until(()=>evaluate('document.readyState==="complete"&&location.href==='+JSON.stringify(url)),'load '+file);await sleep(100);}
 const click=id=>evaluate('document.getElementById('+JSON.stringify(id)+').click()');
 const set=async(id,value,event='change')=>{assert(await reveal(id),'The field is visible after opening its optional controls: '+id);return evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');if(!e)throw Error("Missing control");e.value='+JSON.stringify(String(value))+';e.dispatchEvent(new Event('+JSON.stringify(event)+',{bubbles:true}));return e.value;})()');};
 const text=id=>evaluate('document.getElementById('+JSON.stringify(id)+').textContent');
 // Compatibility checks explicitly open optional controls before exercising them.
 const reveal=id=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');if(!e)throw Error("Missing control");const ancestors=[];for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==="DETAILS")ancestors.unshift(p);for(const d of ancestors)d.open=true;e.scrollIntoView({block:"center"});return !!e.getClientRects().length;})()');
 const degreeClick=async id=>{assert(await reveal(id),'Degree action is visible after opening its disclosure: '+id);return click(id);};
 const degreeSet=async(id,value,event='change')=>{assert(await reveal(id),'Degree field is visible after opening its disclosure: '+id);return set(id,value,event);};
 const compactDegree=()=>evaluate('(()=>{const ids=["degree-settings","degree-reopen","degree-checks","degree-comparison-details","degree-exports"];return ids.every(id=>{const e=document.getElementById(id);return e?.tagName==="DETAILS"&&!e.open;})&&document.getElementById("degree-add-course")?.getClientRects().length>0&&(!document.getElementById("design-settings")?document.getElementById("degree-program")?.getClientRects().length>0:!document.getElementById("design-settings").open&&!document.getElementById("design-pathway-details").open);})()');
 const openProjectMaterials=()=>evaluate('document.getElementById("project-materials").open=true');
 const openProjectPaste=k=>evaluate('(()=>{document.getElementById("project-materials").open=true;document.getElementById('+JSON.stringify('project-')+'+'+JSON.stringify(k)+'+'+JSON.stringify('-paste')+').closest("details").open=true;})()');
 const openProjectRestorePaste=()=>evaluate('(()=>{document.getElementById("project-reopen").open=true;document.getElementById("project-restore-text").closest("details").open=true;})()');
 const openProjectDetail=()=>evaluate('document.getElementById("project-detail").open=true');
 async function getDownload(file,action){const dest=path.join(downloads,file);if(fs.existsSync(dest))fs.unlinkSync(dest);await action();await until(()=>fs.existsSync(dest)&&fs.statSync(dest).size>0,'download '+file);return fs.readFileSync(dest,'utf8');}
 async function chooseFile(id,filename){
  const {root:doc}=await cmd('DOM.getDocument',{depth:0});
  const {nodeId}=await cmd('DOM.querySelector',{nodeId:doc.nodeId,selector:'#'+id});
  assert(nodeId,'Missing file input '+id);
  await cmd('DOM.setFileInputFiles',{nodeId,files:[filename]});
  assert(await evaluate('document.getElementById('+JSON.stringify(id)+').files.length===1'),'File input did not receive a local file');
 }
 async function focus(id){await cmd('Page.bringToFront');const detail=await evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');return {disabled:e.disabled,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,rects:e.getClientRects().length,focus:document.activeElement.id};})()');console.log('RELEASE: focus target',id,detail);assert(!detail.disabled&&detail.rects>0,'Focus target disabled or hidden: '+id);const {root:doc}=await cmd('DOM.getDocument',{depth:0});const {nodeId}=await cmd('DOM.querySelector',{nodeId:doc.nodeId,selector:'#'+id});assert(nodeId,'Missing focus target '+id);try{await cmd('DOM.focus',{nodeId});}catch(e){throw Error('Focus failed for '+id+': '+e.message+' '+JSON.stringify(detail));}await until(()=>evaluate('document.activeElement.id==='+JSON.stringify(id)),'focus '+id);}
 async function key(name,code){const base={key:name,code:name,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code};await cmd('Input.dispatchKeyEvent',name==='Enter'?{...base,type:'keyDown',text:'\r',unmodifiedText:'\r'}:{...base,type:'rawKeyDown'});await cmd('Input.dispatchKeyEvent',{...base,type:'keyUp'});}
 const pages=['index.html','landscape.html','history.html','requirements.html','unit-profiles.html','design-workbench.html','evidence-guide.html','evidence-note.html','curriculum-map.html','rotation-feasibility.html','degree-design.html','project-review.html','faculty-pilot.html','start-here.html'];
 for(const width of [1280,390]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  for(const file of pages){await nav(file);assert(await evaluate('Boolean(document.querySelector("h1")?.textContent.trim()&&document.getElementById("main-content"))'),file+' missing heading/main');assert(await evaluate('(()=>{const m=document.getElementById("main-content");return !!m.getClientRects().length&&getComputedStyle(m).visibility!=="hidden"&&m.getBoundingClientRect().height>0;})()'),file+' main content is hidden at '+width+'px');const metrics=await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})');if(metrics.scroll>metrics.width+3)overflow.push(file+' at '+width+' px: '+metrics.scroll);const labels=await evaluate('[...document.querySelectorAll("label[for]")].filter(x=>!document.getElementById(x.htmlFor)).map(x=>x.htmlFor)');assert.deepEqual(labels,[],file+' orphan form label');}
 }
 // A phone visitor can reach the visual dashboard immediately, including from a shared link.
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
 await nav('index.html');
 const openingMap=await evaluate('(()=>{const m=document.querySelector("#av-treemap-panel .av-credential-treemap"),r=m?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height,viewport:innerHeight}:null;})()');
 assert(openingMap&&openingMap.width>200&&openingMap.height>100&&openingMap.top<openingMap.viewport-100,'The credential map is visible on the initial phone screen without a separate dashboard action');
 const tileTap=await evaluate('(()=>{const b=Array.from(document.querySelectorAll("#av-treemap-panel .av-tile")).find(b=>b.dataset.homeValue==="Undergraduate degrees");b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height,unobstructed:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})()');
 assert(tileTap.width>=44&&tileTap.height>=44&&tileTap.unobstructed,'The opening map tile has a usable native touch target');
 await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tileTap.x,y:tileTap.y}]});
 await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await until(()=>evaluate('location.hash==="#view=explore"&&!document.getElementById("hub-explore").classList.contains("hidden")'),'phone chart drill-down');
 await evaluate('history.back()');
 await until(()=>evaluate('location.hash===""&&!document.getElementById("hub-home").classList.contains("hidden")'),'Back returns to Home');
 const dashboardInView='(()=>{const d=document.getElementById("dashboard"),p=document.querySelector("#av-treemap-panel .av-tile");if(!d||!p)return false;const r=d.getBoundingClientRect(),t=p.getBoundingClientRect();return location.hash==="#dashboard"&&!document.getElementById("hub-home").classList.contains("hidden")&&r.top>=-2&&r.top<=48&&t.width>0&&t.height>0&&t.top>=0&&t.top<innerHeight;})()';
 await nav('index.html?dashboard-direct-check=1#dashboard');
 await until(()=>evaluate(dashboardInView),'direct dashboard link reveals the first chart');
 const dashboardLoadTime=await evaluate('performance.timeOrigin');await cmd('Page.reload');
 await until(()=>evaluate('document.readyState==="complete"&&document.documentElement.dataset.reviewReady==="true"&&performance.timeOrigin!=='+JSON.stringify(dashboardLoadTime)),'dashboard reload completes');
 await until(()=>evaluate(dashboardInView),'dashboard reload keeps the chart visible');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+3'),'Dashboard entry has no whole-page phone overflow');
 // A script-disabled page still exposes the static homepage and an explanation instead of a blank main.
 await cmd('Emulation.setScriptExecutionDisabled',{value:true});
 try{
  await nav('index.html?static-fallback-check=1#dashboard');
  assert(await evaluate('document.documentElement.dataset.reviewReady!=="true"&&document.querySelectorAll("#homeVisuals .av-tile").length===0'),'Fallback check must run without application scripts');
  assert(await evaluate('(()=>{const m=document.getElementById("main-content"),s=document.getElementById("atlasLoadStatus");return m.getClientRects().length>0&&m.getBoundingClientRect().height>0&&getComputedStyle(m).visibility!=="hidden"&&s.getClientRects().length>0&&getComputedStyle(s).visibility!=="hidden"&&s.textContent.trim().length>0;})()'),'Static homepage and loading help remain visible before readiness');
  assert(await evaluate('(()=>{const a=Array.from(document.querySelectorAll("#hub-home a")).find(a=>a.getAttribute("href")==="landscape.html");return !!a&&a.getClientRects().length>0&&getComputedStyle(a).visibility!=="hidden";})()'),'Static exploration links remain accessible without scripts');
 }finally{await cmd('Emulation.setScriptExecutionDisabled',{value:false});await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});}
 console.log('MOBILE DASHBOARD CHECK: first-screen touch shortcut, direct link, reload, browser Back and script-disabled fallback passed.');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 // The program map is usable as a direct destination, with interpretation separate from course evidence.
 {
  const bs='868266ab8d980aa6',ba='0b8a8b54b09b795d',environment='c4fa4dc688314cb7',statistics='439abc024ac7e88e',planning='adf51193a815d83f';
  const expectedNeighbors=[ba,environment,statistics,planning,'1ca5f04aa9370308','264c85d84fe72f4a'].sort();
  const pcEvaluate=(fn,...args)=>evaluate('('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const pcState=(focusId,selectedId)=>pcEvaluate((f,s)=>{
   const panel=document.getElementById('programConnections'),active=document.querySelectorAll('#pcMap button[aria-pressed="true"]');
   return !!panel&&panel.getBoundingClientRect().height>0&&!document.getElementById('hub-collaboration').classList.contains('hidden')&&document.getElementById('pcProgram').value===f&&active.length===1&&active[0].dataset.pcProgram===s&&!document.getElementById('pcDetail').hidden;
  },focusId,selectedId);
  const pcRoute=(focusId,selectedId)=>pcEvaluate((f,s)=>{const q=new URL(location.href).searchParams;return q.get('connectionsFor')===f&&q.get('connection')===s&&location.hash==='#view=collaboration';},focusId,selectedId);
  const pcClick=id=>pcEvaluate(target=>document.querySelector('#pcMap button[data-pc-program="'+target+'"]').click(),id);
  async function pcDetail(focusId,selectedId){
   const info=await pcEvaluate((f,s)=>{
    const expected=window.AtlasProgramConnections.model.related(f).find(n=>n.program.id===s);
    return {expected,title:document.getElementById('pcDetailTitle').textContent,reason:document.getElementById('pcReason').textContent,compare:document.getElementById('pcCompare').textContent,courses:[...document.querySelectorAll('#pcCourseList li')].map(e=>e.textContent),sources:[...document.querySelectorAll('#pcSources a')].map(a=>({title:a.textContent,url:a.href})),requirements:document.getElementById('pcRequirements').href,campusNavigation:document.getElementById('pcProgram').selectedOptions[0].textContent};
   },focusId,selectedId);
   assert(info.expected,'Selected neighbor has model evidence');
   assert(info.title.includes(info.expected.program.name.replace(/^Bachelor of (?:Science|Arts) in /,'')),'Selected program name appears in the comparison heading');
   assert.equal(info.reason,info.expected.reason);assert.equal(info.compare,info.expected.compare);
   assert.deepEqual(info.courses.sort(),info.expected.shared.slice().sort(),'Course details render exactly the named references, including an empty intersection');
   assert.deepEqual(info.sources,info.expected.sources,'Displayed explanation retains its supporting source links');
   const requirements=new URL(info.requirements);assert.equal(requirements.origin,origin);assert.equal(requirements.pathname,'/index.html');assert.equal(requirements.searchParams.get('program'),selectedId);assert.equal(requirements.hash,'#view=program');
   assert(info.campusNavigation.includes(info.expected.program.campus==='Main + North Campus'?'Albuquerque':info.expected.program.campus),'Program navigation identifies the catalog campus');
   return info;
  }
  await nav('index.html#view=collaboration');
  await until(()=>pcState(bs,ba),'default Geography comparison visible');
  assert.deepEqual(await pcEvaluate(()=>[...document.querySelectorAll('#pcMap button[data-pc-program]')].map(b=>b.dataset.pcProgram).sort()),expectedNeighbors);
  const initial=await pcDetail(bs,ba);assert(/B\.?S\.?/.test(initial.title)&&/B\.?A\.?/.test(initial.title),'The two Geography degrees remain distinguishable in the detail title');
  assert.equal(initial.courses.length,10);
  assert(await pcEvaluate(()=>document.getElementById('pcCourses').tagName==='DETAILS'&&!document.getElementById('pcCourses').open),'Evidence is available without lengthening the initial comparison');
  await pcEvaluate(()=>document.querySelector('#pcCourses summary').click());
  assert(await pcEvaluate(()=>document.getElementById('pcCourses').open&&document.getElementById('pcCourseList').getClientRects().length>0),'Named references can be expanded');
  await until(()=>pcEvaluate(()=>document.querySelectorAll('#pcMap svg path').length===6),'six connection paths drawn');
  const paths=await pcEvaluate(()=>[...document.querySelectorAll('#pcMap svg path')].map(p=>({kind:p.dataset.kind,length:p.getTotalLength(),dash:getComputedStyle(p).strokeDasharray})));
  assert(paths.every(p=>p.length>0&&Number.isFinite(p.length)),'Connection paths have visible finite geometry');
  assert.equal(paths.filter(p=>p.kind==='discipline'&&p.dash!=='none').length,5,'Five disciplinary lines have their own visual treatment');
  assert.equal(paths.filter(p=>p.kind==='course'&&p.dash==='none').length,1,'Verified named-course references use a different line treatment');
  // Activate a native map button with the keyboard, then confirm that Back restores selection.
  const {root:pcDocument}=await cmd('DOM.getDocument',{depth:0});
  const {nodeId:pcKeyboardNode}=await cmd('DOM.querySelector',{nodeId:pcDocument.nodeId,selector:'#pcMap button[data-pc-program="'+environment+'"]'});
  assert(pcKeyboardNode);await cmd('DOM.focus',{nodeId:pcKeyboardNode});await key('Enter',13);
  await until(()=>pcRoute(bs,environment),'keyboard-selected connection has a shareable URL');
  assert(await pcState(bs,environment));const disciplinary=await pcDetail(bs,environment);assert.equal(disciplinary.courses.length,0);
  assert(await pcEvaluate(()=>!document.getElementById('pcCourses').open),'A new comparison starts with its optional evidence closed');
  await pcClick(statistics);await until(()=>pcRoute(bs,statistics),'second connection selected');
  await evaluate('history.back()');await until(async()=>await pcRoute(bs,environment)&&await pcState(bs,environment),'Back restores the prior connection and detail');
  await pcClick(ba);await set('pcProgram',ba);
  await until(async()=>await pcRoute(ba,bs)&&await pcState(ba,bs),'focus-program selector redraws the map and URL');
  assert.deepEqual(await pcEvaluate(()=>[...document.querySelectorAll('#pcMap button[data-pc-program]')].map(b=>b.dataset.pcProgram).sort()),expectedNeighbors.filter(id=>id!==ba).concat(bs).sort());
  await evaluate('history.back()');await until(async()=>await pcRoute(bs,ba)&&await pcState(bs,ba),'Back restores the prior focus program');
  const direct='index.html?connectionsFor='+bs+'&connection='+statistics+'#view=collaboration';
  await nav(direct);await until(()=>pcState(bs,statistics),'direct selected-connection link');await pcDetail(bs,statistics);
  const connectionLoadTime=await evaluate('performance.timeOrigin');await cmd('Page.reload');
  await until(async()=>await evaluate('document.readyState==="complete"&&performance.timeOrigin!=='+JSON.stringify(connectionLoadTime))&&await pcState(bs,statistics),'reload preserves the direct selection');
  // Requirements and the selected program's reciprocal connection stay in the same document.
  await click('pcRequirements');
  await until(()=>evaluate('location.hash==="#view=program"&&new URL(location.href).searchParams.get("program")==="'+statistics+'"&&!document.getElementById("catalog-start").disabled'),'selected connection opens its own program requirements');
  assert((await text('catalog-body')).includes('Bachelor of Science in Statistics'));
  await click('catalog-connections');
  await until(()=>pcEvaluate(id=>document.getElementById('pcProgram')?.value===id&&!document.getElementById('hub-collaboration').classList.contains('hidden'),statistics),'requirements link opens connections for the selected program');
  await evaluate('history.back()');await until(()=>evaluate('location.hash==="#view=program"&&new URL(location.href).searchParams.get("program")==="'+statistics+'"&&!document.getElementById("catalog-start").disabled'),'Back restores selected requirements');
  await evaluate('history.back()');await until(()=>pcState(bs,statistics),'Back from requirements restores the original connection');
  // A phone uses the same map and native controls, without a wide chart or a hover requirement.
  await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
  try{
   await nav('index.html?connectionsFor='+bs+'&connection='+ba+'#view=collaboration');await until(()=>pcState(bs,ba),'phone direct connection map');
   await until(()=>pcEvaluate(()=>document.querySelectorAll('#pcMap svg path').length===6),'phone connection paths drawn');
   const phone=await pcEvaluate(()=>{const map=document.getElementById('pcMap').getBoundingClientRect(),svg=document.querySelector('#pcMap svg').getBoundingClientRect();return {width:innerWidth,scroll:document.documentElement.scrollWidth,mapWidth:map.width,svgWidth:svg.width,svgHeight:svg.height,buttons:[...document.querySelectorAll('#pcMap button[data-pc-program]')].map(b=>{const r=b.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left-map.left,right:r.right-map.left};})};});
   assert(phone.width<=393&&phone.scroll<=phone.width+3,'Connection map has no whole-page horizontal overflow at phone width');
   assert(phone.svgWidth>0&&phone.svgHeight>0&&phone.buttons.length===6,'Map and all six neighbors render on a phone');
   assert(phone.buttons.every(b=>b.width>=44&&b.height>=44&&b.left>=-1&&b.right<=phone.mapWidth+1),'Phone map buttons are large enough to tap and stay within the map');
   const tap=await pcEvaluate(id=>{const b=document.querySelector('#pcMap button[data-pc-program="'+id+'"]');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,unobstructed:b.contains(document.elementFromPoint(x,y))};},planning);
   assert(tap.unobstructed,'Phone connection is reachable by touch');
   await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tap.x,y:tap.y}]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await until(async()=>await pcRoute(bs,planning)&&await pcState(bs,planning),'touch changes connection and direct URL');await pcDetail(bs,planning);
   await evaluate('history.back()');await until(()=>pcState(bs,ba),'phone Back restores the selected degree');
   assert(await pcEvaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Restored phone comparison remains within the viewport');
  }finally{await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});}
  console.log('PROGRAM CONNECTIONS CHECK: six neighbors, distinct evidence lines, keyboard and phone touch selection, exact source/course details, focus selector, direct link/reload/Back and reciprocal requirements navigation passed.');
 }
 await nav('unit-profiles.html');
 assert((await text('up-profile-heading')).includes('Geography & Environmental Studies'));
 assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("#up-metrics .up-metric strong")).map(x=>Number(x.textContent.replace(/,/g,"")))').then(a=>a.slice(0,3)),[7,2,35]);
 assert.equal(await evaluate('document.querySelectorAll("#up-programs .up-program").length'),7);
 assert((await text('up-programs')).includes('Environmental Studies'));
 await set('up-level','Minors');assert.equal(await evaluate('document.querySelectorAll("#up-programs .up-program").length'),2);
 await set('up-level','');await set('up-search','Geographic Information Science','input');assert((await text('up-programs')).includes('Geographic Information Science'));
 await set('up-search','','input');await evaluate('document.querySelector("#up-portfolio .av-tile").click()');assert(await evaluate('Boolean(document.getElementById("up-level").value)'));
 await set('up-code-search','GEOG','input');assert(await evaluate('Boolean(document.querySelector("#up-matrix .up-cell"))'));
 assert(await evaluate('Array.from(document.querySelectorAll("#up-matrix .up-cell")).every(b=>["Program","Concentration"].includes(b.textContent))'),'Course table uses readable labels');
 assert(!(await text('up-matrix')).includes('P = parent record reference'),'No coded course-reference legend');
 await evaluate('document.querySelector("#up-matrix .up-cell").click()');assert(await evaluate('Boolean(document.querySelector("#up-course-evidence a"))'));
 assert(await evaluate('Boolean(document.querySelector("#up-peer-evidence a"))'));assert.equal(await evaluate('document.querySelectorAll("#up-history details").length'),4);
 await set('up-impact-code','GEOG 381L','input');assert((await text('up-impact-results')).includes('programs list this course'));
 await set('course','GEOG 381L','input');assert((await text('impact')).includes('Evidence for GEOG 381L'));
 await set('up-campus','UNM-Gallup');assert.equal(await evaluate('document.getElementById("up-campus").selectedOptions[0].textContent'),'UNM-Gallup');assert.equal(await evaluate('Number(document.querySelector("#up-metrics strong").textContent)'),40);
 assert((await text('up-coverage')).includes('0 of 40'));assert.equal(await evaluate('document.getElementById("up-kind").value'),'campus');
 assert(await evaluate('Boolean(document.querySelector("#up-history svg"))'),'Branch campus inventory history remains available');
 await set('up-kind','group');assert((await text('up-history')).includes('Historical matching is unavailable'));
 assert(await evaluate('!document.querySelector("#up-history svg")'),'Missing catalog IDs must not be plotted as zero history');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+3'),'Branch campus profile reflows on mobile');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 // Open a program from the native profile and return without another workspace or reload.
 await nav('index.html#view=profiles');
 await until(()=>evaluate('document.getElementById("native-profiles").dataset.ready==="true"'),'native academic-unit profile ready');
 await evaluate('(()=>{const s=document.getElementById("up-campus");s.value=window.AtlasProgramDirectory.find(r=>r.id==="868266ab8d980aa6").campus;s.dispatchEvent(new Event("change",{bubbles:true}));})()');await set('up-kind','department');await evaluate('(()=>{const s=document.getElementById("up-scope");s.value=[...s.options].find(o=>o.textContent.startsWith("Geography & Environmental Studies")).value;s.dispatchEvent(new Event("change",{bubbles:true}));})()');
 const profileTime=await evaluate('performance.timeOrigin');
 await evaluate('document.querySelector("#up-programs a[href$=\\"#program=868266ab8d980aa6\\"]").click()');
 await until(()=>evaluate('location.hash==="#view=program"&&new URL(location.href).searchParams.get("program")==="868266ab8d980aa6"&&!document.getElementById("catalog-start").disabled'),'profile opens native program requirements');
 assert((await text('catalog-body')).includes('Bachelor of Science in Geography'));
 assert.equal(await evaluate('performance.timeOrigin'),profileTime);assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 await evaluate('history.back()');await until(()=>evaluate('!document.getElementById("hub-profiles").classList.contains("hidden")'),'Back restores native profile');
 console.log('UNIT PROFILE CHECK: current counts, filters, concentration search, exact evidence, missing-history state, branch-campus mobile layout and native program navigation passed.');
 await nav('index.html');await set('homeCampus','');
 assert(await reveal('av-campus-panel'),'Detailed campus charts remain reachable through the Home disclosure');
 await evaluate('document.querySelector("[data-av-action=tree][data-av-value=level]").click()');
 assert.equal(await evaluate('document.querySelectorAll("#av-treemap-panel .av-tile").length'),5);
 assert.equal(await evaluate('Array.from(document.querySelectorAll("#av-treemap-panel .av-tile")).reduce((n,b)=>n+Number(b.dataset.avCount),0)'),598);
 assert.equal(await evaluate('Array.from(document.querySelectorAll("#av-campus-panel .av-stack button")).reduce((n,b)=>n+Number(b.dataset.avCount),0)'),598);
 assert(await evaluate('document.querySelector("#av-trend-panel svg")&&document.querySelector("#av-path-panel .av-path-root")&&document.querySelector("#av-connections-panel .av-matrix")'));
 await evaluate('document.querySelector("[data-av-action=tree][data-av-value=unit]").click()');
 assert.equal(await evaluate('Array.from(document.querySelectorAll("#av-treemap-panel .av-tile")).reduce((n,b)=>n+Number(b.dataset.avCount),0)'),598);
 await evaluate('document.querySelector("[data-av-action=tree][data-av-value=level]").click()');
 await evaluate('document.querySelector("[data-av-action=campus-mode][data-av-value=percent]").click()');
 assert(await evaluate('Array.from(document.querySelectorAll(".av-stack")).every(s=>Math.abs(Array.from(s.children).reduce((n,b)=>n+parseFloat(b.style.width),0)-100)<.001)'));
 await evaluate('document.querySelector("[data-av-action=campus-mode][data-av-value=count]").click()');
 await evaluate('document.querySelector("[data-av-action=path][data-av-value=dual]").click()');
 assert.equal(await evaluate('document.querySelectorAll("#av-path-panel .av-path-list li").length'),18);
 await evaluate('document.querySelector("[data-av-action=path][data-av-value=shared]").click()');
 assert.equal(await evaluate('document.querySelectorAll("#av-path-panel .av-path-list li").length'),27);
 assert(await evaluate('Array.from(document.querySelectorAll(".av-heat-cell")).some(b=>Number(b.dataset.avCount)>0)'));
 await evaluate('document.querySelector("#hub-nav [data-hub=collaboration]").click()');
 await until(()=>evaluate('!document.getElementById("hub-collaboration").classList.contains("hidden")'),'Collaborate opens the moved matrix');
 await evaluate('Array.from(document.querySelectorAll(".av-heat-cell")).find(b=>Number(b.dataset.avCount)>0).click()');
 assert(await evaluate('document.querySelectorAll(".av-reference-lists a").length>0'));
 await evaluate('document.querySelector("#hub-nav [data-hub=home]").click()');
 await until(()=>evaluate('!document.getElementById("hub-home").classList.contains("hidden")'),'Home returns after matrix exploration');
 await evaluate('Array.from(document.querySelectorAll("#av-treemap-panel .av-tile")).find(b=>b.dataset.homeValue==="Undergraduate degrees").click()');
 await until(()=>evaluate('location.hash==="#view=explore"'),'treemap opens exact degree subset');
 assert.equal(await evaluate('Number(document.querySelector("#publicStats .public-stat strong").textContent.replace(/,/g,""))'),163);
 await nav('index.html');await set('homeCampus','UNM-Los Alamos');
 assert.equal(await evaluate('Array.from(document.querySelectorAll("#av-treemap-panel .av-tile")).reduce((n,b)=>n+Number(b.dataset.avCount),0)'),27);
 await nav('index.html');await set('homeCampus','');
 assert.equal(await evaluate('document.querySelectorAll("#hub-home #homeMetrics,#hub-home #homeSummary,#hub-home #homeChartStatus,#hub-home .atlas-overview-details,#hub-home .atlas-data-note,#hub-home .atlas-support-links").length'),0,'The supplementary counts, data note, status and link row are absent from Home');
 await evaluate('document.querySelector("#av-treemap-panel [data-av-action=tree][data-av-value=level]").click()');
 assert(await evaluate('(()=>{const records=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory).parents,tiles=[...document.querySelectorAll("#av-treemap-panel .av-tile[data-home-key=level]")];return tiles.length===5&&tiles.every(b=>Number(b.dataset.avCount)===records.filter(r=>r.level===b.dataset.homeValue).length);})()'),'Retained credential tiles show the exact parent-record counts');
 for(const campus of ['UNM-Valencia','UNM-Taos']){
  await nav('index.html');await set('homeCampus',campus);
  await evaluate('document.querySelector("#av-treemap-panel [data-av-action=tree][data-av-value=level]").click()');
  const selector='#av-treemap-panel .av-tile[data-home-key="level"]';
  const choice=await evaluate('document.querySelector('+JSON.stringify(selector)+').dataset.homeValue');
  const count=await evaluate('Number(document.querySelector('+JSON.stringify(selector)+').dataset.avCount)');
  await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
  await until(()=>evaluate('location.hash==="#view=explore"'),'credential landscape drill-down '+campus);
  assert.equal(await evaluate('document.getElementById("publicCampus").value'),campus);
  assert.equal(await evaluate('document.getElementById("publicLevel").value'),choice);
  assert.equal(await evaluate('Number(document.querySelector("#publicStats .public-stat strong").textContent.replace(/,/g,""))'),count);
 }
 await nav('index.html');await set('homeCampus','Main + North Campus');await set('hubSearch','Geography','input');await click('hubSearchGo');
 await until(()=>evaluate('location.hash==="#view=explore"'),'dashboard search');
 assert.equal(await evaluate('document.getElementById("publicQ").value'),'Geography');
 assert.equal(await evaluate('document.getElementById("publicCampus").value'),'Main + North Campus');
 assert(await evaluate('document.querySelectorAll("#publicResults .public-record").length>0'));
 await set('publicLevel','Undergraduate degrees');
 const geo=await evaluate('window.AtlasProgramDirectory.find(r=>r.id==="868266ab8d980aa6")');
 assert(geo&&geo.direct&&geo.catalog==='https://catalog.unm.edu/#/programs/rJxaQlQci5');
 assert(await evaluate('[...document.getElementById("publicProgram").options].some(o=>o.value==="868266ab8d980aa6")'),'BS Geography available in scoped selector');
 assert.equal(await set('publicProgram',geo.id),geo.id);
 assert.equal(await evaluate('document.getElementById("publicProgramOpen").getAttribute("href")'),'?program='+geo.id+'#view=program');
 assert.equal(await evaluate('document.getElementById("publicProgramCatalog").getAttribute("href")'),geo.catalog);
 assert(await evaluate('!document.querySelector("[data-compare],#compareView")'),'Comparison must not be a directory action');
 assert(await evaluate('[...document.querySelectorAll("#publicResults .public-record h3 a")].some(a=>a.getAttribute("href")==="?program=868266ab8d980aa6#view=program"&&(!a.target||a.target==="_self"))'),'Program name opens native requirements in the same Atlas tab');
 await nav('index.html');await set('hubSearch','Geographic Information Science','input');await click('hubSearchGo');
 assert(await evaluate('(()=>{const sel=document.getElementById("publicLevel");return ![...sel.options].some(o=>o.value==="Concentrations"||o.value==="Other catalog records")})()'),'Concentrations and frameworks are not credential categories');
 assert(await evaluate('(()=>{const rows=window.AtlasProgramDirectory;const h=window.AtlasProgramHierarchy.build(rows);const p=rows.find(r=>r.name==="Master of Science in Geography");return h.filter({q:"Geographic Information Science"}).some(r=>r.id===p.id)&&[...document.querySelectorAll("#publicProgram optgroup")].some(g=>g.label.includes("Master of Science in Geography")&&[...g.querySelectorAll("option")].some(o=>o.textContent.includes("Geographic Information Science")))})()'),'Concentration search leads to parent and nested option');
 assert(await evaluate('!document.querySelector("#publicLevelBars [data-filter-value=Concentrations]")'),'No peer concentration chart');
 console.log('DASHBOARD CHECK: source counts, campus filters, chart drill-down, program dropdown and requirements-first links passed.');
 // Ordinary workspace bookmarks enter the native application without creating an iframe.
 for(const entry of ['/workspace/','/workspace/index.html']){
  await cmd('Page.navigate',{url:origin+entry});
  await until(()=>evaluate('location.pathname==="/"&&location.hash==="#view=explore"&&window.AtlasShell?.ready===true'),'canonical bare workspace entry '+entry);
  assert(await evaluate('document.querySelectorAll("iframe").length===0&&!document.getElementById("hub-explore").classList.contains("hidden")'),'Bare workspace entry uses the same native directory');
 }
 // Explicit standalone compatibility retains the archived directory and program renderer.
 await nav('workspace/?v=20261212-4');
 await until(()=>evaluate('document.getElementById("frame").contentDocument?.documentElement.dataset.reviewReady==="true"'),'workspace public directory ready');
 await evaluate('document.getElementById("frame").contentWindow.location.hash="#view=workspace"');
 await until(()=>evaluate('!document.getElementById("frame").contentDocument.getElementById("hub-explore").classList.contains("hidden")'),'iframe directory visible');
 // The specialist archive renderer retains direct program routes. Native links are tested above.
 const programClick=id=>evaluate('location.hash="#program="+'+JSON.stringify(id));
 await programClick('868266ab8d980aa6');
 await until(()=>evaluate('location.hash==="#program=868266ab8d980aa6"&&!document.getElementById("selected-program").hidden'),'workspace same-document program navigation');
 assert.equal(await text('selected-title'),'Bachelor of Science in Geography');
 assert.equal(await evaluate('document.getElementById("selected-catalog").href'),'https://catalog.unm.edu/#/programs/rJxaQlQci5');
 assert(await evaluate('document.getElementById("frame").hidden'),'Selected public profile must replace the directory');
 await until(()=>evaluate('document.getElementById("selected-requirements").dataset.state==="ready"'),'public requirements load');
 const publicGeo=await text('selected-requirements');assert(publicGeo.includes('GEOG 1115')&&publicGeo.includes('GEOG 381')&&publicGeo.includes('Degree hours')&&publicGeo.includes('120')&&publicGeo.includes('Minimum major hours')&&publicGeo.includes('34'),'actual program courses and credit summary render');
 assert(await evaluate('document.querySelector("#selected-requirements .requirement-list .requirement-list")!==null'),'nested selection rules visible');
 assert(publicGeo.includes('3 credits')&&publicGeo.includes('1 credit')&&!publicGeo.includes('snapshot')&&!publicGeo.includes('catalog-facing fields'),'Readable credits and uncluttered profile');
 assert(await evaluate('(()=>{const labels=[...document.querySelectorAll("#selected-requirements .requirement-course-credit")];return labels.length>0&&labels.every(x=>/ credits?$/.test(x.textContent));})()'),'Every course credit label is spelled out');
 assert(await evaluate('!document.getElementById("selected-program").textContent.includes("Catalog identities were matched")'),'No methodology statement in program profile');
 assert(await evaluate('document.getElementById("selected-help").hidden'),'No archive instructions on normal public profiles');
 for(const phrase of ['Four upper-division courses from any elective group','One course may be replaced with GEOG 491, GEOG 493, or GEOG 499','Human Geography electives group: Courses numbered in the 360s','Natural Resources electives group: Courses numbered in the 340s','Geographic Information Science electives group: Courses numbered in the 320s','One upper-division course from any one elective group not selected above','Earn at least 86 credits','General Education Program requirements','Maps and GIScience','A minimum of 26 credit hours','Departmental Honors'])assert(publicGeo.includes(phrase),'Complete catalog language: '+phrase);
 assert(!publicGeo.includes('Additional details in the official catalog.'));
 assert(await evaluate('!!document.querySelector("#selected-requirements [data-field=\\"0\\"] strong")&&!!document.querySelector("#selected-requirements [data-field=\\"12\\"] .catalog-bullets")'),'Narrative formatting and full rule bullets rendered');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
 assert(await evaluate('(()=>{const p=document.getElementById("selected-program");return p.scrollWidth<=p.clientWidth+3&&document.documentElement.scrollWidth<=innerWidth+3})()'),'Full program profile reflows on mobile');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});

 await click('selected-back');
 await until(()=>evaluate('document.getElementById("selected-program").hidden&&!document.getElementById("frame").hidden'),'return to public directory');
 await programClick('868266ab8d980aa6');
 await until(()=>evaluate('!document.getElementById("selected-program").hidden'),'repeat program selection');
 await nav('workspace/?v=20261212-4#program=868266ab8d980aa6');
 await until(()=>evaluate('!document.getElementById("selected-program").hidden&&document.getElementById("selected-title").textContent==="Bachelor of Science in Geography"'),'fresh direct program link');
 await until(()=>evaluate('document.getElementById("selected-requirements").dataset.state==="ready"'),'fresh direct program requirements');
 assert((await text('selected-requirements')).includes('GEOG 1115'));
 const branchProgram=await evaluate('window.AtlasProgramDirectory.find(r=>r.campus==="UNM-Gallup"&&r.level==="Undergraduate degrees").id');
 await evaluate('location.hash="#program="+ '+JSON.stringify(branchProgram));
 await until(()=>evaluate('document.getElementById("selected-requirements").dataset.state==="ready"&&document.getElementById("selected-requirements").dataset.program==='+JSON.stringify(branchProgram)),'branch program requirements');
 assert(await evaluate('document.querySelector("#selected-program .catalog-year").textContent.includes("2026–2027 catalog")'));
 await nav('workspace/?v=20261212-4#program=1ca5f04aa9370308');
 await until(()=>evaluate('document.getElementById("selected-requirements").dataset.state==="ready"'),'parent program requirements');
 assert.equal(await evaluate('document.querySelectorAll(".concentration-detail").length'),3);
 await evaluate('document.querySelector(".concentration-detail").open=true');
 await until(()=>evaluate('document.querySelector(".concentration-body").dataset.state==="ready"'),'expanded concentration loads');
 assert(await evaluate('document.querySelector(".concentration-body").textContent.includes("Open concentration profile")'));


 // A sandboxed Blob inherits the workspace shell's CSP: verify the approved bridge actually executes.
 const bridgeSource=fs.readFileSync(root+'/workspace/bridge.js','utf8');
 const bridgeFixture='<!doctype html><html data-workspace-route="index.html" data-workspace-channel="routing-fixture"><body><script>'+bridgeSource+'</script></body></html>';
 await evaluate('(()=>{window.routingFixtureReady=false;window.addEventListener("message",e=>{if(e.source===document.getElementById("frame").contentWindow&&e.origin==="null"&&e.data?.atlasWorkspace==="routing-fixture"&&e.data.type==="ready")window.routingFixtureReady=true;});const frame=document.getElementById("frame");frame.setAttribute("sandbox","allow-scripts");frame.src=URL.createObjectURL(new Blob(['+JSON.stringify(bridgeFixture)+'],{type:"text/html"}));})()');
 await until(()=>evaluate('window.routingFixtureReady===true'),'approved bridge executes inside inherited CSP');
 console.log('WORKSPACE CHECK: same-document program selection, repeat click, direct link and inherited script authorization passed.');
 // Design is one native workspace. Ordinary hub navigation must not discard unsaved edits.
 {
  const hub=view=>evaluate('document.querySelector('+JSON.stringify('#hub-nav [data-hub="'+view+'"]')+').click()');
  const hubVisible=view=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify('hub-'+view)+');return !!e&&!e.classList.contains("hidden")&&e.getBoundingClientRect().height>0;})()');
  const legacyPaths=['design-workbench.html','evidence-note.html','project-review.html','curriculum-map.html','rotation-feasibility.html','degree-design.html','evidence-guide.html','faculty-pilot.html'];
  const visibleWorksheets=view=>evaluate('Array.from(document.querySelectorAll('+JSON.stringify('#hub-'+view+' a[href]')+')).filter(a=>a.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&'+JSON.stringify(legacyPaths)+'.includes(a.getAttribute("href").split(/[?#]/)[0])).map(a=>a.getAttribute("href"))');
  await nav('index.html');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("#hub-nav [data-hub]")).map(b=>b.dataset.hub)'),['home','explore','plan','collaboration','reviewers']);
  assert(await evaluate('document.querySelectorAll(".atlas-home-pathways").length===0&&!document.getElementById("home-more").open'),'Home keeps one primary navigation and its additional landscape tools closed');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("footer button[data-hub],footer a[href]")).map(a=>a.dataset.hub||a.getAttribute("href"))'),['sources'],'One About and help action replaces the footer resource menu');
  assert.equal(await evaluate('document.getElementById("atlas-release").dataset.release'),'20261214-home-cleanup-1','The working interface identifies its release');
  assert(await evaluate('document.getElementById("earlier-atlas-tools").closest("#hub-resources")&&!document.getElementById("earlier-atlas-tools").open'),'Earlier worksheets are grouped in an optional Resources disclosure');
  assert(await evaluate('Array.from(document.querySelectorAll("input[type=file]")).every(e=>e.id==="ap-import-file"||(e.closest("#hub-plan")&&e.closest("#degree-reopen")))'),'File pickers belong to explicit project or legacy degree restore actions');
  await evaluate('AtlasProject.new()');
  await hub('plan');await until(()=>hubVisible('plan'),'native Design workspace opens');
  assert(await evaluate('document.querySelector("#hub-plan #degree-workspace #degree-program")&&!document.querySelector("#degree-workspace iframe")'),'Design renders its editor directly inside the hub');
  assert(await compactDegree(),'Advanced setup, restore, checks, comparison and exports start collapsed');
  assert.deepEqual(await visibleWorksheets('plan'),[],'Design starts with its editor rather than a worksheet menu');
  await reveal('degree-exports');await evaluate('document.getElementById("degree-exports").open=true');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("#degree-exports a[href]")).filter(a=>a.getAttribute("href").startsWith("#view=")&&a.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).map(a=>a.getAttribute("href"))'),['#view=rotation','#view=mapping'],'Advanced planning links become visible only when their disclosure is opened and retain native routes');
  assert.deepEqual(await visibleWorksheets('plan'),[],'Optional files do not send the project into a separate legacy worksheet');
  await evaluate('document.getElementById("degree-exports").open=false');
  assert.deepEqual(await visibleWorksheets('plan'),[],'Closing the advanced disclosure hides its optional links again');
  await reveal('degree-program');await focus('degree-program');await cmd('Input.insertText',{text:'Fictional in-hub revision'});await key('Tab',9);
  await degreeClick('degree-add-course');
  assert.equal(await evaluate('document.activeElement.id'),'c1-code','A new course opens its editor and receives focus');
  await cmd('Input.insertText',{text:'EX 101'});await key('Tab',9);
  await degreeSet('c1-credits',4);await degreeSet('degree-assumptions','Keep this working assumption across navigation.','input');
  await evaluate('document.getElementById("c1-code").closest("details").open=false');
  const before=JSON.parse(await getDownload('atlas-degree-scenario.json',()=>degreeClick('degree-save')));
  assert.equal(before.program,'Fictional in-hub revision');assert.equal(before.courses[0].code,'EX 101');assert.equal(before.courses[0].credits,4);
  const draftRoute=await evaluate('location.href');
  await hub('collaboration');await until(()=>hubVisible('collaboration'),'Collaborate opens without leaving the hub');
  assert(await evaluate('document.getElementById("programConnections").getBoundingClientRect().height>0'),'Connections map remains available');
  assert.deepEqual(await visibleWorksheets('collaboration'),[],'Collaborate presents the connections map without a worksheet menu');
  const initialConnectionRoute=await evaluate('location.href');
  const selectedConnection=await evaluate('(()=>{const button=document.querySelector("#pcMap [data-pc-program][aria-pressed=false]");if(!button)throw Error("No alternate related program is available");const id=button.dataset.pcProgram;button.click();return {id,url:location.href};})()');
  await until(()=>evaluate('new URL(location.href).searchParams.get("connection")==='+JSON.stringify(selectedConnection.id)+'&&document.querySelector("#pcMap [aria-pressed=true]")?.dataset.pcProgram==='+JSON.stringify(selectedConnection.id)),'a related-program selection updates the map and shareable route while the Design draft remains open');
  assert.equal(await evaluate('new URL(document.getElementById("pcRequirements").href).searchParams.get("program")'),selectedConnection.id,'The selected connection opens the matching program requirements');
  await hub('reviewers');await until(()=>hubVisible('reviewers'),'Review opens the project review');
  const reviewRoute=await evaluate('location.href');
  assert(await evaluate('!document.getElementById("review-approval").open'),'The approval aid is optional on arrival');
  await reveal('hub-type');
  assert(await evaluate('document.getElementById("hub-type").closest("#hub-reviewers")&&document.getElementById("hub-path-result").getBoundingClientRect().height>0&&!document.getElementById("hub-navigator")'),'Review contains one native approval-process aid');
  assert.deepEqual(await visibleWorksheets('reviewers'),[],'Opening the approval aid does not introduce a worksheet menu');
  await set('hub-type','newcourse');assert((await text('hub-path-result')).includes('learning outcomes'),'Approval-process controls still respond');
  await hub('plan');await until(()=>hubVisible('plan'),'return to native Design');
  assert.equal(await evaluate('document.getElementById("degree-program").value'),'Fictional in-hub revision');
  assert.equal(await evaluate('document.getElementById("c1-code").value'),'EX 101');assert.equal(await evaluate('document.getElementById("c1-credits").value'),'4');
  assert(await evaluate('document.getElementById("degree-settings").open&&!document.getElementById("c1-code").closest("details").open'),'Open settings and collapsed course editor retain their state');
  const after=JSON.parse(await getDownload('atlas-degree-scenario.json',()=>degreeClick('degree-save')));assert.deepEqual(after,before,'The editable record survives a Design → Collaborate → Review → Design round trip');
  for(const [view,url] of [['reviewers',reviewRoute],['collaboration',selectedConnection.url],['collaboration',initialConnectionRoute],['plan',draftRoute]]){await evaluate('history.back()');await until(async()=>await evaluate('location.href==='+JSON.stringify(url))&&await hubVisible(view),'browser Back restores '+view+' at its exact route');if(url===selectedConnection.url)assert.equal(await evaluate('document.querySelector("#pcMap [aria-pressed=true]")?.dataset.pcProgram'),selectedConnection.id,'Browser Back restores the chosen curricular connection');}
  assert.equal(await evaluate('document.getElementById("degree-assumptions").value'),before.assumptions,'Browser Back also preserves the in-memory working draft');
  await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+3'),'Native Design fits a phone viewport');
  await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await nav('index.html#view=navigator');await until(()=>hubVisible('reviewers'),'existing approval-process link resolves to Review');
  assert(await evaluate('document.querySelector("#hub-nav [data-hub=reviewers]").getAttribute("aria-current")==="page"'),'The legacy route highlights Review');
  await hub('plan');await until(()=>hubVisible('plan'),'Design opens for local saved-file restore');
  assert(await reveal('degree-restore-file'));await chooseFile('degree-restore-file',path.join(downloads,'atlas-degree-scenario.json'));await degreeClick('degree-restore');
  await until(()=>evaluate('document.getElementById("degree-program").value==="Fictional in-hub revision"&&document.getElementById("c1-credits")?.value==="4"'),'native Design reopens the actual saved degree file');
  assert.equal(await evaluate('document.getElementById("degree-assumptions").value'),before.assumptions);
  assert(await evaluate('!document.getElementById("c1-code").closest("details").open'),'Reopened course records return to compact summary rows');
  console.log('SIMPLE HUB CHECK: five destinations, one primary navigation, secondary landscape/approval tools and optional legacy resources, compact native Design, unsaved edit/disclosure survival through a related-program selection, exact browser Back routes, local saved-file restore, phone reflow and approval-process alias passed.');
 }
 await nav('degree-design.html');assert(await compactDegree(),'Standalone degree editor shares the compact initial workspace');await degreeClick('degree-example');await until(()=>evaluate('document.getElementById("degree-program").value==="Fictional degree design"'),'example load');
 assert(await evaluate('Array.from(document.querySelectorAll("[data-degree-disclosure^=\\"course:\\"],[data-degree-disclosure^=\\"group:\\"]")).every(d=>!d.open)'),'Loaded examples show course and requirement summaries before their detailed editors');
 await degreeClick('degree-baseline');await degreeSet('c3-credits',4);assert((await text('degree-changes')).includes('EX 210'));
 const comparison=JSON.parse(await getDownload('atlas-degree-comparison.json',()=>degreeClick('degree-save-comparison')));assert.equal(comparison.baseline.courses[2].credits,3);assert.equal(comparison.proposal.courses[2].credits,4);
 const rotation=JSON.parse(await getDownload('atlas-rotation-starter.json',()=>degreeClick('degree-rotation'))),mapping=JSON.parse(await getDownload('atlas-learning-map-starter.json',()=>degreeClick('degree-map')));
 assert.deepEqual(rotation.degreeContext,comparison.proposal);assert.deepEqual(mapping.degreeContext,comparison.proposal);
 await nav('rotation-feasibility.html');await set('rot-restore-text',JSON.stringify(rotation),'input');await click('rot-restore');assert((await text('rot-degree-context')).includes('Electives to resolve'));
 assert((await text('rot-degree-context')).includes('Prior general education'));
 const rotated=JSON.parse(await getDownload('atlas-rotation-scenario.json',()=>click('rot-save')));assert.deepEqual(rotated.degreeContext,comparison.proposal);
 await nav('curriculum-map.html');await set('map-restore-text',JSON.stringify(mapping),'input');await click('map-restore');assert((await text('map-degree-context')).includes('Electives to resolve'));await click('map-add-outcome');await set('o1-label','Fictional learning outcome','input');await set('map-stage-c1-o1','D');await set('map-artifact-c1-o1','Illustrative portfolio','input');
 const mapped=JSON.parse(await getDownload('curriculum-atlas-map.json',()=>click('map-save')));assert.deepEqual(mapped.degreeContext,comparison.proposal);assert.equal(mapped.cells['c1:o1'].artifact,'Illustrative portfolio');
 await nav('degree-design.html');await degreeSet('degree-restore-text',JSON.stringify(comparison),'input');await degreeClick('degree-restore');assert((await text('degree-changes')).includes('EX 210'));assert.equal(await evaluate('document.getElementById("c3-credits").value'),'4');
 await nav('evidence-note.html');await set('evidence-question','Fictional planning question','input');await click('evidence-preview');assert(await evaluate('document.getElementById("evidence-output").value.includes("Fictional planning question")'));const note=await getDownload('curriculum-atlas-evidence-note.txt',()=>click('evidence-download'));assert(note.includes('Fictional planning question'));
 await nav('design-workbench.html');await set('design-unit','Fictional academic unit','input');await set('session-evidence','Fictional dated source and limitations','input');await set('session-outcome','Fictional outcome and artifact','input');await set('session-pathway','Fictional transfer barrier','input');await set('session-decision','Consult affected unit','input');await set('session-owner','Curriculum coordinator','input');await set('session-date','2027-02-15','input');
 const sessionNote=await getDownload('curriculum-atlas-session-record.md',()=>click('session-download'));assert(sessionNote.includes('Fictional academic unit')&&sessionNote.includes('Fictional transfer barrier')&&sessionNote.includes('2027-02-15'));
 const brief=await getDownload('curriculum-atlas-working-brief.md',()=>click('design-download'));assert(brief.includes('Fictional academic unit')&&brief.includes('Consult affected unit'));
 // A complete discussion summary works without files or technical import steps.
 await nav('project-review.html');
 assert(await evaluate('!document.getElementById("project-materials").open&&document.getElementById("project-detail").hidden'),'Supporting files start optional and collapsed');
 assert(!(await text('project-findings')).includes('No artifact attached'));
 const narrative={title:'Fictional faculty discussion',change:'Explore a methods sequence.\nRetain the existing pathway for comparison.',rationale:'Support clearer progression.\nReview the available evidence together.',decisions:'Decide which alternatives to investigate.',notes:'Ask the curriculum group to discuss options next month.'};
 for(const [k,v] of Object.entries(narrative))await set('project-'+k,v,'input');
 const shortText=await getDownload('atlas-planning-summary.txt',()=>click('project-download'));
 for(const v of Object.values(narrative))assert(shortText.includes(v));
 assert(!shortText.includes('Not attached')&&!shortText.includes('DEGREE DESIGN'),'Discussion export omits absent worksheets');
 const narrativeProject=JSON.parse(await getDownload('atlas-project-review.json',()=>click('project-save')));
 assert.equal(narrativeProject.version,3);assert.deepEqual(narrativeProject.summary,{change:narrative.change,rationale:narrative.rationale,decisions:narrative.decisions});
 assert(Object.values(narrativeProject.artifacts).every(a=>a===null));
 assert(await evaluate('!document.getElementById("project-materials").open'),'Narrative-only workflow never needs imports');
 await nav('project-review.html');await evaluate('document.getElementById("project-reopen").open=true');
 await chooseFile('project-restore-file',path.join(downloads,'atlas-project-review.json'));await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-title").value==="Fictional faculty discussion"'),'narrative project restored');
 for(const [k,v] of Object.entries(narrative))assert.equal(await evaluate('document.getElementById('+JSON.stringify('project-'+k)+').value'),v);
 assert(await evaluate('!document.getElementById("project-materials").open'),'Restoring a summary keeps optional imports closed');
 const malformedProject={...narrativeProject,summary:{...narrativeProject.summary,change:null}};
 await openProjectRestorePaste();await set('project-restore-text',JSON.stringify(malformedProject),'input');await click('project-restore');
 assert((await text('project-message')).includes('Current project unchanged'));
 assert((await text('project-restore-message')).includes('Current project unchanged'),'Restore feedback appears beside the open-project control');
 assert.equal(await evaluate('document.getElementById("project-change").value'),narrative.change);
 console.log('PLANNING SUMMARY CHECK: narrative-only preview/download, multiline v3 save and actual file restore, optional imports and invalid-record preservation passed.');
 await nav('project-review.html');
 await openProjectMaterials();
 await set('project-title','Fictional integrated project','input');
 for(const [key,value] of [['workbench',brief],['evidence',note],['degree',JSON.stringify(comparison)],['mapping',JSON.stringify(mapped)],['rotation',JSON.stringify(rotated)]]){
  await openProjectPaste(key);await set('project-'+key+'-paste',value,'input');await click('project-'+key+'-load');
  await until(()=>evaluate('document.getElementById('+JSON.stringify('project-'+key+'-status')+').textContent.includes("Included")'),'attach '+key);
 }
 assert((await text('project-findings')).includes('5 saved items included'));
 assert((await text('project-findings')).includes('Illustrative portfolio'));
 await set('project-notes','Fictional consultation action','input');
 const bundle=JSON.parse(await getDownload('atlas-project-review.json',()=>click('project-save')));
 assert.deepEqual(bundle.artifacts.degree,comparison);assert.deepEqual(bundle.artifacts.mapping,mapped);assert.deepEqual(bundle.artifacts.rotation,rotated);
 await openProjectDetail();const combinedBrief=await getDownload('atlas-curricular-review-brief.txt',()=>click('project-detail-download'));
 const discussionSummary=await getDownload('atlas-planning-summary.txt',()=>click('project-download'));
 assert(discussionSummary.includes('Fictional integrated project')&&discussionSummary.includes('Fictional consultation action'));
 assert(!discussionSummary.includes('Fictional planning question'),'Default summary does not concatenate source notes');
 for(const v of ['Fictional integrated project','EX 210','Illustrative portfolio','Fictional consultation action','Fictional planning question'])assert(combinedBrief.includes(v),v);
 await set('project-mapping-paste','{"version":999}','input');await click('project-mapping-load');
 assert((await text('project-mapping-message')).includes('Your existing saved work is unchanged'));
 const preserved=JSON.parse(await getDownload('atlas-project-mapping.json',()=>click('project-mapping-save')));assert.deepEqual(preserved,mapped);
 await nav('project-review.html');await openProjectRestorePaste();await set('project-restore-text',JSON.stringify(bundle),'input');await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-title").value==="Fictional integrated project"'),'project restore');
 assert((await text('project-findings')).includes('5 saved items included'));
 await openProjectMaterials();await click('project-mapping-remove');assert((await text('project-findings')).includes('4 saved items included'));
 // Actual local files via Chromium's file input, not just pasted JSON.
 await chooseFile('project-mapping-file',path.join(downloads,'curriculum-atlas-map.json'));
 // Test the file-read pathway independently of synthetic keyboard activation.
 console.log('RELEASE: selected mapping file; button state',await evaluate('(()=>{const e=document.getElementById("project-mapping-load");return {disabled:e.disabled,visible:!!e.getClientRects().length,focused:document.activeElement.id,files:document.getElementById("project-mapping-file").files.length};})()'));
 assert(await evaluate('(()=>{const b=document.getElementById("project-mapping-load");return !b.disabled&&!!b.getClientRects().length;})()'),'Attachment button unexpectedly disabled or hidden');
 await click('project-mapping-load');
 await until(()=>evaluate('document.getElementById("project-mapping-status").textContent.includes("Included")'),'attach map file').catch(async e=>{throw Error(e.message+'; message: '+await text('project-mapping-message')+'; focus: '+await evaluate('document.activeElement.id'));});
 assert((await text('project-findings')).includes('5 saved items included'));
 console.log('RELEASE: valid local mapping file read successfully.');
 const invalidFile=path.join(temp,'invalid-map.json');fs.writeFileSync(invalidFile,'{"version":999}');
 await chooseFile('project-mapping-file',invalidFile);await click('project-mapping-load');
 await until(()=>evaluate('document.getElementById("project-mapping-message").textContent.includes("Your existing saved work is unchanged")'),'invalid file handling');
 const savedMap=JSON.parse(await getDownload('atlas-project-mapping.json',()=>click('project-mapping-save')));assert.deepEqual(savedMap,mapped);
 await evaluate('document.getElementById("project-restore-file").closest("details").open=true');
 await chooseFile('project-restore-file',path.join(downloads,'atlas-project-review.json'));
 await set('project-title','Keep my current title','input');
 acceptDialog=false;
 await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-message").textContent.includes("Restore cancelled")'),'cancel restore');
 assert.equal(await evaluate('document.getElementById("project-title").value'),'Keep my current title');
 acceptDialog=true;
 await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-title").value==="Fictional integrated project"'),'restore selected file');
 assert((await text('project-findings')).includes('5 saved items included'));
 // Accessible control names distinguish attachment groups; check keyboard skip link and removal.
 const ax=await cmd('Accessibility.getFullAXTree');
 const names=ax.nodes.filter(n=>!n.ignored&&n.role?.value==='button').map(n=>n.name?.value);
 assert(names.some(n=>n==='Include this work: Curriculum map'));
 assert(names.some(n=>n==='Save a copy: Curriculum map'));
 assert(names.some(n=>n==='Remove saved work: Curriculum map'));
 console.log('RELEASE: invalid file preserved; file restoration/cancellation and AX names passed.');
 await focus('project-mapping-remove');await key('Enter',13);
 assert.equal(await evaluate('document.activeElement.id'),'project-mapping-load','Focus after removing attachment');
 assert((await text('project-findings')).includes('4 saved items included'));
 await nav('project-review.html');await cmd('Page.bringToFront');await key('Tab',9);
 assert(await evaluate('document.activeElement.classList.contains("skip-link")'),'First focus is skip link');
 await key('Enter',13);
 assert.equal(await evaluate('document.activeElement.id'),'main-content','Skip link focuses main');
 await cmd('Emulation.setDeviceMetricsOverride',{width:320,height:900,deviceScaleFactor:1,mobile:false});
 await nav('project-review.html');
 const narrow=await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})');
 assert(narrow.scroll<=narrow.width+3,'Project review narrow-width overflow: '+narrow.scroll);
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 // Exercise both published fictional pilot files through the actual local-file workflow.
 await nav('faculty-pilot.html');
 assert(await evaluate('document.querySelectorAll("a[download]").length===3'),'Pilot download links');
 for(const name of ['aligned','challenge']){
  const filename='pilot-'+name+'.json';
  await getDownload(filename,()=>evaluate('document.querySelector('+JSON.stringify('a[href="examples/'+filename+'"]')+').click()'));
 }
 await nav('project-review.html');
 for(const name of ['aligned','challenge']){
  await evaluate('document.getElementById("project-restore-file").closest("details").open=true');
  await chooseFile('project-restore-file',path.join(downloads,'pilot-'+name+'.json'));
  await click('project-restore');
  await until(()=>evaluate('document.getElementById("project-title").value.includes('+JSON.stringify(name)+')'),'restore pilot '+name);
  assert((await text('project-findings')).includes('5 saved items included'));
  assert((await text('project-findings')).includes('120 known unique credits'));
  await openProjectDetail();
  const summary=await getDownload('atlas-curricular-review-brief.txt',()=>click('project-detail-download'));
  assert(summary.includes('PILT 310')&&summary.includes('PILT 315'));
  if(name==='challenge'){
   assert(summary.includes('snapshot differs')&&summary.includes('8 projected enrollments')&&summary.includes('Planned timing does not satisfy'));
  }
 }
 console.log('PILOT CHECK: both fictional downloads, file restoration, and combined findings passed.');

 // Editable records are saved, validated, and reopened locally in the original source tools.
 await nav('design-workbench.html');
 await set('design-unit','Fictional curriculum team','input');await set('design-scope','Illustrative program redesign','input');
 await set('stage-diagnose-status','Decision documented');
 await set('stage-diagnose-evidence','Evidence line one\nEvidence line two','input');
 await set('stage-diagnose-decision','Retain an editable decision','input');
 await set('session-outcome','A fictional learning outcome','input');await set('session-date','2027-03-01','input');
 const w=JSON.parse(await getDownload('atlas-design-workbench.json',()=>click('design-record-save')));
 assert.equal(w.records.diagnose.status,'Decision documented');assert.equal(w.session.date,'2027-03-01');
 await nav('design-workbench.html');
 await evaluate('document.getElementById("design-record-file").closest("details").open=true');
 await chooseFile('design-record-file',path.join(downloads,'atlas-design-workbench.json'));await click('design-record-restore');
 await until(()=>evaluate('document.getElementById("design-unit").value==="Fictional curriculum team"'),'workbench restore');
 assert.equal(await evaluate('document.getElementById("stage-diagnose-evidence").value'),'Evidence line one\nEvidence line two');
 assert.equal(await evaluate('document.getElementById("session-date").value'),'2027-03-01');
 assert.equal(await evaluate('document.getElementById("stage-diagnose-status").value'),'Decision documented');
 await set('design-record-text','{"version":999}','input');await click('design-record-restore');
 await until(()=>evaluate('document.getElementById("design-record-message").textContent.includes("Not restored")'),'reject invalid workbench');
 assert.equal(await evaluate('document.getElementById("design-unit").value'),'Fictional curriculum team');
 await nav('evidence-note.html');await set('evidence-question','Fictional evidence question','input');await set('evidence-source','Fictional evidence source','input');await set('evidence-finding','Retain the observed finding','input');
 const e=JSON.parse(await getDownload('atlas-evidence-note.json',()=>click('evidence-record-save')));
 await nav('evidence-note.html');await evaluate('document.getElementById("evidence-record-file").closest("details").open=true');
 await chooseFile('evidence-record-file',path.join(downloads,'atlas-evidence-note.json'));await click('evidence-record-restore');
 await until(()=>evaluate('document.getElementById("evidence-question").value==="Fictional evidence question"'),'evidence restore');
 assert.equal(await evaluate('document.getElementById("evidence-finding").value'),'Retain the observed finding');
 await nav('project-review.html');
 await evaluate('document.getElementById("project-restore-file").closest("details").open=true');
 await chooseFile('project-restore-file',path.join(downloads,'pilot-aligned.json'));await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-title").value.includes("aligned")'),'restore project for typed records');
 await openProjectMaterials();
 for(const [k,filename] of [['workbench','atlas-design-workbench.json'],['evidence','atlas-evidence-note.json']]){
  await chooseFile('project-'+k+'-file',path.join(downloads,filename));await click('project-'+k+'-load');
  await until(()=>evaluate('document.getElementById("project-'+k+'-status").textContent.includes("editable working copy")'),'attach typed '+k);
 }
 await openProjectDetail();const typedBrief=await getDownload('atlas-curricular-review-brief.txt',()=>click('project-detail-download'));
 for(const v of ['Retain an editable decision','Evidence line two','Fictional evidence source','Retain the observed finding'])assert(typedBrief.includes(v),v);
 const editableBundle=JSON.parse(await getDownload('atlas-project-review.json',()=>click('project-save')));
 assert.equal(editableBundle.version,3);assert.deepEqual(editableBundle.artifacts.workbench,w);assert.deepEqual(editableBundle.artifacts.evidence,e);
 assert.equal(Object.values(editableBundle.artifacts).filter(Boolean).length,5);
 await nav('project-review.html');
 await evaluate('document.getElementById("project-restore-file").closest("details").open=true');await chooseFile('project-restore-file',path.join(downloads,'atlas-project-review.json'));await click('project-restore');
 await until(()=>evaluate('document.getElementById("project-workbench-status").textContent.includes("editable working copy")'),'restore full editable project');
 await openProjectMaterials();
 const returnedWork=JSON.parse(await getDownload('atlas-project-workbench.json',()=>click('project-workbench-save')));
 const returnedEvidence=JSON.parse(await getDownload('atlas-project-evidence.json',()=>click('project-evidence-save')));
 assert.deepEqual(returnedWork,w);assert.deepEqual(returnedEvidence,e);
 await nav('design-workbench.html');await evaluate('document.getElementById("design-record-file").closest("details").open=true');await chooseFile('design-record-file',path.join(downloads,'atlas-project-workbench.json'));await click('design-record-restore');
 await until(()=>evaluate('document.getElementById("stage-diagnose-decision").value==="Retain an editable decision"'),'reopen retrieved workbench');
 await set('stage-diagnose-decision','Revised faculty decision','input');
 const revised=JSON.parse(await getDownload('atlas-design-workbench.json',()=>click('design-record-save')));
 assert.equal(revised.records.diagnose.decision,'Revised faculty decision');
 await nav('evidence-note.html');await evaluate('document.getElementById("evidence-record-file").closest("details").open=true');await chooseFile('evidence-record-file',path.join(downloads,'atlas-project-evidence.json'));await click('evidence-record-restore');
 await until(()=>evaluate('document.getElementById("evidence-source").value==="Fictional evidence source"'),'reopen retrieved evidence');
 console.log('FULL WORKFLOW CHECK: all five editable artifacts, local restore and revision, combined brief, project round trip and invalid-record protection passed.');

 console.log('RELEASE CHECK: actual local file selection, invalid file preservation, cancel/restore, accessible attachment names, keyboard focus and 320px project reflow passed.');
 await nav('index.html');await cmd('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9});assert(await evaluate('document.activeElement!==document.body&&document.activeElement!==document.documentElement'),'No first keyboard focus target');
 assert.deepEqual(errors,[],'Browser JavaScript exceptions');assert.deepEqual(missing,[],'Missing local HTTP resources');assert.deepEqual(external,[],'Unexpected page-initiated external requests');
 console.log('BROWSER PASS: 14 pages at desktop and 390px; navigation/back, first keyboard focus, comparison save/restore, context handoffs, learning artifact, evidence, focused session, working brief and integrated project bundle downloads/restore; no runtime exceptions, missing local HTTP resources or external requests.');
 console.log(overflow.length?'BROWSER LAYOUT REVIEW: '+overflow.join('; '):'BROWSER LAYOUT: no initial whole-page overflow at tested widths.');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{try{socket?.close();}catch{}if(child&&!child.killed)child.kill('SIGKILL');server.close();await sleep(100);try{fs.rmSync(temp,{recursive:true,force:true});}catch{}});
