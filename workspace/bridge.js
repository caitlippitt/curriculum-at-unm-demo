(function(){'use strict';
const route=document.documentElement.dataset.workspaceRoute, channel=document.documentElement.dataset.workspaceChannel;
const send=(type,extra={})=>parent.postMessage({atlasWorkspace:channel,type,...extra},'*');
function capture(){
 if(route!=='index.html')return null;
 if(window.AtlasContent?.getSettings)return window.AtlasContent.getSettings();
 if(!window.AtlasContent?.exportHTML)return null;
 try{const h=window.AtlasContent.exportHTML(),m=/<script\b[^>]*id="atlas-copy"[^>]*>([\s\S]*?)<\/script>/i.exec(h);return m?JSON.parse(m[1]):null;}catch{return null;}
}
function scroll(hash){if(!hash)return;if(window.AtlasVisual?.interpretHash?.(hash))return;let id;try{id=decodeURIComponent(hash.slice(1))}catch{return}if(id.startsWith('view=')){location.hash=hash;return;}const e=document.getElementById(id);if(e){e.scrollIntoView({block:'start'});if(e.hasAttribute('tabindex'))e.focus({preventScroll:true});}}
window.addEventListener('message',e=>{if(e.source!==parent||e.data?.atlasWorkspace!==channel)return;const t=e.data.type;if(t==='edit'){const b=document.getElementById('editor-toggle');if(b&&b.getAttribute('aria-expanded')!=='true')b.click();}if(t==='capture')send('capture',{settings:capture(),request:e.data.request});if(t==='scroll')scroll(e.data.hash);});
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;const href=a.getAttribute('href');if(!href||href.startsWith('blob:')||href.startsWith('data:'))return;if(href.startsWith('#')){if(href.startsWith('#view='))return;e.preventDefault();scroll(href);return;}if(/^https:\/\//i.test(href)){a.target='_blank';a.rel='noopener noreferrer';return;}if(/^[a-z][a-z0-9+.-]*:/i.test(href)||href.startsWith('//')){e.preventDefault();return;}e.preventDefault();send('navigate',{href,settings:capture()});},true);
window.addEventListener('DOMContentLoaded',()=>{const x=document.getElementById('full-fetch-all');if(x){x.disabled=true;x.title='Live retrieval is disabled in the isolated private workspace; use the official catalog links.';}document.querySelectorAll('[data-full-fetch]').forEach(b=>b.disabled=true);send('ready',{main:route==='index.html'});const h=document.documentElement.dataset.workspaceHash;if(h)requestAnimationFrame(()=>scroll(h));});
})();
