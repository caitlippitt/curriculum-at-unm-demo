/* A compact proposal preparation studio. Navigation is ephemeral; drafts stay in one project. */
(function () {
  'use strict';
  const D = window.AtlasProposalGuideData, M = window.AtlasProposalGuide, P = window.AtlasProject;
  const host = document.getElementById('proposal-guide');
  if (!host || !D || !M || !P) return;
  const $ = id => document.getElementById(id);
  const controlIds = {type: 'hub-type', level: 'hub-level', gen: 'hub-gen', term: 'hub-term', campus: 'hub-campus', programLevel: 'hub-proglevel'};
  const exampleIndex = new Map();
  const sectionSelection = new Map(), fieldSelection = new Map(), openHelp = new Set(), openOptions = new Set();
  let administrativeOpen = false;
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
  /* Use the actual Kuali-oriented template sections, not a second question taxonomy. */
  function studioState(s = selected()) {
    const key = s.project.id + ':' + s.type;
    const sections = s.template.sections.map(section => ({...section, navTitle: section.title}));
    const preferred = sectionSelection.get(key);
    const activeId = sections.some(section => section.id === preferred) ? preferred : sections[0]?.id || '';
    const active = sections.find(section => section.id === activeId);
    const preferredField = fieldSelection.get(key + ':' + activeId);
    const field = active?.fields.find(item => item.id === preferredField) || active?.fields[0] || null;
    return {...s, studio:{sections}, key, activeId, active, field, fieldId: field?.id || ''};
  }
  function selectSection(id) {
    const s = studioState(); if (!s.studio.sections.some(section => section.id === id)) return false;
    sectionSelection.set(s.key, id); previewOpen = false; render(true);
    const heading = $('pg-section-' + id); heading?.focus({preventScroll:true});
    return true;
  }
  function selectField(id, options = {}) {
    const s = studioState(), section = s.studio.sections.find(group => group.fields.some(field => field.id === id));
    if (!section) return false;
    sectionSelection.set(s.key, section.id); fieldSelection.set(s.key + ':' + section.id, id);
    render(true);
    const input = $('pg-field-' + id);
    if (options.focus !== false) { input?.scrollIntoView({block:'center'}); input?.focus({preventScroll:true}); }
    return true;
  }
  function moveQuestion(direction) {
    const s = studioState(), groupIndex = s.studio.sections.findIndex(section => section.id === s.activeId);
    const group = s.studio.sections[groupIndex + direction];
    if (group) return selectSection(group.id);
    if (direction > 0) showPreview();
    return false;
  }
  function previewText() { const s = selected(); return M.preview(s.project.review.proposal, s.type, s.context, s.project); }
  function notice(text, error = false) {
    message = text; messageError = error;
    const n = $('pg-message'); if (n) { n.textContent = text; n.hidden = !text; n.classList.toggle('pg-error', error); }
  }
  function renderPreviewContent() {
    const container = $('pg-preview-outline'); if (!container) return;
    const s = selected(), t = s.template, draft = s.draft;
    const fragment = document.createDocumentFragment();
    for (const section of t.sections) {
      const group = el('section', undefined, 'pg-preview-group');
      const title = el('h4', section.title); group.append(title);
      for (const field of section.fields) {
        const line = el('div', undefined, 'pg-preview-entry'), label = el('strong', field.label);
        const value = draft.fields[field.id]?.trim(), body = el('p', value || 'Not drafted yet', 'pg-preview-value' + (value ? '' : ' pg-preview-empty'));
        line.append(label, body); group.append(line);
      }
      fragment.append(group);
    }
    container.replaceChildren(fragment);
    const done = t.fields.filter(field => draft.fields[field.id]?.trim()).length;
    const status = $('pg-current-draft');
    if (status) status.textContent = done + ' of ' + t.fields.length + ' fields drafted · content is not verified for submission';
  }
  function saveStatus(status = P.status()) {
    const area = $('pg-preview-text'); if (area) area.value = previewText();
    const s = studioState();
    for (const section of s.studio.sections) {
      const n = host.querySelector('[data-pg-count="' + section.id + '"]');
      if (n) n.textContent = section.fields.filter(f => s.draft.fields[f.id]?.trim()).length + ' / ' + section.fields.length + ' drafted';
    }
    renderPreviewContent();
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
    const routeOpen = $('pg-route-details')?.open === true;
    route.replaceChildren(); route.classList.add('pg-route');
    const band = el('div', undefined, 'pg-route-overview');
    band.append(el('p', 'Indicative review pathway', 'pg-route-label'));
    const steps = el('ol', undefined, 'pg-process-steps');
    for (const [index, step] of t.route.steps.entries()) {
      const item = el('li');
      item.append(el('span', String(index + 1), 'pg-process-number'), el('span', step));
      steps.append(item);
    }
    band.append(steps); route.append(band);
    const disclosure = el('details', undefined, 'pg-route-details'); disclosure.id = 'pg-route-details'; disclosure.open = routeOpen;
    disclosure.append(el('summary', 'Route qualifications and official source'), el('p', t.route.summary));
    if (t.route.notes.length) disclosure.append(el('p', t.route.notes.join(' '), 'pg-route-note'));
    const source = D.sources[t.route.sources[0]], note = el('p', undefined, 'pg-route-source');
    note.append(document.createTextNode(t.route.qualifier + ' '));
    if (source) note.append(externalLink(source.label + ' · ' + source.date, source.url));
    disclosure.append(note); route.append(disclosure);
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
  function publicExamples(f, type) {
    const records = window.AtlasProposalRecordExamples;
    return M.recordExamples(f.id, type, selected().template.options, records || {});
  }
  function exampleNode(f, type) {
    const publicRecords = publicExamples(f, type);
    const examples = [...publicRecords.filter(example => example.primary !== false), ...f.examples, ...publicRecords.filter(example => example.primary === false)];
    const aside = el('aside', undefined, 'pg-example'); aside.dataset.pgExample = f.id;
    const heading = el('p', undefined, 'pg-example-heading'), title = el('strong'), count = el('span'); heading.append(title, count);
    const copy = el('p', undefined, 'pg-example-text'), why = el('p', undefined, 'pg-example-why'), attribution = el('p', undefined, 'pg-example-source'), key = type + ':' + f.id;
    const next = button('Next example', null, () => { exampleIndex.set(key, ((exampleIndex.get(key) || 0) + 1) % examples.length); update(); }, 'pg-example-next');
    next.dataset.pgExampleNext = f.id; next.setAttribute('aria-label', 'More examples for ' + f.label);
    function update() {
      const index = (exampleIndex.get(key) || 0) % examples.length, example = examples[index];
      title.textContent = example.adapted ? example.label : 'Illustrative example: ' + (example.title || 'Drafting approach'); count.textContent = (index + 1) + ' of ' + examples.length;
      copy.textContent = example.text; why.textContent = example.why || ''; why.hidden = !example.why;
      attribution.replaceChildren();
      const source = window.AtlasProposalRecordExamples?.sources?.[example.sourceId];
      if (source) {
        attribution.append(document.createTextNode('Identifying details omitted. '), externalLink(source.label, example.sourceUrl || source.url));
        if (source.documentDate || example.sourceLocator || source.locator) attribution.append(document.createTextNode(' · ' + [source.documentDate, example.sourceLocator || source.locator].filter(Boolean).join(' · ')));
      }
      attribution.hidden = !source;
    }
    update(); aside.append(heading, copy, why, attribution); if (examples.length > 1) aside.append(next); return aside;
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
  function appendSavedText(id, addition, label) {
    const s = selected(), existing = s.draft.fields[id] || '';
    if (existing.includes(addition.trim())) { notice('These ' + label + ' are already included in this response.'); return; }
    const text = existing.trim() ? existing.trimEnd() + '\n\n' + addition : addition;
    write(M.setField(s.project.review.proposal, s.type, id, text));
    const input = $('pg-field-' + id); if (input) { input.value = text; input.focus(); }
    notice('Saved ' + label + ' added. Your existing response has been retained.');
  }
  function addProgramOutcomes() {
    try {
      const outcomes = (P.get().mapping?.outcomes || []).filter(outcome => outcome.statement?.trim());
      if (!outcomes.length) { notice('Add program outcome statements in Design’s Learning outcomes view first.'); return; }
      const rows = outcomes.map(outcome => {
        const label = outcome.label?.trim(), statement = outcome.statement.trim();
        return '- ' + (label && label !== statement ? label + ': ' : '') + statement;
      });
      appendSavedText('program-outcomes', 'Program learning outcomes from Design\n' + rows.join('\n'), 'program outcomes');
    } catch (e) { notice('The program outcomes could not be added: ' + e.message, true); }
  }
  function addConsultationNotes(id) {
    try {
      const notes = P.get().review.consultations.trim();
      if (!notes) { notice('Record consultation notes in Collaborate or in Planning notes and comparison first.'); return; }
      appendSavedText(id, 'Saved consultation notes\n' + notes, 'consultation notes');
    } catch (e) { notice('The consultation notes could not be added: ' + e.message, true); }
  }
  function fieldNode(f, draft, type, administrative = false) {
    const article = el('article', undefined, 'pg-field'); article.dataset.pgFieldBlock = f.id;
    if (administrative) article.classList.add('pg-administrative-field');
    else article.dataset.pgActiveField = f.id;
    const pedagogy = window.AtlasProposalPedagogy || {}, publicSample = publicExamples(f, type).find(example => example.primary !== false);
    const micro = M.microGuide(f, pedagogy, publicSample || (f.id === 'justification' ? f.examples[0] : null));
    const label = el('label', f.label, 'pg-field-label'); label.htmlFor = 'pg-field-' + f.id;
    const help = el('p', administrative ? f.help : micro.principle, 'pg-field-help'); help.id = 'pg-help-' + f.id; help.dataset.pgHelp = f.id;
    const check = el('p', undefined, 'pg-self-check'); check.id = 'pg-check-' + f.id; check.dataset.pgSelfCheck = f.id;
    check.append(el('strong', 'Check: '), document.createTextNode(micro.selfCheck));
    article.append(label);
    if (f.planningNote) { const scope = el('span', f.planningNote.startsWith('Supporting') ? 'Supporting proposal content' : f.planningNote.startsWith('Published') ? 'Scope varies by program' : 'Atlas planning prompt', 'pg-planning-note'); scope.dataset.pgPlanningNote = ''; article.append(scope); }
    article.append(help);
    const grid = el('div', undefined, 'pg-response-layout'), response = el('div', undefined, 'pg-response');
    const input = el(f.kind === 'short' ? 'input' : 'textarea');
    input.id = 'pg-field-' + f.id; input.dataset.pgField = f.id; input.value = draft.fields[f.id] || '';
    if (f.kind === 'short') input.type = 'text'; else input.rows = 4;
    input.setAttribute('aria-describedby', help.id + (administrative ? '' : ' ' + check.id));
    input.placeholder = f.kind === 'short' ? 'Your response' : 'Draft the key points…';
    input.addEventListener('input', () => saveField(f.id, input.value));
    response.append(input);
    if (f.action === 'program-map') {
      const row = el('div', undefined, 'pg-field-actions'); row.append(button('Use program map', 'pg-use-program-map', () => addProgramMap(f.id)));
      row.append(el('span', 'Append your current Atlas map.')); response.append(row);
    }
    if (f.id === 'program-outcomes') {
      const row = el('div', undefined, 'pg-field-actions'); row.append(button('Use saved program outcomes', 'pg-use-program-outcomes', addProgramOutcomes));
      row.append(el('span', 'Append the statements recorded in Design.')); response.append(row);
    }
    if (['duplication','program-duplication'].includes(f.id)) {
      const row = el('div', undefined, 'pg-field-actions'); row.append(button('Use consultation notes', 'pg-use-consultations', () => addConsultationNotes(f.id)));
      row.append(el('span', 'Append your saved consultation notes.')); response.append(row);
    }
    grid.append(response);
    if (micro.example && !administrative) {
      const sample = el('aside', undefined, 'pg-micro-example'); sample.dataset.pgMicroExample = f.id;
      sample.append(el('strong', micro.example.label), el('p', micro.example.text));
      if (micro.example.adapted) sample.append(el('small', 'Identifying details omitted; source in the guidance below.'));
      grid.append(sample);
    } else grid.classList.add('pg-no-example');
    article.append(grid); if (!administrative) article.append(check);
    const more = el('details', undefined, 'pg-field-more'), key = type + ':' + f.id; more.dataset.pgHelpDetails = f.id;
    more.open = openHelp.has(key); more.addEventListener('toggle', () => { if (more.open) openHelp.add(key); else openHelp.delete(key); });
    more.append(el('summary', administrative ? 'Field guidance' : 'More guidance and examples'));
    if (f.planningNote) more.append(el('p', f.planningNote, 'pg-scope-detail'));
    const detail = el('p', f.detail, 'pg-field-detail'); detail.id = 'pg-detail-' + f.id; more.append(detail);
    if (f.examples.length || publicExamples(f, type).length) more.append(exampleNode(f, type));
    more.append(sourceNode(f.source));
    for (const id of micro.sourceIds) {
      const source = pedagogy.sources[id], link = el('p', undefined, 'pg-research-source'); link.dataset.pgResearchSource = id;
      link.append(document.createTextNode((source.scope || 'Pedagogical guidance') + ' · '), externalLink(source.label, source.url)); more.append(link);
    }
    article.append(more); return article;
  }
  function jump(id) { const n = $(id); if (!n) return; n.scrollIntoView({block: 'start', behavior: 'auto'}); n.focus({preventScroll: true}); }
  /* The formatted draft is always visible; the toolbar takes the reader to it. */
  function applyPreview() {
    const preview = $('pg-preview'); if (preview) preview.hidden = false;
    if ($('pg-preview-text')) $('pg-preview-text').value = previewText();
    renderPreviewContent();
  }
  function showPreview() {
    previewOpen = true;
    applyPreview();
    $('pg-preview')?.scrollIntoView({block:'nearest'});
    $('pg-preview-heading')?.focus({preventScroll:true});
  }
  async function copyPreview() {
    const text = previewText();
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text); notice('Proposal draft copied. Review the responses before entering them in Kuali.');
    } catch (_) {
      previewOpen = true; applyPreview();
      const raw = host.querySelector('.pg-preview-plain'); if (raw) raw.open = true;
      const textArea = $('pg-preview-text'); textArea?.focus(); textArea?.select();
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
    const s = studioState(), t = s.template;
    const next = JSON.stringify([s.project.id, s.type, s.context, s.draft.options, t.fields.map(f => f.id), s.activeId]);
    if (!force && next === signature) {
      for (const input of host.querySelectorAll('[data-pg-field]')) if (document.activeElement !== input) input.value = s.draft.fields[input.dataset.pgField] || '';
      saveStatus(); return;
    }
    if (currentType && currentType !== s.type) { previewOpen = false; message = ''; messageError = false; }
    currentType = s.type; signature = next;
    host.replaceChildren(); host.classList.add('proposal-guide', 'pg-workspace'); renderRoute(t);

    const intro = el('div', undefined, 'pg-intro'), heading = el('h2', 'Build your Kuali proposal'); heading.id = 'pg-heading';
    intro.append(heading, el('p', 'Choose a section to edit all of its fields. Your complete working proposal stays visible alongside the editor.', 'pg-studio-lead'));
    const allOptions = t.sections.flatMap(section => section.options);
    if (allOptions.length) {
      const settings = el('div', undefined, 'pg-proposal-settings');
      settings.append(el('h3', 'Choices that shape this proposal'));
      const group = el('div', undefined, 'pg-options pg-inline-options');
      for (const option of allOptions) group.append(optionNode(option));
      settings.append(group); intro.append(settings);
    }
    const toolbar = el('div', undefined, 'pg-toolbar');
    toolbar.append(button('View complete draft', 'pg-preview-toggle', showPreview));
    intro.append(toolbar);
    const msg = el('p', message, 'pg-message' + (messageError ? ' pg-error' : '')); msg.id = 'pg-message';
    msg.setAttribute('role', 'status'); msg.hidden = !message; intro.append(msg);
    host.append(intro);

    const layout = el('div', undefined, 'pg-studio'); layout.id = 'pg-studio';
    const nav = el('nav', undefined, 'pg-nav'); nav.id = 'pg-nav'; nav.setAttribute('aria-label', 'Kuali proposal sections');
    nav.append(el('p', 'Proposal sections', 'pg-nav-label'));
    const links = el('div', undefined, 'pg-nav-links');
    for (const [index, section] of s.studio.sections.entries()) {
      const tab = button(undefined, 'pg-open-' + section.id, () => selectSection(section.id), 'pg-jump');
      tab.dataset.pgSection = section.id;
      tab.setAttribute('aria-controls', 'pg-active-section');
      if (section.id === s.activeId) tab.setAttribute('aria-current', 'step');
      const number = el('span', String(index + 1), 'pg-section-number');
      const name = el('strong', section.title), count = el('small'); count.dataset.pgCount = section.id;
      tab.append(number, name, count); links.append(tab);
    }
    nav.append(links); layout.append(nav);

    const editor = el('div', undefined, 'pg-editor'); editor.id = 'pg-editor';
    if (s.active) {
      const section = s.active;
      const block = el('section', undefined, 'pg-section'), title = el('h3', section.title);
      title.id = 'pg-section-' + section.id; title.tabIndex = -1;
      block.id = 'pg-active-section'; block.dataset.pgActiveSection = section.id;
      block.setAttribute('aria-labelledby', title.id);
      const top = el('div', undefined, 'pg-section-intro');
      top.append(title, el('p', 'Fields for this proposal type, organized to match the applicable Kuali guidance.'));
      block.append(top);
      for (const field of section.fields) block.append(fieldNode(field, s.draft, s.type));
      if (!section.fields.length) block.append(el('p', 'No narrative fields in this section. Review the choices above.', 'pg-empty-section'));
      editor.append(block);
      const index = s.studio.sections.findIndex(item => item.id === s.activeId);
      const footer = el('div', undefined, 'pg-section-actions');
      if (index > 0) footer.append(button('Previous section', 'pg-previous-section', () => moveQuestion(-1)));
      if (index < s.studio.sections.length - 1) footer.append(button('Next section', 'pg-next-section', () => moveQuestion(1)));
      else footer.append(button('Review complete draft', 'pg-review-last', showPreview));
      editor.append(footer);
    }
    layout.append(editor);

    const preview = el('aside', undefined, 'pg-preview'); preview.id = 'pg-preview';
    preview.setAttribute('aria-label', 'Live proposal preview');
    const ph = el('h3', 'Your proposal at a glance'); ph.id = 'pg-preview-heading'; ph.tabIndex = -1;
    const status = el('p', '', 'pg-preview-status'); status.id = 'pg-current-draft';
    const previewNote = el('p', 'Working draft, not a Kuali submission. Your responses are distinct from examples and official requirements.', 'pg-preview-note');
    const outline = el('div', undefined, 'pg-preview-outline'); outline.id = 'pg-preview-outline';
    const exportActions = el('div', undefined, 'pg-export-actions');
    exportActions.append(button('Copy proposal', 'pg-copy', copyPreview), button('Download draft', 'pg-download', downloadPreview));
    const raw = el('details', undefined, 'pg-preview-plain');
    raw.append(el('summary', 'View complete plain-text export'));
    const pl = el('label', 'Plain-text proposal draft'); pl.htmlFor = 'pg-preview-text';
    const pt = el('textarea'); pt.id = 'pg-preview-text'; pt.readOnly = true; pt.rows = 12;
    raw.append(pl, pt);
    preview.append(ph, status, previewNote, outline, exportActions, raw);
    layout.append(preview); host.append(layout);

    const sources = el('details', undefined, 'pg-sources');
    sources.append(el('summary', 'Official forms, guidance and source documentation'));
    const note = el('p', D.note, 'pg-source-note'); note.dataset.pgGuidanceNote = '';
    sources.append(note, el('p', t.intro), el('p', D.institutionalScope));
    const list = el('ul');
    for (const id of new Set([t.source, 'flow', ...t.fields.map(f => f.source)])) {
      const source = D.sources[id];
      if (source) { const item = el('li'); item.append(externalLink(source.label, source.url), document.createTextNode(' · ' + source.date + ' · ' + source.scope)); list.append(item); }
    }
    sources.append(list, el('p', 'Official Kuali remains the system of record. Confirm current fields, required attachments, review route and deadlines before submission.'));
    host.append(sources);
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
  window.AtlasProposalGuideApp = Object.freeze({render, activeTemplate: () => JSON.parse(JSON.stringify(selected().template)), activeSection: () => studioState().activeId, activeField: () => studioState().fieldId, selectSection, selectField,
    sectionForField: id => studioState().studio.sections.find(section => section.fields.some(field => field.id === id))?.id || null,
    sectionForOption: id => studioState().studio.sections.find(section => section.options.some(option => option.id === id))?.id || null,
    previewText, state: () => ({type: currentType, activeSection:studioState().activeId, activeField:studioState().fieldId, previewOpen, proposal: P.get().review.proposal})});
})();
