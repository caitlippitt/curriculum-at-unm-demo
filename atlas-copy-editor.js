/* Safe editorial preview for static GitHub Pages. Does not change catalog, project data, HTML structure or public content. */
(function () {
  'use strict';
  if (new URLSearchParams(window.location.search).get('copyEdit') !== '1') return;

  const FORMAT = 'unm-atlas-site-copy-edits';
  const STORAGE_KEY = 'unm-atlas-site-copy-edits-v1';
  const FIELDS = [
    {key:'home.headline',view:'Home',label:'Opening headline',selector:'#hub-home .atlas-home-statement',limit:110},
    {key:'home.introduction',view:'Home',label:'Opening introduction',selector:'#hub-home .atlas-view-heading .atlas-view-intro',limit:480},
    {key:'home.landscape-title',view:'Home',label:'Curricular landscape heading',selector:'#home-landscape-heading',limit:110},
    {key:'home.landscape-introduction',view:'Home',label:'Curricular landscape introduction',selector:'#hub-home .atlas-overview-heading > div > p',limit:400},
    {key:'home.academic-guidance',view:'Home',label:'Academic areas explanation',selector:'#av-treemap-panel .av-home-hint',limit:480},
    {key:'home.history-title',view:'Home',label:'Catalog history chart heading',selector:'#av-trend-panel .av-panel-heading h4',limit:100},
    {key:'home.campus-title',view:'Home',label:'Campus comparison chart heading',selector:'#av-campus-panel .av-panel-heading h4',limit:100},
    {key:'home.campus-guidance',view:'Home',label:'Campus comparison explanation',selector:'#av-campus-panel .av-home-subtitle',limit:320},
    {key:'explore.introduction',view:'Explore',label:'Explore introduction',selector:'#hub-explore .atlas-view-heading .atlas-view-intro',limit:460},
    {key:'explore.course-title',view:'Explore',label:'Course lookup heading',selector:'#public-course-heading',limit:110},
    {key:'explore.course-introduction',view:'Explore',label:'Course lookup explanation',selector:'#hub-explore .atlas-course-lookup-head > p',limit:400},
    {key:'design.introduction',view:'Design',label:'Design introduction',selector:'#hub-plan .atlas-view-heading .atlas-view-intro',limit:500},
    {key:'design.pathway-explanation',view:'Design',label:'Student pathway explanation',selector:'#hub-plan #design-pathway-pane > .design-view-note',limit:480},
    {key:'design.curriculum-instructions',view:'Design',label:'Curriculum editor introduction',selector:'#hub-plan #degree-workspace .degree-start > p:first-child',limit:360},
    {key:'design.learning-guide-heading',view:'Design',label:'Learning outcome guide heading',selector:'#learning-visual-overview .lv-guide-intro > h3',limit:110},
    {key:'design.learning-guide-introduction',view:'Design',label:'Learning outcome guide explanation',selector:'#learning-visual-overview .lv-guide-intro > p',limit:460},
    {key:'design.learning-map-heading',view:'Design',label:'Learning map heading',selector:'#learning-visual-overview .lv-learning-map .lv-heading h3',limit:110},
    {key:'design.learning-map-introduction',view:'Design',label:'Learning map explanation',selector:'#learning-visual-overview .lv-learning-map .lv-intro',limit:400},
    {key:'collaborate.introduction',view:'Collaborate',label:'Collaborate introduction',selector:'#hub-collaboration .atlas-view-heading .atlas-view-intro',limit:500},
    {key:'collaborate.connections-title',view:'Collaborate',label:'Program connections heading',selector:'#programConnections .pc-heading h2',limit:110},
    {key:'collaborate.connections-introduction',view:'Collaborate',label:'Program connections introduction',selector:'#programConnections .pc-heading > p',limit:470},
    {key:'collaborate.organization-title',view:'Collaborate',label:'Institutional connections heading',selector:'#av-connections-panel .av-panel-heading h4',limit:110},
    {key:'collaborate.organization-introduction',view:'Collaborate',label:'Institutional connections explanation',selector:'#av-connections-panel .av-description',limit:400},
    {key:'collaborate.pathway-title',view:'Collaborate',label:'Degree pathways heading',selector:'#av-path-panel .av-panel-heading h4',limit:110},
    {key:'collaborate.pathway-introduction',view:'Collaborate',label:'Degree pathways explanation',selector:'#av-path-panel .av-description',limit:470},
    {key:'collaborate.course-title',view:'Collaborate',label:'Course reference heading',selector:'#home-connections-heading',limit:110},
    {key:'collaborate.course-introduction',view:'Collaborate',label:'Course reference introduction',selector:'#home-program-preview .atlas-preview-heading > div:first-child > p:last-child',limit:390},
    {key:'collaborate.consultation-title',view:'Collaborate',label:'Consultation notes heading',selector:'#hub-collaboration .atlas-source-context > h3',limit:110},
    {key:'review.introduction',view:'Review',label:'Review introduction',selector:'#hub-reviewers .atlas-view-heading .atlas-view-intro',limit:490},
    {key:'review.readiness-heading',view:'Review',label:'Review starting point heading',selector:'#review-readiness-heading',limit:110},
    {key:'review.proposal-heading',view:'Review',label:'Proposal selection heading',selector:'#review-approval .review-approval-heading h2',limit:110},
    {key:'review.proposal-guide-heading',view:'Review',label:'Proposal preparation heading',selector:'#proposal-guide #pg-heading',limit:110},
    {key:'review.proposal-guide-introduction',view:'Review',label:'Proposal preparation introduction',selector:'#proposal-guide .pg-studio-lead',limit:450},
    {key:'review.planning-notes-introduction',view:'Review',label:'Planning notes explanation',selector:'#review-planning-notes > p',limit:470},
    {key:'resources.introduction',view:'Resources',label:'Resources introduction',selector:'#hub-resources .hub-intro',limit:430}
  ];
  const byKey = new Map(FIELDS.map(field => [field.key,field]));
  const originals = new Map();
  let edits = Object.create(null);
  let activeKey = '';
  let localSaveAvailable = true;
  let highlightsOn = true;
  let refreshQueued = false;
  const $ = id => document.getElementById(id);
  const isOwn = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const clean = value => String(value).replace(/[\t\r\n ]+/g,' ').trim();
  function valid(field,value) {return typeof value==='string' && clean(value).length>0 && value.length<=field.limit && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);}
  function getTarget(field) {
    const node = document.querySelector(field.selector);
    return node && !node.children.length && !node.closest('#atlas-copy-toolbar,#atlas-copy-panel') && !node.isContentEditable ? node : null;
  }
  function readSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const value = JSON.parse(raw);
      if (!value || value.format !== FORMAT || value.version !== 1 || !value.edits || typeof value.edits !== 'object' || Array.isArray(value.edits)) return;
      for (const field of FIELDS) if (isOwn(value.edits,field.key) && valid(field,value.edits[field.key])) edits[field.key]=value.edits[field.key];
    } catch (_) { localSaveAvailable=false; }
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY,JSON.stringify({format:FORMAT,version:1,edits:edits}));
      localSaveAvailable=true;
      return true;
    } catch (_) {localSaveAvailable=false;return false;}
  }
  function count() {return Object.keys(edits).length;}
  function showStatus(message,problem) {
    const n=$('atlas-copy-status');
    if (!n) return;
    n.textContent=message;
    n.dataset.problem=problem?'true':'false';
  }
  function availableCount() {
    return FIELDS.filter(field => !!getTarget(field)).length;
  }
  function applyFields() {
    for (const field of FIELDS) {
      const node=getTarget(field);
      if (!node) continue;
      if (!originals.has(field.key)) originals.set(field.key,node.textContent);
      if (node.dataset.atlasCopyField !== field.key) {
        node.dataset.atlasCopyField=field.key;
        node.tabIndex=0;
        node.title='Editable text: '+field.label+'. Select to edit in the text panel.';
      }
      node.dataset.atlasCopyChanged=isOwn(edits,field.key)?'true':'false';
      const desired=isOwn(edits,field.key)?edits[field.key]:originals.get(field.key);
      if (node.textContent!==desired) node.textContent=desired;
    }
    const info=$('atlas-copy-count');
    if(info)info.textContent=availableCount()+' editable passages on this page · '+count()+' saved changes';
  }
  function scheduleRefresh() {
    if (refreshQueued) return;
    refreshQueued=true;
    requestAnimationFrame(() => {refreshQueued=false;applyFields();});
  }
  function downloadEdits() {
    const list=FIELDS.filter(field => isOwn(edits,field.key)).map(field => ({
      key:field.key, view:field.view, label:field.label,
      original:originals.get(field.key)||'', revised:edits[field.key]
    }));
    if (!list.length) {showStatus('No text changes to download yet.',false);return;}
    const payload={format:FORMAT,version:1,exportedAt:new Date().toISOString(),
      note:'Text-only working copy. Review and merge into the GitHub source before public publication. This file does not include catalog or student information.',
      edits:list};
    const blob=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='atlas-text-edits.json';document.body.append(link);link.click();link.remove();
    setTimeout(() => URL.revokeObjectURL(url),1500);
    showStatus('Downloaded '+list.length+' text '+(list.length===1?'change':'changes')+'. Upload the file to this conversation to review and publish wording.',false);
  }
  function closePanel() {
    const panel=$('atlas-copy-panel');
    if (panel) panel.hidden=true;
    activeKey='';
    for (const node of document.querySelectorAll('[data-atlas-copy-current]')) node.removeAttribute('data-atlas-copy-current');
  }
  function selectField(key) {
    const field=byKey.get(key);if (!field) return false;
    const node=getTarget(field);
    if(!node){showStatus('Open the '+field.view+' view first, then choose highlighted text.',false);return false;}
    for(const other of document.querySelectorAll('[data-atlas-copy-current]'))other.removeAttribute('data-atlas-copy-current');
    activeKey=key;
    node.dataset.atlasCopyCurrent='true';
    const panel=$('atlas-copy-panel');
    panel.hidden=false;
    $('atlas-copy-panel-title').textContent=field.label;
    $('atlas-copy-panel-view').textContent=field.view+' · Text only · '+field.limit+' character limit';
    const textarea=$('atlas-copy-text');
    textarea.maxLength=field.limit;
    textarea.value=isOwn(edits,key)?edits[key]:originals.get(key)||node.textContent;
    $('atlas-copy-original').textContent=originals.get(key)||node.textContent;
    $('atlas-copy-revert').disabled=!isOwn(edits,key);
    node.scrollIntoView({block:'center',behavior:'auto'});
    textarea.focus({preventScroll:true});
    showStatus('Changes to this text are previewed and saved only in this browser.',false);
    return true;
  }
  function saveCurrent() {
    const field=byKey.get(activeKey);if(!field)return;
    const value=$('atlas-copy-text').value;
    if (!valid(field,value)) {showStatus('Enter nonempty text within the stated character limit. No changes have been saved.',true);return;}
    if (clean(value)===clean(originals.get(field.key)||'')) delete edits[field.key];
    else edits[field.key]=value;
    const saved=persist();
    $('atlas-copy-revert').disabled=!isOwn(edits,field.key);
    applyFields();
    showStatus(saved?'Text preview saved in this browser. It has not changed the public website.':'Local storage is unavailable. Download edits before leaving this page.',!saved);
  }
  function revertCurrent() {
    const field=byKey.get(activeKey);if(!field)return;
    delete edits[field.key];
    persist();
    $('atlas-copy-text').value=originals.get(field.key)||'';
    $('atlas-copy-revert').disabled=true;
    applyFields();
    showStatus('Restored the original wording for this passage.',false);
  }
  async function importEdits(file) {
    if (!file) return;
    try {
      if(file.size>220000)throw Error('The selected file is too large.');
      const payload=JSON.parse(await file.text());
      if(!payload || payload.format!==FORMAT || payload.version!==1 || !Array.isArray(payload.edits) || payload.edits.length>FIELDS.length)throw Error('This is not an Atlas text-edits file.');
      const update=Object.create(null),keys=new Set();
      for(const item of payload.edits){
        const field=byKey.get(item?.key);
        if(!field||keys.has(field.key)||!valid(field,item.revised))throw Error('An edit is unknown, duplicated or outside the safe text limits.');
        keys.add(field.key);
        update[field.key]=item.revised;
      }
      if(!window.confirm('Import '+keys.size+' text edits into this browser preview? Current local wording for the same fields will be replaced.'))return;
      Object.assign(edits,update);
      const saved=persist();
      closePanel();
      applyFields();
      showStatus(saved?'Imported '+keys.size+' text edits. These are private preview changes.':'Edits imported for this session, but browser saving is unavailable. Download a copy.',!saved);
    }catch(error){showStatus('The edit file was not loaded: '+error.message,true);}
  }
  function resetAll() {
    if(!count())return;
    if(!window.confirm('Restore all approved text passages to their original wording in this browser?'))return;
    edits=Object.create(null);
    const saved=persist();
    closePanel();
    applyFields();
    showStatus(saved?'All text changes in this browser were restored.':'Original text restored for this session; local saving is unavailable.',!saved);
  }
  function exitPreview() {
    const url=new URL(location.href);
    url.searchParams.delete('copyEdit');
    location.assign(url.href);
  }

  readSaved();
  document.documentElement.classList.add('atlas-copy-mode');
  const bar=document.createElement('section');
  bar.id='atlas-copy-toolbar';
  bar.setAttribute('aria-label','Website wording editor');
  bar.innerHTML='<div class="atlas-copy-toolbar-heading"><strong>Text editing preview</strong><span id="atlas-copy-count"></span></div>'+
    '<p>Highlighted text is safe to revise. Edits save privately in this browser and do not publish to the website.</p>'+
    '<div class="atlas-copy-toolbar-actions"><button type="button" id="atlas-copy-highlights">Hide highlights</button><button type="button" id="atlas-copy-download">Download text edits</button><button type="button" id="atlas-copy-import">Import edits</button><button type="button" id="atlas-copy-reset">Restore all</button><button type="button" id="atlas-copy-exit">Exit preview</button></div>'+
    '<input type="file" id="atlas-copy-file" accept=".json,application/json" hidden><p id="atlas-copy-status" role="status" aria-live="polite"></p>';
  const panel=document.createElement('aside');
  panel.id='atlas-copy-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','atlas-copy-panel-title');
  panel.innerHTML='<div class="atlas-copy-panel-heading"><div><p id="atlas-copy-panel-view"></p><h2 id="atlas-copy-panel-title">Edit selected text</h2></div><button type="button" id="atlas-copy-close" aria-label="Close text editor">×</button></div>'+
    '<p class="atlas-copy-explanation">Only the wording changes. Headings, paragraphs, data, links, formatting, and interactions retain their original HTML elements.</p>'+
    '<label for="atlas-copy-text">Revised text</label><textarea id="atlas-copy-text" rows="6" spellcheck="true"></textarea>'+
    '<div class="atlas-copy-panel-actions"><button type="button" id="atlas-copy-save">Save text locally</button><button type="button" id="atlas-copy-revert">Restore this text</button></div>'+
    '<details><summary>Original published wording</summary><p id="atlas-copy-original"></p></details>'+
    '<p class="atlas-copy-panel-footnote">To publish your changes for everyone, download the edit file and upload it here for review. This preview is not a public website editor.</p>';
  document.body.insertBefore(bar, document.querySelector('.hub-header') || document.body.firstChild);
  document.body.append(panel);
  $('atlas-copy-download').addEventListener('click',downloadEdits);
  $('atlas-copy-import').addEventListener('click',()=>$('atlas-copy-file').click());
  $('atlas-copy-file').addEventListener('change',async e=>{await importEdits(e.target.files?.[0]);e.target.value='';});
  $('atlas-copy-reset').addEventListener('click',resetAll);
  $('atlas-copy-exit').addEventListener('click',exitPreview);
  $('atlas-copy-close').addEventListener('click',closePanel);
  $('atlas-copy-save').addEventListener('click',saveCurrent);
  $('atlas-copy-revert').addEventListener('click',revertCurrent);
  $('atlas-copy-text').addEventListener('input',() => {
    const field=byKey.get(activeKey),node=field&&getTarget(field);if(!node)return;
    if(valid(field,$('atlas-copy-text').value)) {
      const value=$('atlas-copy-text').value;
      if (clean(value)===clean(originals.get(field.key)||'')) delete edits[field.key]; else edits[field.key]=value;
      const saved=persist();node.textContent=value;node.dataset.atlasCopyChanged=isOwn(edits,field.key)?'true':'false';
      $('atlas-copy-revert').disabled=!isOwn(edits,field.key);
      $('atlas-copy-count').textContent=availableCount()+' editable passages on this page · '+count()+' saved changes';
      showStatus(saved?'Preview updated and saved in this browser. Not public.':'Preview updated, but local saving is unavailable. Download edits to keep your changes.',!saved);
    }else showStatus('Type nonempty wording within the character limit to preview and save.',true);
  });
  $('atlas-copy-highlights').addEventListener('click',()=>{
    highlightsOn=!highlightsOn;
    document.documentElement.classList.toggle('atlas-copy-highlights-off',!highlightsOn);
    $('atlas-copy-highlights').textContent=highlightsOn?'Hide highlights':'Show highlights';
    if(!highlightsOn)closePanel();
  });
  document.addEventListener('click',e=>{
    if(!highlightsOn)return;
    const node=e.target.closest('[data-atlas-copy-field]');if(!node||e.target.closest('#atlas-copy-toolbar,#atlas-copy-panel'))return;
    e.preventDefault();
    selectField(node.dataset.atlasCopyField);
  });
  document.addEventListener('keydown',e=>{
    if(!highlightsOn || (e.key!=='Enter'&&e.key!==' ') || e.altKey||e.ctrlKey||e.metaKey)return;
    const node=e.target.closest('[data-atlas-copy-field]');
    if(!node || e.target!==node)return;
    e.preventDefault();selectField(node.dataset.atlasCopyField);
  });
  const host=$('main-content')||document.querySelector('main')||document.body;
  const observer=new MutationObserver(scheduleRefresh);
  observer.observe(host,{childList:true,subtree:true});
  window.addEventListener('atlas:view',scheduleRefresh);
  applyFields();
  showStatus(localSaveAvailable?'Select any highlighted text, revise it, and download your edits when finished.':'Browser storage is unavailable. You can still preview text, but download edits to keep them.',!localSaveAvailable);
  window.AtlasCopyEditor=Object.freeze({
    active:true,
    fields:()=>FIELDS.map(f=>({key:f.key,view:f.view,label:f.label})),
    edits:()=>({...edits}),
    select:selectField,
    download:downloadEdits
  });
})();