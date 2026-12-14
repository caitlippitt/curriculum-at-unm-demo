/* One continuous, locally saved proposal worksheet. External forms remain in Kuali. */
(function () {
  'use strict';
  const D = window.AtlasProposalGuideData, M = window.AtlasProposalGuide, P = window.AtlasProject;
  const host = document.getElementById('proposal-guide');
  if (!host || !D || !M || !P) return;
  const $ = id => document.getElementById(id);
  const controlIds = {type: 'hub-type', level: 'hub-level', gen: 'hub-gen', term: 'hub-term', campus: 'hub-campus', programLevel: 'hub-proglevel'};
  const exampleIndex = new Map();
  let signature = '', currentType = '', previewOpen = false, internalWrite = false, message = '', messageError = false;
  function el(tag, text, className) {
    const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (className) n.className = className; return n;
  }
  function button(text, id, action, className) {
    const n = el('button', text, className); n.type = 'button'; if (id) n.id = id; if (action) n.addEventListener('click', action); return n;
  }
  function externalLink(text, href) { const n = el('a', text); n.href = href; n.target = '_blank'; n.rel = 'noopener noreferrer'; return n; }
  function context(project = P.get()) {
    return Object.fromEntries(Object.entries(controlIds).map(([key, id]) => [key, $(id)?.value || project.review.process[key] || '']));
  }
  function selected(project = P.get()) {
    const c = context(project), type = D.types.some(t => t.id === c.type) ? c.type : 'newcourse';
    const draft = project.review.proposal.drafts[type] || {fields: {}, options: {}};
    return {project, type, draft, context: c, template: M.template(type, c, draft.options)};
  }
  function previewText() { const s = selected(); return M.preview(s.project.review.proposal, s.type, s.context, s.project); }
  function notice(text, error = false) {
    message = text; messageError = error;
    const n = $('pg-message'); if (n) { n.textContent = text; n.hidden = !text; n.classList.toggle('pg-error', error); }
  }
  function saveStatus(status = P.status()) {
    const n = $('pg-save-status'); if (n) { n.textContent = status.message; n.dataset.state = status.state; }
    if (previewOpen && $('pg-preview-text')) $('pg-preview-text').value = previewText();
  }
  function write(record) {
    internalWrite = true;
    try { P.update('review', {proposal: record}); saveStatus(); }
    finally { internalWrite = false; }
  }
  function saveField(id, value) {
    try { const s = selected(); write(M.setField(s.project.review.proposal, s.type, id, value)); if (messageError) notice(''); }
    catch (e) { notice('This response could not be saved: ' + e.message, true); }
  }
  function sourceNode(id) {
    const source = D.sources[id], n = el('p', undefined, 'pg-field-source'); n.dataset.pgSource = id;
    if (source) n.append(el('span', source.scope + ' · '), externalLink(source.label + ' (' + source.date + ')', source.url));
    return n;
  }
  function renderRoute(t) {
    for (const id of Object.values(controlIds)) {
      const label = $(id)?.closest('label'); if (label) label.hidden = !t.visibleControls.includes(id);
    }
    const route = $('hub-path-result'); if (!route) return;
    route.replaceChildren(); route.classList.add('pg-route');
    route.append(el('h3', 'Published approval route'), el('p', t.route.summary));
    const list = el('ol', undefined, 'pg-route-steps'); for (const step of t.route.steps) list.append(el('li', step)); route.append(list);
    if (t.route.notes.length) route.append(el('p', t.route.notes.join(' '), 'pg-route-note'));
    const source = D.sources[t.route.sources[0]], note = el('p', undefined, 'pg-route-source');
    note.append(document.createTextNode(t.route.qualifier + ' '));
    if (source) note.append(externalLink(source.label + ' · ' + source.date, source.url));
    route.append(note);
  }
  function optionNode(o) {
    const wrap = el('div', undefined, 'pg-option'), id = 'pg-option-' + o.id, label = el('label', o.label); label.htmlFor = id;
    const select = el('select'); select.id = id; select.dataset.pgOption = o.id;
    for (const [value, text] of o.values) { const option = el('option', text); option.value = value; select.append(option); }
    select.value = o.value;
    const help = el('p', o.help, 'pg-option-help'); help.id = id + '-help'; select.setAttribute('aria-describedby', help.id);
    select.addEventListener('change', () => {
      try { const s = selected(); write(M.setOption(s.project.review.proposal, s.type, o.id, select.value)); render(true); $(id)?.focus(); }
      catch (e) { notice('This selection could not be saved: ' + e.message, true); }
    });
    wrap.append(label, select, help); return wrap;
  }
  function exampleNode(f, type) {
    const aside = el('aside', undefined, 'pg-example'); aside.dataset.pgExample = f.id;
    const heading = el('p', undefined, 'pg-example-heading'), title = el('strong'), count = el('span'); heading.append(title, count);
    const copy = el('p', undefined, 'pg-example-text'), why = el('p', undefined, 'pg-example-why'), key = type + ':' + f.id;
    const next = button('More examples', null, () => { exampleIndex.set(key, ((exampleIndex.get(key) || 0) + 1) % f.examples.length); update(); }, 'pg-example-next');
    next.dataset.pgExampleNext = f.id; next.setAttribute('aria-label', 'More examples for ' + f.label);
    function update() {
      const index = exampleIndex.get(key) || 0, example = f.examples[index % f.examples.length];
      title.textContent = 'Example: ' + example.title; count.textContent = (index + 1) + ' of ' + f.examples.length;
      copy.textContent = example.text; why.textContent = 'Why this works: ' + example.why;
    }
    update(); aside.append(heading, copy, why); if (f.examples.length > 1) aside.append(next); return aside;
  }
  function addProgramMap(id) {
    try {
      const project = P.get();
      if (!project.degree) { notice('Build or load a program map in Design first, then use this button to add it to your requirements draft.'); return; }
      const summary = window.AtlasProgramMapApp?.summary?.() || window.AtlasProgramMap?.toText(project, {analysis: window.AtlasProgramConnections?.analysis, directory: window.AtlasProgramDirectory});
      if (!summary) { notice('The program map is not available yet. Open Design and prepare the map first.'); return; }
      const s = selected(), existing = s.draft.fields[id] || '';
      if (existing.includes(summary.trim())) { notice('This version of the program map is already in the requirements draft.'); return; }
      const addition = 'Working program map for review\n' + summary.trim() + '\n\nReview the map and translate the final requirements into the current Kuali rule fields.';
      const text = existing.trim() ? existing.trimEnd() + '\n\n' + addition : addition;
      write(M.setField(s.project.review.proposal, s.type, id, text));
      const input = $('pg-field-' + id); if (input) { input.value = text; input.focus(); }
      notice('Program map added to your requirements draft. Existing text has been retained.');
    } catch (e) { notice('The map could not be added: ' + e.message, true); }
  }
  function fieldNode(f, draft, type) {
    const article = el('article', undefined, 'pg-field'); article.dataset.pgFieldBlock = f.id;
    const label = el('label', f.label, 'pg-field-label'); label.htmlFor = 'pg-field-' + f.id;
    const help = el('p', f.help, 'pg-field-help'); help.id = 'pg-help-' + f.id; help.dataset.pgHelp = f.id;
    const detail = el('p', f.detail, 'pg-field-detail'); detail.id = 'pg-detail-' + f.id;
    article.append(label);
    if (f.planningNote) { const scope = el('p', f.planningNote, 'pg-planning-note'); scope.dataset.pgPlanningNote = ''; article.append(scope); }
    article.append(help, detail);
    const grid = el('div', undefined, 'pg-response-layout'), response = el('div', undefined, 'pg-response');
    const input = el(f.kind === 'short' ? 'input' : 'textarea');
    input.id = 'pg-field-' + f.id; input.dataset.pgField = f.id; input.value = draft.fields[f.id] || '';
    if (f.kind === 'short') input.type = 'text'; else input.rows = 5;
    input.setAttribute('aria-describedby', help.id + ' ' + detail.id);
    input.placeholder = f.kind === 'short' ? 'Your response' : 'Draft your response here…';
    input.addEventListener('input', () => saveField(f.id, input.value));
    const caption = el('span', 'Your draft response', 'pg-response-caption'); caption.setAttribute('aria-hidden', 'true'); response.append(caption, input);
    if (f.action === 'program-map') {
      const row = el('div', undefined, 'pg-field-actions'); row.append(button('Use program map', 'pg-use-program-map', () => addProgramMap(f.id)));
      row.append(el('span', 'Adds the current map from Design; review its rules before entering them in Kuali.')); response.append(row);
    }
    grid.append(response); if (f.examples.length) grid.append(exampleNode(f, type)); else grid.classList.add('pg-no-example');
    article.append(grid, sourceNode(f.source)); return article;
  }
  function jump(id) { const n = $(id); if (!n) return; n.scrollIntoView({block: 'start', behavior: 'auto'}); n.focus({preventScroll: true}); }
  function applyPreview() {
    const preview = $('pg-preview'), editor = $('pg-editor'), nav = $('pg-nav'), toggle = $('pg-preview-toggle');
    if (preview) preview.hidden = !previewOpen; if (editor) editor.hidden = previewOpen; if (nav) nav.hidden = previewOpen;
    if (toggle) { toggle.textContent = previewOpen ? 'Return to worksheet' : 'Preview proposal'; toggle.setAttribute('aria-expanded', String(previewOpen)); }
    if (previewOpen && $('pg-preview-text')) $('pg-preview-text').value = previewText();
  }
  function showPreview() { previewOpen = !previewOpen; applyPreview(); if (previewOpen) $('pg-preview-heading')?.focus(); }
  async function copyPreview() {
    const text = previewText();
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text); notice('Proposal draft copied. Review the responses before entering them in Kuali.');
    } catch (_) {
      previewOpen = true; applyPreview(); const textArea = $('pg-preview-text'); textArea?.focus(); textArea?.select();
      notice('The browser could not copy automatically. The proposal text is selected below; use your keyboard’s Copy command.');
    }
  }
  function downloadPreview() {
    const s = selected(), text = previewText(), blob = new Blob([text], {type: 'text/plain;charset=utf-8'}), url = URL.createObjectURL(blob);
    const link = el('a'); link.href = url; link.download = 'atlas-' + s.type + '-proposal-draft.txt';
    document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice('Proposal draft downloaded. Use Download project to keep the complete Atlas project with all proposal drafts.');
  }
  function render(force = false) {
    const s = selected(), t = s.template, next = JSON.stringify([s.project.id, s.type, s.context, s.draft.options, t.fields.map(f => f.id)]);
    if (!force && next === signature) {
      for (const input of host.querySelectorAll('[data-pg-field]')) if (document.activeElement !== input) input.value = s.draft.fields[input.dataset.pgField] || '';
      saveStatus(); return;
    }
    if (currentType && currentType !== s.type) { previewOpen = false; message = ''; messageError = false; }
    currentType = s.type; signature = next; host.replaceChildren(); host.classList.add('proposal-guide'); renderRoute(t);
    const intro = el('div', undefined, 'pg-intro'), heading = el('h2', t.label + ' proposal worksheet'); heading.id = 'pg-heading';
    intro.append(heading, el('p', t.intro));
    const note = el('p', D.note, 'pg-source-note'); note.dataset.pgGuidanceNote = ''; intro.append(note);
    const basic = t.sections.flatMap(v => v.options).filter(o => ['stage', 'program-kind', 'program-change-kind'].includes(o.id));
    if (basic.length) { const group = el('div', undefined, 'pg-preparation-options'); for (const o of basic) group.append(optionNode(o)); intro.append(group); }
    const toolbar = el('div', undefined, 'pg-toolbar'), toggle = button('Preview proposal', 'pg-preview-toggle', showPreview);
    toggle.setAttribute('aria-controls', 'pg-preview'); toggle.setAttribute('aria-expanded', String(previewOpen));
    toolbar.append(toggle, button('Copy proposal', 'pg-copy', copyPreview), button('Download draft', 'pg-download', downloadPreview));
    const status = el('p', undefined, 'pg-save-status'); status.id = 'pg-save-status'; status.setAttribute('role', 'status');
    const msg = el('p', message, 'pg-message' + (messageError ? ' pg-error' : '')); msg.id = 'pg-message'; msg.setAttribute('role', 'status'); msg.hidden = !message;
    intro.append(toolbar, status, msg); host.append(intro);
    const nav = el('nav', undefined, 'pg-nav'); nav.id = 'pg-nav'; nav.setAttribute('aria-label', 'Proposal worksheet sections');
    nav.append(el('p', 'Go to a section', 'pg-nav-label')); const links = el('div', undefined, 'pg-nav-links');
    for (const section of t.sections) links.append(button(section.title, null, () => jump('pg-section-' + section.id), 'pg-jump'));
    nav.append(links); host.append(nav);
    const editor = el('div', undefined, 'pg-editor'); editor.id = 'pg-editor';
    for (const section of t.sections) {
      const block = el('section', undefined, 'pg-section'), title = el('h3', section.title); title.id = 'pg-section-' + section.id; title.tabIndex = -1;
      block.setAttribute('aria-labelledby', title.id); block.append(title);
      const inlineOptions = section.options.filter(o => !['stage', 'program-kind', 'program-change-kind'].includes(o.id));
      if (inlineOptions.length) { const group = el('div', undefined, 'pg-options'); for (const o of inlineOptions) group.append(optionNode(o)); block.append(group); }
      for (const f of section.fields) block.append(fieldNode(f, s.draft, s.type)); editor.append(block);
    }
    host.append(editor);
    const preview = el('section', undefined, 'pg-preview'); preview.id = 'pg-preview'; preview.hidden = true;
    const ph = el('h3', 'Proposal preview'); ph.id = 'pg-preview-heading'; ph.tabIndex = -1;
    const pl = el('label', 'Draft text to review and copy'); pl.htmlFor = 'pg-preview-text';
    const pt = el('textarea'); pt.id = 'pg-preview-text'; pt.readOnly = true; pt.rows = 25;
    const previewNote = el('p', 'This preview contains your responses and any retained responses outside the current selection. Illustrative examples are excluded. Complete the final form and attach files in Kuali.', 'pg-preview-note'); previewNote.id = 'pg-preview-note'; pt.setAttribute('aria-describedby', previewNote.id);
    preview.append(ph, previewNote, pl, pt, button('Return to worksheet', 'pg-preview-return', () => { previewOpen = false; applyPreview(); $('pg-preview-toggle')?.focus(); })); host.append(preview);
    const sources = el('details', undefined, 'pg-sources'); sources.append(el('summary', 'Sources and scope of this guidance'), el('p', D.institutionalScope));
    const list = el('ul'); for (const id of new Set([t.source, 'flow', ...t.fields.map(f => f.source)])) {
      const source = D.sources[id]; if (source) { const item = el('li'); item.append(externalLink(source.label, source.url), document.createTextNode(' · ' + source.date + ' · ' + source.scope)); list.append(item); }
    }
    sources.append(list, el('p', 'Public guidance reviewed December 14, 2026. This worksheet does not connect to Kuali. Drafts stay with the current Atlas project; each proposal type keeps its own responses.')); host.append(sources);
    applyPreview(); saveStatus();
  }
  const selector = $('hub-type');
  if (selector) {
    for (const t of D.types) if (!Array.from(selector.options).some(o => o.value === t.id)) { const o = el('option', t.label); o.value = t.id; selector.append(o); }
    const savedType = P.get().review.process.type; if (D.types.some(t => t.id === savedType)) selector.value = savedType;
  }
  if (window.AtlasHub) window.AtlasHub.refreshReview = () => render(true);
  for (const id of Object.values(controlIds)) $(id)?.addEventListener('change', () => render());
  P.subscribe((project, status) => { if (internalWrite) saveStatus(status); else render(); });
  window.AtlasProposalGuideApp = Object.freeze({render, activeTemplate: () => JSON.parse(JSON.stringify(selected().template)), previewText, state: () => ({type: currentType, previewOpen, proposal: P.get().review.proposal})});
})();
