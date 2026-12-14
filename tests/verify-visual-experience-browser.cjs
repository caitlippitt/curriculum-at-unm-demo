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
let injectedRotationFailures=0;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  if(url.pathname==='/rotation-feasibility.html'&&injectedRotationFailures===0){injectedRotationFailures++;res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});res.end('Intentional first-load failure for the retry regression.');return;}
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
 let serial=0;const pending=new Map(),errors=[],missing=[],external=[],expectedFailures=[];diagnostics={errors,missing,external,expectedFailures};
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
  else if(message.method==='Network.responseReceived'&&message.params.response.url.startsWith(origin)&&message.params.response.status>=400){const r=message.params.response;if(r.status===503&&new URL(r.url).pathname==='/rotation-feasibility.html'&&expectedFailures.length===0)expectedFailures.push(r.url+' '+r.status);else missing.push(r.url+' '+r.status);}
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
  return browser(s=>{const node=document.querySelector(s);if(!node)throw Error('Missing control '+s);if(node.closest('#native-mapping')&&node.id.startsWith('map-')&&window.AtlasLearningEditor)window.AtlasLearningEditor.open(node.id,{focus:false});if(node.closest('#degree-workspace')&&!node.closest('#degree-workspace').checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&window.AtlasDesignWorkspace)window.AtlasDesignWorkspace.show('pathway');const ancestors=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!(node.tagName==='SUMMARY'&&p===node.parentElement))ancestors.unshift(p);for(const d of ancestors)d.open=true;node.scrollIntoView({block:'center',behavior:'instant'});if(!node.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||node.disabled)throw Error('Control is unavailable: '+s);return true;},selector);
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
 async function main(view,keyboard=false){
  const selector='#hub-nav button[data-hub="'+view+'"]';
  if(!await browser(s=>document.querySelector(s)?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),selector))await click('#mobileNav');
  await click(selector,keyboard);await until(()=>visible('hub-'+view),'primary view '+view);await stable();
 }
 async function design(view,keyboard=false){
  await click('#design-view-tabs [data-design-view="'+view+'"]',keyboard);
  await until(()=>visible('design-'+view+'-pane'),'Design '+view+' view');await stable();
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
 async function geometry(){return browser(()=>{const n=document.querySelector('#av-treemap-panel .av-credential-treemap'),r=n?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollY,documentWidth:document.documentElement.scrollWidth,graphic:r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height,visible:n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})}:null};});}
 async function credentialGeometry(){return browser(()=>{
  const chart=document.querySelector('#av-treemap-panel .av-credential-treemap'),box=n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
  if(!chart)throw Error('The credential treemap is unavailable');
  const tiles=[...chart.querySelectorAll('button[data-home-key="level"]')].map(tile=>{
   const words=[];
   for(const label of [...tile.children].filter(n=>['STRONG','SPAN','SMALL'].includes(n.tagName)&&n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))){
    const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);let node;
    while(node=walker.nextNode())for(const match of node.textContent.matchAll(/\S+/g)){const range=document.createRange();range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);words.push({text:match[0],rects:[...range.getClientRects()].filter(r=>r.width&&r.height).map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom}))});}
   }
   return {category:tile.dataset.homeValue,count:Number(tile.dataset.avCount),bounds:box(tile),words};
  });
  return {width:innerWidth,chart:box(chart),tiles};
 });}
 async function noOverflow(label){const dims=await browser(()=>({content:document.documentElement.scrollWidth,viewport:innerWidth}));assert(dims.content<=dims.viewport+2,label+' has no whole-page horizontal overflow: '+JSON.stringify(dims));}
 async function boundedRoster(label,keyboard=false){
  const info=await browser(()=>{const region=document.getElementById('av-organization-roster'),hint=document.getElementById('av-org-roster-hint'),tiles=[...region.querySelectorAll('.av-org-tile')];return {count:tiles.length,height:region.getBoundingClientRect().height,clientHeight:region.clientHeight,scrollHeight:region.scrollHeight,overflow:getComputedStyle(region).overflowY,role:region.getAttribute('role'),tabIndex:region.tabIndex,describedBy:region.getAttribute('aria-describedby'),hint:hint?.textContent||'',lastId:tiles.at(-1)?.dataset.avNode};});
  assert(info.count>6,label+' exercises a complete large roster');assert(info.height<=450&&info.scrollHeight>info.clientHeight,label+' stays bounded while retaining the complete roster');assert.equal(info.overflow,'auto');assert.equal(info.role,'region');assert.equal(info.tabIndex,0);assert.equal(info.describedBy,'av-org-roster-hint');assert(info.hint.includes(String(info.count))&&/scroll vertically/i.test(info.hint),'The scroll cue states the complete roster count and direction');
  if(keyboard){
   await reveal('#av-organization-roster');await browser(()=>document.querySelector('#av-organization-roster .av-org-tile').focus());
   for(let i=1;i<info.count;i++){await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9});}
   await stable();const focus=await browser(()=>{const region=document.getElementById('av-organization-roster'),r=region.getBoundingClientRect(),node=document.activeElement,b=node.getBoundingClientRect();return {id:node.dataset.avNode,scrollTop:region.scrollTop,visible:b.top>=r.top-1&&b.bottom<=r.bottom+1};});
   assert.equal(focus.id,info.lastId,'Native Tab navigation reaches the final roster tile');assert(focus.scrollTop>0&&focus.visible,'Native keyboard focus scrolls the last tile fully into view');info.lastTileFocus=focus;
   await screenshot('collaborate-roster-last-tile-mobile.png','#av-organization-roster');
   await browser(()=>{const region=document.getElementById('av-organization-roster');region.scrollTop=0;region.focus();});await stable();
  }
  return info;
 }
 const essential=p=>({id:p.id,programId:p.programId,concentrationId:p.concentrationId,catalogEdition:p.catalogEdition,degree:p.degree,baseline:p.baseline,sourceBasis:p.sourceBasis,sourceSnapshot:p.sourceSnapshot});

 // Inspect default choices before any compatibility helper opens optional tools.
 stage('Five coherent primary views from a clean canonical entry');
 await viewport(1280,900);await cmd('Page.navigate',{url:origin+'/'});await ready();
 await until(()=>browser(()=>document.querySelectorAll('#av-treemap-panel .av-tile[data-home-key="level"]').length===5),'the opening credential landscape');
 assert.equal((await project()).baseline,null,'The fresh test profile has no authored baseline');
 const beforeDefaults=essential(await project()),primaryViews=[['home','Home'],['explore','Explore'],['plan','Design'],['collaboration','Collaborate'],['reviewers','Review']];
 const defaultDetails={home:['home-more'],explore:['explore-filters','explore-more'],plan:['design-tools','design-settings','design-pathway-details','degree-exports'],collaboration:[],reviewers:['review-recorded-work','review-planning-notes']};
 observations.primaryViews={};
 for(const [width,height,mobile,size] of [[1280,900,false,'desktop'],[390,844,true,'mobile']]){
  await viewport(width,height,mobile);let headingStyle;
  for(const [view,label] of primaryViews){
   await main(view,true);await top();await screenshot('primary-'+view+'-'+size+'.png');
   const state=await browser((name,details)=>{
    const shown=n=>!!n&&n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}),host=document.getElementById('hub-'+name),h=host.querySelector('.atlas-view-heading h1'),font=h&&getComputedStyle(h);
    const projectPanel=document.getElementById('atlas-project-controls'),projectFooter=projectPanel?.parentElement,activeContent=name==='plan'?host.querySelector('.design-view-pane:not([hidden])'):name==='reviewers'?document.getElementById('review-planning-notes'):null;
    return {simple:document.body.classList.contains('atlas-simple'),views:[...document.querySelectorAll('.hub-view')].filter(shown).map(n=>n.id),headings:[...document.querySelectorAll('h1')].filter(shown).map(n=>n.textContent.trim()),heading:h?.textContent.trim(),headingStyle:font&&[font.fontFamily,font.fontSize,font.fontWeight],focused:document.activeElement.id,title:document.title,nav:[...document.querySelectorAll('#hub-nav button[data-hub]')].map(n=>({view:n.dataset.hub,label:n.textContent.trim(),visible:shown(n),height:n.getBoundingClientRect().height,current:n.getAttribute('aria-current')})),details:details.map(id=>({id,exists:!!document.getElementById(id),open:document.getElementById(id)?.open})),release:{data:document.getElementById('atlas-release')?.dataset.release,meta:document.querySelector('meta[name="atlas-release"]')?.content,text:document.getElementById('atlas-release')?.textContent},notice:document.getElementById('ap-message').textContent,projectPanel:{count:document.querySelectorAll('#atlas-project-controls').length,visible:shown(projectPanel),view:projectPanel?.closest('.hub-view')?.id,footer:projectFooter?.id,last:projectFooter===projectFooter?.parentElement?.lastElementChild,afterContent:activeContent?projectPanel.getBoundingClientRect().top>=activeContent.getBoundingClientRect().bottom-1:null},options:document.querySelector('.atlas-project-options')?.open,exportVisible:shown(document.getElementById('ap-export')),fields:Object.fromEntries(['publicQ','publicCampus','publicLevel','degree-program','review-change','hub-type','homeConnectionProgram'].map(id=>[id,shown(document.getElementById(id))]))};
   },view,defaultDetails[view]);
   observations.primaryViews[view+'-'+size]=state;
   assert(state.simple,'The simplified shell is active');assert.deepEqual(state.views,['hub-'+view],'Only the selected primary view is visible');
   assert.deepEqual(state.headings,[label],'The visible page has one clear heading');assert.equal(state.heading,label);assert.equal(state.focused,'hub-'+view+'-heading','Native navigation focuses the matching page heading');
   assert.deepEqual(state.nav.map(n=>[n.view,n.label]),primaryViews,'All five primary choices have stable names and order');
   assert(state.nav.every(n=>n.visible&&n.height>=44),'All five primary controls are visible and tappable at '+width+'px');
   assert.deepEqual(state.nav.filter(n=>n.current==='page').map(n=>n.view),[view],'The current primary navigation agrees with the page');
   if(headingStyle)assert.deepEqual(state.headingStyle,headingStyle,'Primary headings share typography at '+width+'px');else headingStyle=state.headingStyle;
   if(view!=='home')assert(state.title.startsWith(label+' |'),'The document title agrees with the current view');
   assert(state.details.every(d=>d.exists&&d.open===false),'Optional choices start closed in '+label+': '+JSON.stringify(state.details));
   assert.deepEqual(state.release,{data:'20261214-public-administration-8',meta:'20261214-public-administration-8',text:'Interface updated December 14, 2026'},'The visible release and document metadata agree');
   const projectView=view==='plan'||view==='reviewers';
   assert.deepEqual(state.projectPanel,{count:1,visible:projectView,view:view==='reviewers'?'hub-reviewers':'hub-plan',footer:view==='reviewers'?'review-project-footer':'design-project-footer',last:true,afterContent:projectView?true:null},'One set of project controls follows the content at the bottom of Design or Review');
   assert.equal(state.notice,'');assert.equal(state.options,false);assert.equal(state.exportVisible,projectView,'The complete project download is directly available at the bottom of Design and Review');
   if(view==='home')assert.equal(state.fields.homeConnectionProgram,false,'Detailed course exploration starts inside More of the curricular landscape');
   if(view==='explore')assert(state.fields.publicQ&&state.fields.publicCampus&&!state.fields.publicLevel,'Explore starts with search and campus, with secondary filters closed');
   if(view==='plan')assert.equal(state.fields['degree-program'],false,'Program settings are secondary to the working curriculum');
   if(view==='reviewers')assert(!state.fields['review-change']&&state.fields['hub-type'],'Review starts with approval guidance and keeps planning notes in an optional section');
   await noOverflow(label+' default '+size);
  }
 }
 assert.deepEqual(essential(await project()),beforeDefaults,'The default five-view journey preserves the source and working degree');
 await main('home',true);await viewport(1280,900);
 stage('Opening landscape on desktop and phone');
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
 await cmd('Page.navigate',{url:origin+'/#dashboard'});await ready();
 await until(()=>browser(()=>location.hash==='#dashboard'&&document.activeElement.id==='dashboard'),'the legacy dashboard deep link retains its focus destination');
 assert(await visible('hub-home'),'The legacy dashboard deep link remains inside Home');
 await viewport(1280,900);await top();

 // Every current academic portfolio is visible, with a consistent credential breakdown.
 stage('Complete academic-portfolio composition and exact profile drill-down');
 await click('#av-treemap-panel [data-av-action="tree"][data-av-value="unit"]',true);
 await until(()=>browser(()=>document.querySelectorAll('#homePortfolio .av-portfolio-row').length>0),'Academic area opens the complete portfolio alternative');
 const epoch=await evaluate('performance.timeOrigin'),beforePortfolio=await project();
 const portfolioEvidence=await browser(()=>{
  const campus=document.getElementById('homeCampus').value,parents=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory).parents.filter(r=>!campus||r.campus===campus),groups=new Map();
  for(const r of parents){const key=JSON.stringify([r.campus,r.unit]);if(!groups.has(key))groups.set(key,{key,count:0,parts:{}});const g=groups.get(key);g.count++;g.parts[r.level]=(g.parts[r.level]||0)+1;}
  const shown=[...document.querySelectorAll('#homePortfolio .av-portfolio-row')].map(row=>({key:JSON.stringify([row.dataset.profileCampus,row.dataset.profileGroup]),count:Number(row.dataset.avCount),parts:Object.fromEntries([...row.querySelectorAll('[data-av-category]')].map(n=>[n.dataset.avCategory,Number(n.dataset.avCount)]))}));
  return {expected:[...groups.values()].sort((a,b)=>a.key.localeCompare(b.key)),shown:shown.sort((a,b)=>a.key.localeCompare(b.key)),total:parents.length};
 });
 assert.equal(portfolioEvidence.total,459,'The opening portfolio scope is Albuquerque');
 assert.deepEqual(portfolioEvidence.shown,portfolioEvidence.expected,'All displayed academic portfolios and credential segments match their current source records');
 await screenshot('home-portfolios-desktop.png','#av-treemap-panel');await noOverflow('Desktop academic portfolios');
 await viewport(390,844,true);await screenshot('home-portfolios-mobile.png','#av-treemap-panel');await noOverflow('Phone academic portfolios');await viewport(1280,900);
 const chosenPortfolio=await browser(()=>{const row=document.querySelector('#homePortfolio .av-portfolio-row');return {campus:row.dataset.profileCampus,group:row.dataset.profileGroup};});
 await click('#homePortfolio .av-portfolio-row',true);await until(()=>visible('hub-profiles'),'academic portfolio opens native profiles');
 await until(()=>browser(scope=>document.getElementById('up-campus')?.value===scope.campus&&document.getElementById('up-kind')?.value==='group'&&document.querySelector('#up-profile-heading h3')?.textContent===scope.group,chosenPortfolio),'the exact campus and academic group reach the profile');
 await until(()=>browser(()=>!!document.querySelector('#up-scope-navigation button[data-up-child-scope][data-up-scope-kind="department"]')),'the selected academic group exposes its recorded departments');
 const childScope=await browser(()=>{const b=document.querySelector('#up-scope-navigation button[data-up-child-scope][data-up-scope-kind="department"]');return {key:b.dataset.upChildScope,name:b.dataset.upScopeName,count:Number(b.dataset.upCount)};});
 await click('#up-scope-navigation button[data-up-child-scope][data-up-scope-kind="department"]',true);
 await until(()=>browser(child=>document.getElementById('up-kind')?.value==='department'&&document.getElementById('up-scope')?.value===child.key&&document.getElementById('up-current-heading')?.textContent===child.name&&document.activeElement.id==='up-current-heading',childScope),'the recorded department opens and receives heading focus');
 assert.equal(await browser(()=>document.getElementById('up-campus').value),chosenPortfolio.campus,'Department drill-down retains the selected campus');
 assert(childScope.count>0,'The department card identifies a nonempty published portfolio');
 await click('#up-scope-navigation button[data-up-parent-scope]',true);
 await until(()=>browser(scope=>document.getElementById('up-kind')?.value==='group'&&document.getElementById('up-current-heading')?.textContent===scope.group&&document.activeElement.id==='up-current-heading',chosenPortfolio),'the parent action returns to the exact academic group');
 assert.deepEqual(await project(),beforePortfolio,'Portfolio exploration does not choose or edit a working curriculum');
 assert.equal(await evaluate('performance.timeOrigin'),epoch,'Portfolio drill-down stays in the native document');
 await main('home');

 // A keyboard-selected map tile opens its actual directory, within this document.
 stage('Keyboard navigation from a map tile');
 await click('#av-treemap-panel [data-av-action="tree"][data-av-value="level"]',true);
 await until(()=>browser(()=>document.querySelectorAll('#av-treemap-panel .av-tile[data-home-key="level"]').length===5),'the alternate credential treemap retains all five categories');
 // The uploaded phone reference exposed a word split that whole-page overflow checks cannot detect.
 stage('Readable proportional credential tiles at desktop and two phone widths');
 observations.credentialLayouts={};
 for(const [width,height,mobile,name] of [[1280,900,false,'desktop'],[390,844,true,'390'],[320,740,true,'320']]){
  await viewport(width,height,mobile);await stable();await screenshot('home-credentials-'+name+'.png','#av-treemap-panel');
  const geometry=await credentialGeometry();observations.credentialLayouts[name]=geometry;
  assert.equal(geometry.tiles.length,5,'All credential tiles remain available at '+width+'px');
  const total=geometry.tiles.reduce((n,t)=>n+t.count,0),area=geometry.tiles.reduce((n,t)=>n+t.bounds.width*t.bounds.height,0);
  assert.equal(total,459,'The responsive credential display retains the current scope at '+width+'px');
  for(const tile of geometry.tiles){
   assert(tile.bounds.width>0&&tile.bounds.height>0,'Each credential has a visible rectangle at '+width+'px');
   assert(Math.abs(tile.bounds.width*tile.bounds.height/area-tile.count/total)<.002,'Rendered tile area stays proportional for '+tile.category+' at '+width+'px');
   assert(tile.bounds.left>=geometry.chart.left-1&&tile.bounds.right<=geometry.chart.right+1&&tile.bounds.top>=geometry.chart.top-1&&tile.bounds.bottom<=geometry.chart.bottom+1,'The '+tile.category+' tile remains inside its chart at '+width+'px');
   for(const word of tile.words){
    assert(word.rects.length>0,'Visible tile text has a rendered rectangle: '+word.text);
    assert(Math.max(...word.rects.map(r=>r.top))-Math.min(...word.rects.map(r=>r.top))<=1.5,'The word '+JSON.stringify(word.text)+' is not split across lines in '+tile.category+' at '+width+'px');
    assert(word.rects.every(r=>r.left>=tile.bounds.left-1&&r.right<=tile.bounds.right+1&&r.top>=tile.bounds.top-1&&r.bottom<=tile.bounds.bottom+1),'The complete word '+JSON.stringify(word.text)+' fits inside '+tile.category+' at '+width+'px');
   }
  }
  const certificate=geometry.tiles.find(t=>t.category==='Certificates');assert(certificate.words.some(w=>w.text==='Certificates'),'The full Certificates label remains visible at '+width+'px');
  await noOverflow('Credential treemap at '+width+'px');
 }
 await viewport(1280,900);
 stage('Keyboard navigation from a credential tile');
 const tile=await browser(()=>{const b=document.querySelector('#av-treemap-panel .av-tile[data-home-key="level"]');return {key:b.dataset.homeKey,value:b.dataset.homeValue};});
 await click('#av-treemap-panel .av-tile[data-home-key="level"]',true);await until(()=>visible('hub-explore'),'treemap opens Explore directly');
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
 await reveal('#review-visual-overview');
 await until(async()=>Number((await text('#review-visual-overview .pv-proposal strong')).replace(/,/g,''))===expectedKnown,'Review displays the current draft');
 assert.equal(Number((await text('#review-visual-overview .pv-baseline strong')).replace(/,/g,'')),baselineKnown,'Review retains the original baseline total');
 assert(/1 unknown/.test(await text('#review-visual-overview .pv-proposal small')),'Review does not display an unknown credit value as known zero');
 assert.equal(await browser(()=>document.getElementById('review-recorded-work').open),false,'Recorded planning work is secondary to the comparison');
 await click('#review-recorded-work > summary',true);
 assert.equal(await browser(()=>[...document.querySelectorAll('#review-visual-overview .pv-journey button[data-pv-view]')].filter(n=>n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})).length),7,'Opening Recorded planning work exposes all seven connected records');
 await set('review-consultations','Discuss the fictional methods sequence with the participating faculty.');
 await set('review-change','Compare the entered methods credits and unresolved elective block.');
 await until(async()=>/Consultation notes recorded/.test(await text('#review-visual-overview .pv-journey'))&&/Review notes recorded/.test(await text('#review-visual-overview .pv-journey')),'journey reflects recorded notes');
 const changed=await browser(()=>[...document.querySelectorAll('#review-visual-overview .pv-change-count')].find(n=>n.querySelector('span')?.textContent==='Changed')?.querySelector('strong')?.textContent);
 assert(Number(changed)>=2,'The comparison reports actual edited fields');
 await screenshot('review-desktop.png','#review-visual-overview');await noOverflow('Desktop Review');
 await viewport(390,844,true);await screenshot('review-mobile.png','#review-visual-overview');await noOverflow('Phone Review');await viewport(1280,900);

 // A recorded-work route uses the existing Design view, retaining the authored scenario.
 const reviewState=essential(await project());await click('#review-recorded-work button[data-pv-view="plan"]',true);await until(()=>visible('hub-plan'),'project journey opens Design');
 assert.deepEqual(essential(await project()),reviewState,'The connected-work diagram is read-only');

 // Author learning evidence through the existing worksheet, then follow the visual back to it.
 stage('Learning evidence: stages, role filters, missing artifacts and exact editor focus');
 const beforeLearning=essential(await project());
 await design('outcomes',true);
 await until(()=>visible('design-outcomes-pane'),'Design opens native learning alignment in the same workspace');
 await until(()=>browser(()=>document.querySelector('#native-mapping[data-ready="true"]')&&document.querySelector('#learning-visual-overview .lv-empty')),'learning starter has no invented outcome links');
 assert.deepEqual(essential(await project()),beforeLearning,'Connecting eligible degree courses to learning preserves source and degree');
 const mapCourses=(await project()).mapping.courses;
 assert(mapCourses.length>=5,'The example supplies eligible courses for a meaningful learning map');
 const [introduced,reinforced,demonstrated,missingArtifact,unmappedCourse]=mapCourses;
 await click('#learning-visual-overview [data-lv-section="map-add-outcome"]',true);
 await until(()=>browser(()=>document.activeElement.id==='map-add-outcome'),'empty learning visual focuses the outcome editor');
 await click('#map-add-outcome');await until(async()=>(await project()).mapping.outcomes.length===1,'first authored learning outcome');
 const inquiry=(await project()).mapping.outcomes[0];
 await set('map-'+inquiry.id+'-label','Investigate a geographic question');
 await set('map-'+inquiry.id+'-statement','Frame a question, select evidence, and defend an interpretation in a faculty-authored learning map.');
 await click('#map-add-outcome');await until(async()=>(await project()).mapping.outcomes.length===2,'second authored learning outcome');
 const communication=(await project()).mapping.outcomes[1];
 await set('map-'+communication.id+'-label','Communicate findings');
 const learningRows=[[introduced,'Required','I'],[reinforced,'Undecided','R'],[demonstrated,'Choice or elective','D'],[missingArtifact,'Required','D']];
 for(const [row,role,stageValue] of learningRows){await set('map-'+row.id+'-role',role,'change');await set('map-stage-'+row.id+'-'+inquiry.id,stageValue,'change');}
 await set('lv-outcome-select',inquiry.id,'change');
 await until(()=>browser(id=>document.querySelector('#learning-visual-overview .lv-lane[data-lv-stage="D"] .lv-course-card[data-lv-course="'+id+'"]'),demonstrated.id),'recorded demonstrate relationship appears');
 const artifactField='map-artifact-'+demonstrated.id+'-'+inquiry.id;
 const beforeArtifactLink=await project();
 await click('#learning-visual-overview .lv-artifact-action[data-lv-section="'+artifactField+'"]',true);
 await until(()=>browser(id=>document.activeElement.id===id,artifactField),'demonstration action focuses its exact existing artifact editor');
 assert(await browser(id=>document.getElementById(id).tabIndex>=0,artifactField),'The focused artifact editor remains in the keyboard tab order');
 assert.deepEqual(await project(),beforeArtifactLink,'Opening demonstration evidence does not author or alter the map');
 await set(artifactField,'Fictional field investigation portfolio');
 await until(async()=>/Fictional field investigation portfolio/.test(await text('#learning-visual-overview')),'authored assessment artifact appears in the visual');
 for(const [row,,stageValue] of learningRows)assert(await browser((id,s)=>!!document.querySelector('#learning-visual-overview .lv-lane[data-lv-stage="'+s+'"] .lv-course-card[data-lv-course="'+id+'"]'),row.id,stageValue),'The visual places '+row.code+' in its entered learning stage');
 assert((await text('#learning-visual-overview .lv-unmapped')).includes(unmappedCourse.code),'An unmapped course stays explicitly unmapped');
 assert(/missing|not recorded|add.*artifact|no.*artifact/i.test(await text('#learning-visual-overview .lv-course-card[data-lv-course="'+missingArtifact.id+'"]')),'A Demonstrate relationship without an artifact stays visibly unresolved');
 const beforeRoleFilter=await project();
 await click('#learning-visual-overview button[data-lv-mode="required"]',true);
 await until(()=>browser(id=>!document.querySelector('#learning-visual-overview .lv-lane .lv-course-card[data-lv-course="'+id+'"]'),demonstrated.id),'required-only visual excludes the elective demonstration');
 assert(!await browser(id=>!!document.querySelector('#learning-visual-overview .lv-lane .lv-course-card[data-lv-course="'+id+'"]'),reinforced.id),'Required-only visual excludes the undecided course');
 assert(await browser(id=>!!document.querySelector('#learning-visual-overview .lv-lane .lv-course-card[data-lv-course="'+id+'"]'),introduced.id),'Required-only visual retains an explicitly required relationship');
 assert.deepEqual(await project(),beforeRoleFilter,'Learning role filters are read-only');
 await click('#learning-visual-overview button[data-lv-mode="all"]',true);
 await set('lv-outcome-select',communication.id,'change');
 await until(()=>browser(()=>document.querySelectorAll('#learning-visual-overview .lv-lane .lv-course-card').length===0),'an unmapped outcome has no invented stage relationships');
 await set('lv-outcome-select',inquiry.id,'change');
 await screenshot('learning-desktop.png','#learning-visual-overview');await noOverflow('Desktop learning alignment');
 await viewport(390,844,true);await screenshot('learning-mobile.png','#learning-visual-overview');await noOverflow('Phone learning alignment');await viewport(1280,900);
 const stageField='map-stage-'+reinforced.id+'-'+inquiry.id,beforeStageLink=await project();
 await click('#learning-visual-overview .lv-course-edit[data-lv-section="'+stageField+'"]',true);
 await until(()=>browser(id=>document.activeElement.id===id,stageField),'learning course card focuses its exact editable stage');
 assert(await browser(id=>document.getElementById(id).tabIndex>=0,stageField),'The focused stage editor remains in the keyboard tab order');
 assert.deepEqual(await project(),beforeStageLink,'Learning visual-to-editor navigation preserves all authored evidence');
 assert.deepEqual(essential(await project()),beforeLearning,'Learning authorship preserves the source, baseline and degree');

 // Keep unknown offering counts, explicit zero and planned sections distinct in the same scenario.
 stage('Rotation offerings and resource assumptions from actual worksheet edits');
 await main('plan');await design('pathway');const beforeRotationLoad=await project();await click('#design-tools button[data-hub="rotation"]',true);
 await until(()=>visible('hub-rotation'),'Design opens native rotation and resources');
 await until(async()=>/This view could not be loaded\./.test(await text('#native-rotation'))&&await browser(()=>document.querySelector('#native-rotation button')?.textContent==='Retry'),'failed first worksheet load exposes its actual retry action');
 assert.deepEqual(await project(),beforeRotationLoad,'A failed worksheet load preserves all authored work');
 await click('#native-rotation button',true);
 await until(()=>browser(()=>!!document.querySelector('#native-rotation[data-ready="true"]')&&!!document.querySelector('#rotation-visual-overview [data-rotation-course]')),'selected degree courses appear in the rotation visual');
 await until(()=>browser(()=>document.getElementById('ap-message').hidden&&!document.getElementById('ap-message').textContent),'successful retry clears the stale load-failure notice');
 const beforeRotation=essential(await project()),rotation=(await project()).rotation;
 const plannedCourse=rotation.courses.find(c=>c.code==='EX 210'),unknownLoadCourse=rotation.courses.find(c=>c.code==='EX 310');
 assert(plannedCourse&&unknownLoadCourse&&rotation.horizon>=3,'The degree supplies courses and a multi-term rotation');
 const offeringCell=(c,t)=>'#rotation-visual-overview button[data-rotation-course="'+c.id+'"][data-rotation-term="'+t+'"]';
 assert.equal(await browser(s=>document.querySelector(s)?.dataset.offeringState,offeringCell(plannedCourse,0)),'unknown','A degree placement does not invent a planned offering');
 await click('#rot-add-pool');await until(async()=>(await project()).rotation.pools.length===1,'an authored resource pool');
 const pool=(await project()).rotation.pools[0];
 await set('rot-'+pool.id+'-label','Fictional teaching pool');
 await set('rot-'+pool.id+'-budget-0',1);
 await set('rot-'+plannedCourse.id+'-primaryUnits',2);
 await set('rot-'+plannedCourse.id+'-supportUnits',0);
 await set('rot-'+plannedCourse.id+'-off-0-sections',2);
 await set('rot-'+plannedCourse.id+'-off-0-primary',pool.id,'change');
 await set('rot-'+plannedCourse.id+'-off-1-sections',0);
 await set('rot-'+plannedCourse.id+'-off-2-sections','');
 await set('rot-'+unknownLoadCourse.id+'-primaryUnits','');
 await set('rot-'+unknownLoadCourse.id+'-supportUnits',0);
 await set('rot-'+unknownLoadCourse.id+'-off-0-sections',1);
 await set('rot-'+unknownLoadCourse.id+'-off-0-primary',pool.id,'change');
 await until(async()=>await browser(s=>document.querySelector(s)?.dataset.offeringState,offeringCell(plannedCourse,0))==='planned','positive entered section count appears');
 assert.equal(await browser(s=>document.querySelector(s)?.dataset.offeringState,offeringCell(plannedCourse,1)),'none','An explicit zero remains no planned sections');
 assert.equal(await browser(s=>document.querySelector(s)?.dataset.offeringState,offeringCell(plannedCourse,2)),'unknown','A blank offering count remains unknown');
 assert.equal(await browser(s=>document.querySelector(s)?.dataset.studentPlacement,offeringCell(plannedCourse,0)),'true','The visual distinguishes the student placement from course offerings');
 const poolCell=t=>'#rotation-visual-overview button[data-rotation-pool="'+pool.id+'"][data-rotation-term="'+t+'"]';
 // The planned/over states above can already be true before the final assignment's animation-frame render.
 await until(async()=>{
  const assigned=(await project()).rotation.courses.find(c=>c.id===unknownLoadCourse.id);
  return assigned?.primaryUnits===null&&assigned.offerings[0].sections===1&&assigned.offerings[0].primary===pool.id&&Number(await browser(s=>document.querySelector(s)?.dataset.unknownLoad,poolCell(0)))>=1;
 },'the final unknown-workload assignment is saved in the project and visible in the resource summary');
 await until(()=>browser(s=>document.querySelector(s)?.dataset.budgetState==='over',poolCell(0)),'known allocated load exceeds the entered budget');
 assert.equal(await browser(s=>document.querySelector(s)?.dataset.budgetState,poolCell(1)),'unknown','A blank resource budget is not treated as available zero');
 assert(Number(await browser(s=>document.querySelector(s)?.dataset.unknownLoad,poolCell(0)))>=1,'An assigned course with unknown workload remains visibly incomplete beside the known overload');
 assert.deepEqual(essential(await project()),beforeRotation,'Rotation edits preserve the published source, baseline and degree');
 await screenshot('rotation-desktop.png','#rotation-visual-overview');await noOverflow('Desktop rotation and resources');
 await viewport(390,844,true);await screenshot('rotation-mobile.png','#rotation-visual-overview');await noOverflow('Phone rotation and resources');await viewport(1280,900);
 const beforeRotationLinks=await project(),sectionField='rot-'+plannedCourse.id+'-off-0-sections',budgetField='rot-'+pool.id+'-budget-0';
 await click(offeringCell(plannedCourse,0),true);await until(()=>browser(id=>document.activeElement.id===id,sectionField),'rotation cell focuses its exact section-count editor');
 assert(await browser(id=>document.getElementById(id).tabIndex>=0,sectionField),'The focused offering editor remains in the keyboard tab order');
 assert.deepEqual(await project(),beforeRotationLinks,'Opening a rotation cell is read-only');
 await click(poolCell(0),true);await until(()=>browser(id=>document.activeElement.id===id,budgetField),'resource cell focuses its exact budget editor');
 assert(await browser(id=>document.getElementById(id).tabIndex>=0,budgetField),'The focused resource editor remains in the keyboard tab order');
 assert.deepEqual(await project(),beforeRotationLinks,'Opening a resource budget is read-only');
 await saved();const authoredPlanning={mapping:(await project()).mapping,rotation:(await project()).rotation};

 // Follow real current catalog evidence across credentials, without substituting a curated shortlist.
 stage('Complete program-to-course references and exact native requirements');
 await main('home');await set('homeConnectionProgram','868266ab8d980aa6','change');await stable();
 const protectedProject=essential(await project());
 await set('homeConnectionCourse','','change');
 await until(()=>browser(()=>document.querySelectorAll('#homeConnectionMap .atlas-course-target').length===9),'Geography exposes all nine other reference-connected parent offerings');
 const referenceTargets=await browser(()=>[...document.querySelectorAll('#homeConnectionMap .atlas-course-target')].map(n=>({id:n.dataset.program,credential:n.dataset.credential,href:n.href})));
 assert.equal(new Set(referenceTargets.map(x=>x.id)).size,9,'The complete view does not duplicate parent programs for their concentrations');
 assert(new Set(referenceTargets.map(x=>x.credential)).size>1,'Reference evidence crosses credential categories');
 for(const target of referenceTargets){assert.notEqual(target.id,'868266ab8d980aa6','The focus program is not repeated among other programs');assert.equal(new URL(target.href).searchParams.get('program'),target.id,'Each reference target opens its exact program identity');}
 await screenshot('home-connections-desktop.png','#home-program-preview');
 await viewport(390,844,true);await screenshot('home-connections-mobile.png','#home-program-preview');await noOverflow('Phone program and course-reference map');await viewport(1280,900);
 await set('homeConnectionCourse','GEOG 381L','change');
 await until(()=>browser(()=>document.querySelectorAll('#homeConnectionMap .atlas-course-target').length===6&&document.querySelector('#homeConnectionMap .atlas-course-focus')?.dataset.course==='GEOG 381L'),'selecting a real named course exposes its six other parent references');
 assert(await browser(()=>{const h=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),data=window.AtlasVisualCourseReferences,index=data.codes.indexOf('GEOG 381L'),refs=new Map(data.records);return [...document.querySelectorAll('#homeConnectionMap .atlas-course-target')].every(n=>{const p=h.parents.find(x=>x.id===n.dataset.program);return p&&p.level===n.dataset.credential&&[p,...h.childrenOf(p)].some(r=>(refs.get(r.id)||[]).includes(index));});}),'Every visible selected-course target has exact current published reference evidence');
 await screenshot('home-course-evidence-desktop.png','#home-program-preview');
 await viewport(390,844,true);await screenshot('home-course-evidence-mobile.png','#home-program-preview');await noOverflow('Phone selected-course evidence');await viewport(1280,900);
 const courseTarget=await browser(()=>document.querySelector('#homeConnectionMap .atlas-course-target').dataset.program);
 await click('#homeConnectionMap .atlas-course-target',true);await until(()=>visible('hub-program'),'course reference opens native published requirements');
 await until(()=>browser(id=>new URL(location.href).searchParams.get('program')===id,courseTarget),'the selected course target retains its exact catalog identity');
 assert.deepEqual(essential(await project()),protectedProject,'Reading course-reference evidence retains the active source and degree');

 // Retain the explicit Collaborate route as well as the new evidence links.
 stage('Native visual routes preserve the working project');
 await main('home');
 const link=await browser(()=>document.getElementById('homeConnectionOpen').href),targetUrl=new URL(link),focusId=targetUrl.searchParams.get('connectionsFor');
 assert.equal(focusId,'868266ab8d980aa6','The explicit Collaborate link identifies the focus curriculum');
 await click('#homeConnectionOpen',true);await until(()=>visible('hub-collaboration'),'the connection explorer opens Collaborate');
 await until(()=>browser(id=>document.getElementById('pcProgram').value===id,focusId),'Collaborate retains the preview focus');
 assert.deepEqual(essential(await project()),protectedProject,'Connection exploration retains the active baseline and draft');
 const relatedId=await browser(()=>new URL(document.getElementById('pcRequirements').href).searchParams.get('program'));
 assert(relatedId,'The selected Collaborate relationship identifies its related program');
 await click('#pcRequirements');await until(()=>visible('hub-program'),'connection opens native requirements');
 await until(()=>browser(id=>new URL(location.href).searchParams.get('program')===id,relatedId),'related requirements identity');
 assert.deepEqual(essential(await project()),protectedProject,'Reading related requirements does not replace the draft');
 await main('home');await click('#homeConnectionRequirements');await until(()=>visible('hub-program'),'homepage published requirements action');
 assert.deepEqual(essential(await project()),protectedProject,'Homepage requirement preview preserves the project');

 // Every organizational group remains available, including groups without course evidence.
 stage('Complete organizational matrix with mobile scrolling and exact pair selection');
 await main('collaboration');await set('av-connection-campus','Main + North Campus','change');await set('av-connection-college','','change');
 await viewport(390,844,true);observations.boundedCollegeRoster=await boundedRoster('The complete college roster',true);await screenshot('collaborate-colleges-bounded-mobile.png','#av-connections-panel');await reveal('#av-matrix-scroll');await stable();
 const beforeMatrix=await project();
 await until(()=>browser(()=>{const region=document.getElementById('av-matrix-scroll'),hint=document.getElementById('av-matrix-scroll-hint');return region&&region.scrollWidth>region.clientWidth&&hint?.checkVisibility({checkVisibilityCSS:true,checkOpacity:true});}),'the overflowing matrix exposes a visible horizontal-scroll cue');
 const matrixBefore=await browser(()=>{
  const region=document.getElementById('av-matrix-scroll'),table=region.querySelector('table'),box=n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
  const H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),tree=window.AtlasOrganization.build(H.parents,window.AtlasOrganizationData);
  const tiles=[...document.querySelectorAll('#av-connections-panel .av-org-tile')];
  const columns=[...table.querySelectorAll('thead th[data-av-column]')].map(th=>({id:th.dataset.avColumn,name:th.dataset.avLabel,index:th.dataset.avIndex,label:th.getAttribute('aria-label')}));
  const rows=[...table.querySelectorAll('tbody tr')].map(tr=>({label:tr.querySelector('th').getAttribute('aria-label'),title:tr.querySelector('th').title,position:getComputedStyle(tr.querySelector('th')).position,cells:[...tr.querySelectorAll('td')].map(td=>{const b=td.querySelector('.av-heat-cell');return b?{first:b.dataset.avFirst,second:b.dataset.avSecond,label:b.getAttribute('aria-label'),disabled:b.disabled,count:b.dataset.avCount}:null;})}));
  const candidates=[...table.querySelectorAll('tbody tr')].flatMap((tr,row)=>[...tr.querySelectorAll('td')].map((td,col)=>({node:td.querySelector('.av-heat-cell:not(:disabled)'),row,col}))).filter(item=>item.node).sort((a,b)=>b.col-a.col||a.row-b.row),last=candidates[0];
  if(!last)throw Error('No selectable matrix comparison');
  const selector='#av-matrix-scroll tbody tr:nth-child('+(last.row+1)+') td:nth-of-type('+(last.col+1)+') .av-heat-cell';
  return {region:box(region),scrollLeft:region.scrollLeft,scrollWidth:region.scrollWidth,clientWidth:region.clientWidth,columns,rows,rosterIds:tiles.map(tile=>tile.dataset.avNode),rosterPrograms:tiles.flatMap(tile=>tree.get(tile.dataset.avNode).rows.map(row=>row.id)).sort(),expectedPrograms:H.parents.filter(row=>row.campus==='Main + North Campus').map(row=>row.id).sort(),key:document.querySelector('.av-matrix-key')?.textContent||'',hint:document.getElementById('av-matrix-scroll-hint').textContent,target:{first:last.node.dataset.avFirst,second:last.node.dataset.avSecond,count:Number(last.node.dataset.avCount),selector,row:last.row},lastCell:box(last.node)};
 });
 observations.matrixMobile={before:matrixBefore};
 await screenshot('collaborate-colleges-mobile.png','#av-connections-panel');
 assert(matrixBefore.columns.length>8,'The college matrix is not silently truncated to eight groups');
 assert.deepEqual(matrixBefore.columns.map(column=>column.id).sort(),matrixBefore.rosterIds.slice().sort(),'Every browsable college or recorded affiliation has a matrix column');
 assert.equal(matrixBefore.rows.length,matrixBefore.columns.length,'Each comparison group also has its row label');
 assert.deepEqual(matrixBefore.rosterPrograms,matrixBefore.expectedPrograms,'The complete college roster partitions every recorded parent offering exactly once');
 assert(/scroll.*horizontally/i.test(matrixBefore.hint),'The phone cue states how to reach the hidden columns');
 for(const [i,column] of matrixBefore.columns.entries()){
  assert.equal(column.index,String(i+1),'Each numeric column retains its corresponding index');
  assert.equal(column.label,(i+1)+'. '+column.name,'The column exposes its full name separately from the stable node identity');
  assert(matrixBefore.key.includes(column.name),'The numbered legend includes '+column.name);
  assert.equal(matrixBefore.rows[i].label,column.label,'Row and column numbering identify the same group');
  assert.equal(matrixBefore.rows[i].title,column.name,'The row retains its full affiliation label');
  assert.equal(matrixBefore.rows[i].position,'sticky','Row labels remain anchored while columns scroll');
  for(const [j,cell] of matrixBefore.rows[i].cells.entries())if(cell){
   assert.equal(cell.first,column.id);assert.equal(cell.second,matrixBefore.columns[j].id);
   assert(cell.label.includes(column.name)&&cell.label.includes(matrixBefore.columns[j].name),'A matrix cell exposes both complete group names');
   if(cell.disabled)assert.equal(cell.count,undefined,'Absent reference evidence is not presented as zero shared courses');
  }
 }
 assert(matrixBefore.lastCell.right>matrixBefore.region.right,'The final selectable column initially lies beyond the phone viewport');
 const wheel=await browser(()=>{const r=document.getElementById('av-matrix-scroll').getBoundingClientRect();return {x:r.right-20,y:Math.max(1,Math.min(innerHeight-2,r.top+Math.min(100,r.height/2)))};});
 observations.lastAction={type:'native horizontal wheel',selector:'#av-matrix-scroll'};
 await cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:wheel.x,y:wheel.y,deltaX:Math.ceil(matrixBefore.lastCell.right-matrixBefore.region.right+8),deltaY:0});
 await until(()=>browser(selector=>{const region=document.getElementById('av-matrix-scroll'),cell=document.querySelector(selector),r=region.getBoundingClientRect(),c=cell.getBoundingClientRect();return region.scrollLeft>0&&c.right<=r.right+1&&c.left>=r.left;},matrixBefore.target.selector),'native horizontal scrolling reveals the final selectable matrix column');
 observations.matrixMobile.after=await browser(target=>{const region=document.getElementById('av-matrix-scroll'),r=region.getBoundingClientRect(),row=region.querySelectorAll('tbody tr')[target.row].querySelector('th').getBoundingClientRect(),cell=document.querySelector(target.selector).getBoundingClientRect();return {scrollLeft:region.scrollLeft,region:{left:r.left,right:r.right},row:{left:row.left,right:row.right},lastCell:{left:cell.left,right:cell.right}};},matrixBefore.target);
 const scrolled=observations.matrixMobile.after;
 assert(scrolled.row.left>=scrolled.region.left-1&&scrolled.row.left<=scrolled.region.left+8,'The row label remains visible after scrolling');
 assert(scrolled.lastCell.left>=scrolled.row.right-1,'The selected column is not obscured by the anchored row label');
 await screenshot('collaborate-colleges-mobile-scrolled.png','#av-connections-panel');await noOverflow('Scrolled phone matrix');
 await click(matrixBefore.target.selector,true);
 await until(()=>browser(target=>document.getElementById('av-first-area').value===target.first&&document.getElementById('av-second-area').value===target.second&&Number(document.querySelector('#av-connections-panel .av-pair-metric strong').textContent)===target.count,matrixBefore.target),'keyboard activation selects the exact group pair and count');
 assert.equal(await browser(()=>document.activeElement.id),'av-pair-title','Matrix activation focuses the visible comparison heading');
 assert.deepEqual(await project(),beforeMatrix,'Matrix scrolling and pair selection preserve the complete authored project');
 assert.equal(await evaluate('performance.timeOrigin'),epoch,'Matrix exploration retains the same native document');
 await viewport(1280,900);
 stage('Restored Home history and organizational division navigation');
 await main('home');assert(await visible('av-trend-panel'),'History is visible without opening Home details');
 assert.equal(await browser(()=>document.getElementById('av-trend-panel').parentElement.lastElementChild.id),'av-trend-panel','History is the final Home visual');
 assert.equal(await browser(()=>document.querySelector('#av-trend-panel .av-trend-stat strong').textContent),'598','University-wide current inventory count');
 await set('av-history-scope','campus:Main + North Campus','change');assert.equal(await browser(()=>document.querySelector('#av-trend-panel .av-trend-stat strong').textContent),'459','Campus trend retains the matching scope');
 await set('av-history-scope','college:College of Arts & Sciences','change');assert.equal(await browser(()=>document.querySelector('#av-trend-panel .av-trend-stat strong').textContent),'202','College history uses exact current-affiliation matches');
 assert(/currently affiliated/.test(await text('#av-trend-panel')),'College history states its retrospective cohort limitation');
 await screenshot('home-college-history-desktop.png','#av-trend-panel');
 await viewport(390,844,true);await screenshot('home-college-history-mobile.png','#av-trend-panel');await noOverflow('College history on phone');await viewport(1280,900);
 await set('av-history-scope','university','change');
 await main('collaboration');assert(await visible('av-connections-panel'),'Connections are visible on Collaborate');
 assert(await browser(()=>!!(document.getElementById('av-connections-panel').compareDocumentPosition(document.getElementById('programConnections'))&Node.DOCUMENT_POSITION_FOLLOWING)),'Organizational navigation precedes the universal program and unit explorer');
 await set('av-connection-college','College of Arts & Sciences','change');
 const orgTiles=()=>browser(()=>{const H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),tree=window.AtlasOrganization.build(H.parents,window.AtlasOrganizationData);return [...document.querySelectorAll('#av-connections-panel .av-org-tile')].map(tile=>{const node=tree.get(tile.dataset.avNode);return {id:node.id,type:tile.dataset.avType,label:node.label,unit:node.unit,program:node.record?.id||'',rows:node.rows.map(row=>row.id),hasReferences:node.rows.some(row=>(window.AtlasProgramConnections.analysis.profile(row.id,{includeGeneralEducation:false})?.courses.size||0)>0)};});});
 const orgSelector=(id,breadcrumb=false)=>browser((key,crumb)=>crumb?'#av-organization-breadcrumb [data-av-action="connection-node"][data-av-value="'+CSS.escape(key)+'"]':'#av-connections-panel .av-org-tile[data-av-node="'+CSS.escape(key)+'"]',id,breadcrumb);
 const artScope=await browser(()=>{const H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),tree=window.AtlasOrganization.build(H.parents,window.AtlasOrganizationData),college=tree.find({campus:'Main + North Campus',college:'College of Arts & Sciences'}),expected=H.parents.filter(row=>row.campus==='Main + North Campus'&&row.unit==='College of Arts & Sciences');return {id:college.id,programs:expected.map(row=>row.id).sort(),units:[...new Set(expected.map(row=>(row.department||'').trim()||'Unit not recorded'))].sort()};});
 const divisions=await orgTiles();
 assert.deepEqual(divisions.map(node=>[node.type,node.label]),[['division','Humanities'],['division','Social Sciences'],['division','Natural Sciences']],'Arts & Sciences opens exactly its three divisions with no current unassigned group');
 assert.deepEqual(divisions.flatMap(node=>node.rows).sort(),artScope.programs,'The three confirmed division groups retain every A&S parent offering exactly once');
 assert.equal(await browser(()=>document.querySelectorAll('#av-matrix-scroll thead th[data-av-column]').length),3,'The college comparison contains exactly the three confirmed divisions');
 assert(await browser(()=>{const roster=document.getElementById('av-organization-roster');return !roster.classList.contains('av-org-scroll')&&roster.querySelectorAll('.av-org-tile').length===3&&roster.scrollHeight<=roster.clientHeight+1;}),'All three division tiles remain fully displayed without a nested roster scroller');
 await screenshot('collaborate-divisions-desktop.png','#av-connections-panel');
 await viewport(390,844,true);await screenshot('collaborate-divisions-mobile.png','#av-connections-panel');await noOverflow('A&S divisions on phone');await viewport(1280,900);
 const allUnitTiles=[],divisionUnitCounts={Humanities:13,'Social Sciences':13,'Natural Sciences':8},confirmedRoster={Humanities:['Anthropology','Spanish & Portuguese'],'Social Sciences':['Public Administration; Economics; Public Administration','Public Administration; Sociology & Criminology; Public Administration'],'Natural Sciences':['Earth & Planetary Sciences']};
 for(const division of divisions){
  await click(await orgSelector(division.id),true);await stable();
  assert.equal(await browser(()=>document.activeElement.id),'av-organization-title','Drilling into an organization focuses its heading');
  assert((await text('#av-organization-breadcrumb')).includes(division.label),'The breadcrumb identifies the selected division');
  const units=await orgTiles();assert(units.every(node=>node.type==='unit'),'Every recorded unit remains available beneath '+division.label);assert.equal(units.length,divisionUnitCounts[division.label],'The confirmed unit count is shown for '+division.label);for(const label of confirmedRoster[division.label]||[])assert(units.some(unit=>unit.label===label),label+' is browsable within its owner-confirmed division');allUnitTiles.push(...units);
  assert.deepEqual(units.flatMap(node=>node.rows).sort(),division.rows.slice().sort(),'The complete unit roster retains every parent offering in '+division.label);
  await click(await orgSelector(artScope.id,true),true);await stable();
 }
 assert.deepEqual(allUnitTiles.map(node=>node.unit).sort(),artScope.units,'All recorded A&S units are available, including beyond the initial eight and without course-reference evidence');
 assert.equal(allUnitTiles.length,34,'All 34 current A&S units are browsable through the three divisions');
 assert.equal(new Set(allUnitTiles.map(node=>node.id)).size,allUnitTiles.length,'A unit does not appear in multiple divisions');
 observations.organization={divisions:divisions.map(node=>({label:node.label,type:node.type,programs:node.rows.length})),units:allUnitTiles.length,unitsWithoutReferences:allUnitTiles.filter(node=>!node.hasReferences).map(node=>node.label)};
 const social=divisions.find(node=>node.label==='Social Sciences'),natural=divisions.find(node=>node.label==='Natural Sciences');
 await click(await orgSelector(social.id),true);
 await click('[data-av-action="connection-scope"][data-av-value="across"]',true);await stable();
 const acrossDivision=await browser(()=>({columns:[...document.querySelectorAll('#av-matrix-scroll thead th[data-av-column]')].map(node=>node.dataset.avColumn),pair:[document.getElementById('av-first-area')?.value,document.getElementById('av-second-area')?.value],scope:document.querySelector('#av-connections-panel section[data-av-node]')?.dataset.avScope}));
 assert.equal(acrossDivision.scope,'across');
 assert.deepEqual(acrossDivision.columns.slice().sort(),divisions.map(node=>node.id).sort(),'Across divisions retains the full college comparison');
 assert(acrossDivision.pair.includes(social.id),'The selected division remains one side of the cross-division comparison');
 await screenshot('collaborate-across-divisions-desktop.png','#av-connections-panel');
 await viewport(390,844,true);await screenshot('collaborate-across-divisions-mobile.png','#av-connections-panel');await noOverflow('Across divisions on phone');await viewport(1280,900);
 await click(await orgSelector(artScope.id,true),true);await click(await orgSelector(natural.id),true);
 await click('[data-av-action="connection-scope"][data-av-value="within"]',true);await stable();
 const naturalUnits=await orgTiles(),biology=naturalUnits.find(node=>node.label==='Biology'),mathematics=naturalUnits.find(node=>node.label==='Mathematics & Statistics');
 assert(biology&&mathematics,'The documented Natural Sciences grouping exposes Biology and Mathematics & Statistics');
 const pairSelector=await browser((left,right)=>'#av-matrix-scroll .av-heat-cell[data-av-first="'+CSS.escape(left)+'"][data-av-second="'+CSS.escape(right)+'"]',biology.id,mathematics.id);
 await click(pairSelector,true);
 // Derive source sets independently of the organizational evidence aggregator.
 const matrixEvidence=()=>browser(()=>{
  const M=window.AtlasVisualModel,H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),tree=window.AtlasOrganization.build(H.parents,window.AtlasOrganizationData),projection=window.AtlasVisualCourseReferences,analysis=window.AtlasProgramConnections.analysis,includeGeneralEducation=document.getElementById('av-connection-gened').checked;
  const codeIndex=new Map(projection.codes.map((code,index)=>[code,index]));
  function group(id){const node=tree.get(id),codes=new Map();for(const r of node.rows){const profile=analysis.profile(r.id,{includeGeneralEducation});for(const course of profile?.courses.values()||[]){const index=codeIndex.get(course.code);if(index===undefined)continue;if(!codes.has(index))codes.set(index,[]);codes.get(index).push({r,course,concentrationOnly:Boolean(course.concentrationDependent),required:Boolean(course.requiredInScope)});}}return {key:id,codes};}
  const a=group(document.getElementById('av-first-area').value),b=group(document.getElementById('av-second-area').value),measure=document.getElementById('av-connection-measure').value;
  const shared=[...a.codes.keys()].filter(index=>b.codes.has(index)&&(measure==='all'||M.connectionRole(a,b,index)===measure)),current=document.getElementById('av-shared-code')?.value;
  return {expected:shared.length,expectedCodes:shared.map(index=>projection.codes[index]).sort(),shown:Number(document.querySelector('#av-connections-panel .av-pair-metric strong').textContent),codes:[...document.querySelectorAll('#av-shared-code option')].map(option=>projection.codes[Number(option.value)]).sort(),roles:[...document.querySelectorAll('#av-connections-panel .av-reference-lists small')].map(node=>node.textContent),sourcePrograms:[...document.querySelectorAll('#av-connections-panel .av-reference-lists>div')].map(column=>[...column.querySelectorAll('a')].map(link=>new URL(link.href).searchParams.get('program')).sort()),expectedPrograms:current===undefined?[]:[a,b].map(side=>(side.codes.get(Number(current))||[]).map(ref=>ref.r.id).sort())};
 });
 await set('av-connection-measure','all','change');const allReferenceEvidence=await matrixEvidence();assert.equal(allReferenceEvidence.shown,allReferenceEvidence.expected);assert.deepEqual(allReferenceEvidence.codes,allReferenceEvidence.expectedCodes);assert.deepEqual(allReferenceEvidence.sourcePrograms,allReferenceEvidence.expectedPrograms,'Shared courses open their exact contributing source programs');assert(allReferenceEvidence.shown>0,'The Biology/Mathematics fixture has actual shared references');
 await set('av-connection-measure','required','change');const requiredEvidence=await matrixEvidence();assert.equal(requiredEvidence.shown,requiredEvidence.expected,'Required-only counts follow the common supported role profiles');assert.deepEqual(requiredEvidence.codes,requiredEvidence.expectedCodes);assert(requiredEvidence.shown>0&&requiredEvidence.shown<=allReferenceEvidence.shown,'Required evidence is a nonempty subset of captured overlap');assert(requiredEvidence.roles.some(role=>role.startsWith('Required')),'Displayed course evidence labels the program-specific required role');
 for(const measure of ['requiredOptional','optional','concentration','unresolved']){await set('av-connection-measure',measure,'change');const filtered=await matrixEvidence();assert.equal(filtered.shown,filtered.expected,'The '+measure+' filter shows its own evidence count');assert.deepEqual(filtered.codes,filtered.expectedCodes,'The '+measure+' filter retains exactly its supported course codes');}
 await set('av-connection-measure','all','change');
 await browser(()=>{const control=document.getElementById('av-connection-gened');control.checked=true;control.dispatchEvent(new Event('change',{bubbles:true}));});const withGeneralEducation=await matrixEvidence();assert.equal(withGeneralEducation.shown,withGeneralEducation.expected);assert(withGeneralEducation.shown>=allReferenceEvidence.shown,'Explicit General Education inclusion does not remove existing references');
 await browser(()=>{const control=document.getElementById('av-connection-gened');control.checked=false;control.dispatchEvent(new Event('change',{bubbles:true}));});
 await screenshot('collaborate-within-division-desktop.png','#av-connections-panel');
 await viewport(390,844,true);await screenshot('collaborate-within-division-mobile.png','#av-connections-panel');await noOverflow('Within-division matrix on phone');await viewport(1280,900);
 await click(await orgSelector(biology.id),true);await stable();const biologyPrograms=await orgTiles();
 assert(biologyPrograms.length>0&&biologyPrograms.every(node=>node.type==='program'),'Selecting a unit reveals its individual parent programs');
 assert.deepEqual(biologyPrograms.map(node=>node.program).sort(),biology.rows.slice().sort(),'The unit shows all of its parent offerings without repeating concentrations');
 assert.deepEqual(await project(),beforeMatrix,'Organization, matrix, and source inspection preserve the complete authored project');
 await click(await orgSelector(biologyPrograms[0].id),true);await until(()=>browser(id=>document.getElementById('pcProgram').value===id,biologyPrograms[0].program),'A program tile opens the same program in the connection explorer');
 const afterProgramSelection=await project(),expectedSelection=await browser(()=>({programId:window.AtlasProgramConnections.state.programId,relatedId:window.AtlasProgramConnections.state.selectedId}));
 assert.equal(expectedSelection.programId,biologyPrograms[0].program,'The explorer keeps the selected program identity');assert.deepEqual(afterProgramSelection.selectedConnection,expectedSelection,'Program navigation records the same selected relationship as the existing explorer');
 assert.deepEqual(afterProgramSelection,{...beforeMatrix,selectedConnection:expectedSelection},'Program navigation changes only the selected relationship and preserves all authored curriculum and evidence');
 const fallback=await browser(()=>{const H=window.AtlasProgramHierarchy.build(window.AtlasProgramDirectory),tree=window.AtlasOrganization.build(H.parents,window.AtlasOrganizationData),campus=tree.find({campus:'Main + North Campus'});const college=tree.children(campus.id).find(node=>/College|School/.test(node.label)&&node.label!=='College of Arts & Sciences'&&tree.children(node.id).length>1&&tree.children(node.id).every(unit=>unit.type==='unit'));return {label:college.label,programs:college.rows.map(row=>row.id).sort()};});
 await set('av-connection-college',fallback.label,'change');const fallbackUnits=await orgTiles();
 assert(fallbackUnits.every(node=>node.type==='unit'),'A college without documented divisions keeps its actual unit structure');
 assert.deepEqual(fallbackUnits.flatMap(node=>node.rows).sort(),fallback.programs,'Other colleges also retain their full program coverage');
 await set('av-connection-campus','','change');assert(await browser(()=>document.getElementById('av-connection-campus').value===''),'Cross-campus scope is available');
 const campusTiles=await orgTiles();assert(campusTiles.every(node=>node.type==='campus'),'The university level clearly labels campus groupings');
 assert.deepEqual(campusTiles.map(node=>node.label).sort(),await browser(()=>[...new Set(window.AtlasProgramDirectory.map(row=>row.campus))].sort()),'Every recorded campus remains browsable');
 await set('av-connection-campus','Main + North Campus','change');await set('av-connection-college','','change');
 assert.deepEqual(await browser(()=>[...document.querySelectorAll('#av-matrix-scroll thead th[data-av-column]')].map(node=>node.dataset.avColumn).sort()),matrixBefore.columns.map(column=>column.id).sort(),'The complete between-college matrix is restored');
 assert.deepEqual(await project(),afterProgramSelection,'Later campus and college browsing preserves the selected relationship and the complete project');
 for(const [from,selector,view] of [['home','#av-trend-panel a[href*="history"]','history'],['home','#av-path-panel .av-path-list a','program'],['explore','#explore-more a[href="#view=profiles"]','profiles'],['collaboration','#av-connections-panel a[href*="unit-profiles.html"]','profiles']]){
  await main(from);await click(selector);await until(()=>visible('hub-'+view),'available supporting link opens '+view);assert.deepEqual(essential(await project()),protectedProject,'Exploring '+view+' preserves authored work');
 }
 assert.equal(await evaluate('performance.timeOrigin'),epoch,'All visual routes remain in one native document');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0,'Visual routes introduce no nested workspace');
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();assert.equal(targets.filter(t=>t.type==='page').length,1,'Visual navigation opens no additional browser tab');
 assert.deepEqual({mapping:(await project()).mapping,rotation:(await project()).rotation},authoredPlanning,'Catalog and visual exploration retain the authored learning and rotation evidence');

 stage('Restore project-derived visuals after reload');
 await main('reviewers');await saved();const persisted=await project();
 await cmd('Page.reload');await until(()=>evaluate('performance.timeOrigin!=='+JSON.stringify(epoch)),'document reload');await ready();
 await reveal('#review-visual-overview');
 await until(async()=>Number((await text('#review-visual-overview .pv-proposal strong')).replace(/,/g,''))===expectedKnown,'restored project redraws the visual comparison');
 assert.deepEqual(await project(),persisted,'The visuals restore independently from saved project state');
 assert.deepEqual((await project()).baseline,originalBaseline,'The baseline is unchanged after visual navigation and reload');
 await main('plan');await design('outcomes');
 await until(()=>browser(id=>document.querySelector('#learning-visual-overview .lv-artifact-action[data-lv-section="map-artifact-'+id+'"]')?.dataset.lvArtifact==='recorded',demonstrated.id+'-'+inquiry.id),'the saved learning artifact redraws after reload');
 await main('plan');await design('pathway');await click('#design-tools button[data-hub="rotation"]');
 await until(()=>browser(s=>document.querySelector(s)?.dataset.budgetState==='over',poolCell(0)),'the saved resource overload redraws after reload');
 assert.deepEqual(await project(),persisted,'Reopening saved learning and rotation visuals does not change the restored project');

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
 assert(await visible('program-map'),'A published starter opens the complete Program map first');
 await design('pathway');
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
 assert.equal(injectedRotationFailures,1,'The retry regression injects exactly one first-load failure');assert.equal(expectedFailures.length,1,'The browser observed the intentional failed response');
 assert.deepEqual(errors,[],'Browser runtime exceptions');assert.deepEqual(missing,[],'Unexpected missing or failed local resources');assert.deepEqual(external,[],'Unexpected page-initiated external requests');
 observations.result='passed';observations.screenshots=fs.readdirSync(artifacts).filter(name=>name.endsWith('.png'));
 fs.writeFileSync(path.join(artifacts,'layout-observations.json'),JSON.stringify(observations,null,2)+'\n');
 console.log('VISUAL BROWSER PASS: five aligned default views with visible desktop/phone navigation and release identity; opening credential landscape; complete academic-portfolio alternative and native department navigation; complete current course-reference evidence; authored learning and rotation visuals with exact keyboard editor focus; distinct unknown/zero/planned states; resource overload and missing learning evidence; successful worksheet retry; all retained Design/Review and source-preservation assertions; save/reload; actual Geography starter with a complete portable backup. Screenshots: '+artifacts);
}
run().catch(async error=>{
 console.error(error);observations.result='failed';observations.error=error.message;observations.diagnostics=diagnostics;
 try{observations.failureState=await inspectFailure?.();}catch{}
 fs.writeFileSync(path.join(artifacts,'layout-observations.json'),JSON.stringify(observations,null,2)+'\n');
 try{await captureFailure?.();}catch{}if(diagnostics)console.error('Atlas visual diagnostics: '+JSON.stringify(diagnostics));if(stderr)console.error('Chromium diagnostics: '+stderr);process.exitCode=1;
}).finally(async()=>{
 try{socket?.close();}catch{}if(child&&!child.killed)child.kill('SIGKILL');server.close();await sleep(100);try{fs.rmSync(temp,{recursive:true,force:true});}catch{}
});
