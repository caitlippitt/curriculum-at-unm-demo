/* Institutional connections, with published evidence and explicit comparison scopes. */
(function () {
  'use strict';
  const host = document.getElementById('programConnections');
  if (!host || !window.AtlasConnectionAnalysis || !window.AtlasConnectionEvidence) return;
  const directory = window.AtlasProgramDirectory, hierarchy = window.AtlasProgramHierarchy.build(directory);
  const byId = new Map(directory.map(record => [record.id, record]));
  // Home retains its exact-code explorer. Editorial links do not select candidates.
  const model = window.AtlasProgramConnectionsModel.create(directory, window.AtlasVisualCourseReferences, hierarchy, {links: []});
  const analysis = window.AtlasConnectionAnalysis.create(directory, window.AtlasConnectionEvidence, hierarchy);
  const get = id => document.getElementById(id);
  const el = (tag, text, cls) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (cls) node.className = cls; return node; };
  const campusLabel = window.AtlasProgramHierarchy.campusLabel;
  const arr = value => Array.isArray(value) ? value : value instanceof Map ? [...value.values()] : [];
  const size = value => Array.isArray(value) ? value.length : Number(value) || 0;
  const pct = value => Number.isFinite(value) ? (100 * value).toFixed(1) + '%' : 'Not available';
  const requirements = id => '?program=' + encodeURIComponent(id) + '#view=program';
  const unitKey = unit => unit.key || unit.id;
  const unitName = unit => unit.label || unit.name || unit.department || unit.key;
  const defaultProgram = model.programs.find(p => p.campus === 'Main + North Campus' && p.level === 'Undergraduate degrees') || model.programs[0];
  const state = {view: 'program', programId: defaultProgram?.id || '', concentrationId: '', unitId: '', campus: 'same', level: 'same', mode: 'both', includeGeneralEducation: false, all: false, selectedId: '', selectedUnit: '', selectedFrom: ''};
  let result = null, currentItem = null, renderedKey = '';
  const roleNames = {required: 'Required', choice: 'Specified choice', elective: 'Elective', unresolved: 'Role needs review', concentration: 'Concentration-specific'};
  const option = (value, label) => new Option(label, value);
  const parentOf = id => hierarchy.parentById.get(id) || byId.get(id);
  const programName = id => byId.get(id)?.name || id;
  const occurrences = course => arr(course?.occurrences || course?.references);
  function sourceLink(id, text) { const a = el('a', text || programName(id)); a.href = requirements(id); return a; }
  function roleText(course) {
    if (!course) return 'Not captured';
    const role = course.requiredInScope ? 'required' : course.role;
    return (course.concentrationDependent ? 'Concentration-specific · ' : '') + (roleNames[role] || 'Role needs review') + (course.generalEducation ? ' · General Education' : '') + (course.supporting ? ' · supporting course' : '');
  }
  function populate() {
    const query = get('pcSearch').value.trim().toLowerCase();
    const programs = model.programs.filter(p => p.id === state.programId || !query || [p.name, p.department, p.unit, campusLabel(p.campus)].join(' ').toLowerCase().includes(query));
    get('pcProgram').replaceChildren(...programs.map(p => option(p.id, p.name + ' · ' + campusLabel(p.campus)))); get('pcProgram').value = state.programId;
    const parent = parentOf(state.programId), children = parent ? hierarchy.childrenOf(parent) : [];
    get('pcConcentration').replaceChildren(option('', 'Overall program'), ...children.map(c => option(c.id, c.name)));
    if (!children.some(c => c.id === state.concentrationId)) state.concentrationId = '';
    get('pcConcentration').value = state.concentrationId; get('pcConcentrationField').hidden = state.view !== 'program' || !children.length;
    const units = analysis.units.filter(u => unitKey(u) === state.unitId || !query || [unitName(u), u.college, u.unit, u.department, campusLabel(u.campus)].join(' ').toLowerCase().includes(query));
    get('pcUnit').replaceChildren(...units.map(u => option(unitKey(u), unitName(u) + ' · ' + campusLabel(u.campus))));
    if (!state.unitId && units.length) state.unitId = unitKey(units[0]); get('pcUnit').value = state.unitId;
    get('pcView').value = state.view; get('pcProgramField').hidden = state.view !== 'program'; get('pcUnitField').hidden = state.view !== 'unit'; get('pcLevelField').hidden = state.view === 'unit';
    get('pcCampus').value = state.campus; get('pcLevel').value = state.level; get('pcMode').value = state.mode; get('pcGenEd').checked = state.includeGeneralEducation;
  }
  function options() { return {kind: state.view, campus: state.campus, level: state.view === 'unit' ? 'all' : state.level, includeGeneralEducation: state.includeGeneralEducation, mode: state.mode, limit: 8, all: state.all}; }
  function routeUrl() {
    const url = new URL(location.href); url.searchParams.set('connectionsFor', state.concentrationId || state.programId);
    for (const [key, value, fallback] of [['connectionsView', state.view, 'program'], ['connectionsUnit', state.view === 'unit' ? state.unitId : '', ''], ['connectionsCampus', state.campus, 'same'], ['connectionsLevel', state.level, 'same'], ['connectionsMode', state.mode, 'both'], ['connectionsGenEd', state.includeGeneralEducation ? '1' : '', ''], ['connectionsAll', state.all ? '1' : '', '']]) {
      if (value !== fallback) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    if (state.selectedId) url.searchParams.set('connection', state.selectedId); else url.searchParams.delete('connection');
    if (state.selectedUnit) url.searchParams.set('connectionUnit', state.selectedUnit); else url.searchParams.delete('connectionUnit');
    if (state.selectedFrom) url.searchParams.set('connectionFrom', state.selectedFrom); else url.searchParams.delete('connectionFrom');
    url.hash = 'view=collaboration'; return url;
  }
  function writeRoute() {
    const url = routeUrl(); if (url.href !== location.href) history.pushState(null, '', url);
    if (state.view === 'program') window.dispatchEvent(new CustomEvent('atlas:connection', {detail: {programId: state.programId, relatedId: state.selectedId}}));
  }
  const candidateId = item => item.program?.id || item.match?.right?.id || '';
  function basisText(match) {
    const n = size(match?.shared), language = match?.language;
    return [n ? n + ' shared course reference' + (n === 1 ? '' : 's') : '', language?.qualified ? 'Related catalog language' : ''].filter(Boolean).join(' · ');
  }
  function card(item) {
    const button = el('button', undefined, 'pc-node'); button.type = 'button'; button.dataset.pcProgram = candidateId(item); button.dataset.pcUnit = unitKey(item.unit);
    button.setAttribute('aria-controls', 'pcDetail'); button.setAttribute('aria-pressed', 'false');
    button.append(el('strong', unitName(item.unit)), el('span', (state.view === 'unit' ? 'Example program: ' : '') + (item.program?.name || item.match?.right?.name || ''), 'pc-award'), el('span', basisText(item.match), 'pc-basis'));
    const required = size(item.match?.requiredBoth);
    if (required) button.append(el('span', required + (state.view === 'unit' ? ' required in programs on both sides' : ' required in both selected curricula'), 'pc-required'));
    if (item.unit.campus !== result.focus?.campus) button.append(el('small', campusLabel(item.unit.campus)));
    return button;
  }
  function sourceEvidence(course, profile) {
    const body = el('div', undefined, 'pc-source-contexts'), seen = new Set();
    for (const ref of occurrences(course)) {
      const id = ref.recordId || ref.sourceRecord || ref.programId || profile.id, key = id + ':' + (ref.role || '');
      if (seen.has(key)) continue; seen.add(key);
      const row = el('p', undefined, 'pc-small'); row.append(sourceLink(id, ref.concentration ? ref.programName + ' · ' + ref.recordName : ref.programName || ref.recordName || programName(id)));
      if (ref.level) row.append(document.createTextNode(' · ' + ref.level));
      row.append(document.createTextNode(' · ' + (roleNames[ref.role] || 'Role needs review') + (ref.conditional ? ' within this concentration' : '')));
      const contexts = arr(ref.contexts || course.contexts), shownContexts = new Set();
      for (const context of contexts) {
        const key = JSON.stringify([context.field, context.role, context.path]);
        if (shownContexts.has(key) || !context.path?.length) continue; shownContexts.add(key);
        const label = [context.field, context.role ? roleNames[context.role] || 'Role needs review' : ''].filter(Boolean).join(' · ');
        row.append(el('span', (label ? label + ': ' : '') + context.path.join(' → '), 'pc-rule-path'));
      }
      body.append(row);
    }
    if (!body.childNodes.length) {
      body.append(sourceLink(profile.id, profile.name));
      for (const ctx of arr(course?.contexts).slice(0, 2)) if (ctx.path?.length) body.append(el('p', ctx.path.join(' → '), 'pc-rule-path'));
    }
    return body;
  }
  function courseList(match) {
    const list = get('pcCourseList'); list.replaceChildren();
    for (const shared of arr(match.shared)) {
      const left = shared.left || shared.a, right = shared.right || shared.b, li = el('li'); li.append(el('strong', shared.code || shared));
      const roles = el('div', undefined, 'pc-course-roles'); roles.append(el('span', 'Starting curriculum: ' + roleText(left)), el('span', 'Related curriculum: ' + roleText(right))); li.append(roles);
      const details = el('details'); details.append(el('summary', 'Requirement context and programs'), sourceEvidence(left, match.left), sourceEvidence(right, match.right)); li.append(details); list.append(li);
    }
    if (!list.childNodes.length) list.append(el('li', 'No exact shared course code is captured for this comparison.'));
  }
  function renderLanguage(match) {
    const body = get('pcLanguage'); body.replaceChildren(); const language = match.language || {};
    if (!language.qualified) { body.append(el('p', language.reason || 'The available descriptions do not establish a catalog-language match.')); return; }
    body.append(el('h4', 'Language in the published catalog'));
    const terms = el('div', undefined, 'pc-terms');
    for (const term of arr(language.sharedTerms).slice(0, 10)) terms.append(el('span', typeof term === 'string' ? term : term.term || term.text)); body.append(terms);
    const excerpts = language.excerpts || {};
    for (const [key, profile] of [['left', match.left], ['right', match.right]]) {
      const quotes = typeof excerpts[key] === 'string' ? [{text: excerpts[key]}] : arr(excerpts[key]);
      for (const quote of quotes.slice(0, 2)) {
        if (!quote.text) continue;
        const label = el('p', undefined, 'pc-small'); label.append(sourceLink(quote.recordId || profile.id, quote.recordName || profile.name));
        body.append(label, el('blockquote', quote.text));
      }
    }
    body.append(el('p', 'Text similarity: ' + (Number.isFinite(language.cosine) ? language.cosine.toFixed(3) : 'not available') + ' on a 0–1 scale. This describes shared wording, not the percentage of equivalent curriculum.', 'pc-small'));
  }
  function renderMetrics(match) {
    const body = get('pcMetrics'); body.replaceChildren(); const unit = match.left.kind === 'unit' || match.right.kind === 'unit';
    for (const [label, value] of [[unit ? 'Required in programs on both sides' : 'Required in both', size(match.requiredBoth)], ['Required on one side; choice or elective on the other', size(match.requiredOptional)], ['Choices or electives on both sides', size(match.optionalBoth)], ['Depends on a concentration', size(match.concentrationDependent)], ['Course role needs review', size(match.unresolved)]]) {
      const row = el('div', undefined, 'pc-metric'); row.append(el('strong', String(value)), el('span', label)); body.append(row);
    }
    const m = match.metrics || {};
    body.append(el('p', (unit ? 'All credential categories in each unit. ' : '') + 'Captured course sets: ' + m.leftCount + ' starting references, ' + m.rightCount + ' related references, and ' + m.unionCount + ' distinct codes across both. Reference overlap (Jaccard): ' + pct(m.jaccard) + '. Shared references are ' + pct(m.leftShare) + ' of the starting set and ' + pct(m.rightShare) + ' of the related set.', 'pc-small'));
    body.append(el('p', 'Required-course sets: ' + m.leftRequiredCount + ' starting courses and ' + m.rightRequiredCount + ' related courses, with ' + m.requiredSharedCount + ' required on both sides. Required-only overlap (Jaccard): ' + pct(m.requiredJaccard) + '.', 'pc-small'));
  }
  function detail(item, write = false, override = null) {
    get('pcDetail').hidden = !item;
    if (!item) { currentItem = null; state.selectedId = ''; state.selectedUnit = ''; state.selectedFrom = ''; return; }
    currentItem = item; const match = override || item.match;
    state.selectedId = override?.right?.id || candidateId(item); state.selectedUnit = unitKey(item.unit); state.selectedFrom = override?.left?.id || '';
    get('pcMap').querySelectorAll('[data-pc-unit]').forEach(button => { const selected = button.dataset.pcUnit === state.selectedUnit; button.setAttribute('aria-pressed', String(selected)); if (selected && state.selectedId) button.dataset.pcProgram = state.selectedId; });
    get('pcDetailTitle').textContent = match.left.name + ' ↔ ' + match.right.name;
    get('pcReason').textContent = basisText(match) || 'Review the published evidence for this connection.';
    get('pcCompare').textContent = state.view === 'unit' && !override ? 'These courses are used by the programs listed in the evidence below. A department-wide count does not mean every program requires each course.' : 'Compare each course’s role, the available choices, and the catalog language. A shared reference identifies a place to investigate how the curricula connect.';
    renderMetrics(match); renderLanguage(match); courseList(match); get('pcCourses').open = false;
    get('pcCourseSummary').textContent = 'Course evidence and sources (' + size(match.shared) + ' shared codes)';
    get('pcBasisNote').textContent = 'Required, choice and elective classifications follow the captured requirement rules. Unresolved conditions remain visible for review.';
    get('pcCourseNote').textContent = 'General Education references are ' + (state.includeGeneralEducation ? 'included' : 'excluded') + '. Explicitly required supporting courses remain eligible. Concentration requirements apply within their stated scope.';
    const sources = get('pcSources'); sources.replaceChildren();
    const sourceIds = state.view === 'unit' && !override ? arr(item.programMatches).flatMap(pair => [pair.left?.id, pair.right?.id]).slice(0, 12) : [match.left.id, match.right.id];
    const ids = new Set(sourceIds.filter(id => byId.has(id)));
    for (const id of ids) { const p = byId.get(id), li = el('li'), a = el('a', p.name + ' · official catalog'); a.href = p.catalog; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); sources.append(li); }
    get('pcRequirements').href = requirements(state.selectedId); get('pcRequirements').hidden = !byId.has(state.selectedId);
    get('pcFocusRequirements').href = requirements(state.concentrationId || state.programId); get('pcFocusRequirements').hidden = state.view === 'unit'; get('pcFocusRequirements').textContent = 'View starting program requirements';
    get('pcRecenter').textContent = state.view === 'unit' ? 'Explore this unit' : 'Explore this program';
    const others = get('pcOtherPrograms'); others.replaceChildren(); const pairs = state.view === 'unit' ? arr(item.programMatches) : arr(item.otherPrograms);
    if (pairs.length) {
      const details = el('details'); details.append(el('summary', state.view === 'unit' ? 'Programs behind this unit connection' : 'Other related programs in this unit'));
      for (const pair of pairs) {
        const comparison = pair.comparison || pair.match, related = pair.program || pair.right || comparison?.right; if (!related) continue;
        const line = el('div', undefined, 'pc-program-pair'), button = el('button', (state.view === 'unit' && pair.left ? pair.left.name + ' ↔ ' : '') + related.name);
        button.type = 'button'; button.addEventListener('click', () => detail(item, true, comparison || analysis.compare(result.focus, analysis.profile(related.id, options()))));
        line.append(button, sourceLink(related.id, 'Published requirements')); details.append(line);
      }
      others.append(details);
    }
    renderedKey = JSON.stringify(state);
    if (write) writeRoute();
  }
  function render(write = false) {
    populate(); const id = state.view === 'unit' ? state.unitId : state.concentrationId || state.programId;
    result = analysis.related(id, options()); const items = arr(result.items), total = result.total ?? items.length;
    get('pcContext').textContent = '2026–2027 catalog · ' + campusLabel(result.focus?.campus || parentOf(state.programId)?.campus || '') + ' · Showing ' + items.length + ' of ' + total + ' potential connections with catalog evidence';
    const courses = arr(result.focus?.courses), unresolved = courses.filter(c => c.role === 'unresolved').length;
    get('pcCoverage').textContent = courses.length + ' captured course references in this scope' + (unresolved ? ' · ' + unresolved + ' course roles need review' : '') + '. ' + (state.view === 'program' && !state.concentrationId ? 'Overall program results identify concentration-dependent connections separately.' : state.view === 'unit' ? 'Unit results combine all credential categories, including degrees, minors and certificates, and retain each contributing program and level.' : 'This view combines the parent program with the selected concentration.');
    get('pcMap').replaceChildren(...items.map(card)); get('pcMap').dataset.total = String(total); get('pcEmpty').hidden = items.length > 0;
    get('pcEmptyRequirements').href = requirements(state.concentrationId || state.programId); get('pcEmptyRequirements').hidden = state.view === 'unit';
    get('pcMore').hidden = total <= 8; get('pcMore').textContent = state.all ? 'Show first eight connections' : 'Show all ' + total + ' connections'; get('pcMore').setAttribute('aria-expanded', String(state.all));
    get('pcCountNote').textContent = total < 8 ? 'This scope currently supports fewer than eight distinct-unit connections. You can broaden the campus or credential scope, or inspect the source coverage.' : 'Each card represents a different academic unit. Open a card to inspect its courses, language and related programs.';
    let selected = items.find(item => unitKey(item.unit) === state.selectedUnit || candidateId(item) === state.selectedId || arr(item.otherPrograms).some(p => p.program?.id === state.selectedId));
    selected ||= items[0];
    let selectedComparison = null;
    if (selected && state.selectedId) {
      const pair = arr(selected.otherPrograms).find(p => p.program?.id === state.selectedId);
      selectedComparison = pair?.match || pair?.comparison || null;
      if (state.selectedFrom) selectedComparison = arr(selected.programMatches).find(p => p.right?.id === state.selectedId && p.left?.id === state.selectedFrom)?.comparison || selectedComparison;
    }
    detail(selected, false, selectedComparison); renderedKey = JSON.stringify(state); if (write) writeRoute();
  }
  function syncRoute() {
    if (location.hash !== '#view=collaboration') return;
    const q = new URL(location.href).searchParams, requested = q.get('connectionsFor') || state.programId, parent = parentOf(requested), valid = parent && model.program(parent.id);
    get('pcInvalid').hidden = Boolean(valid); state.programId = valid ? parent.id : defaultProgram.id; state.concentrationId = valid && hierarchy.parentById.has(requested) ? requested : '';
    state.view = q.get('connectionsView') === 'unit' ? 'unit' : 'program';
    state.unitId = q.get('connectionsUnit') || state.unitId || analysis.profile(state.programId)?.unitKey || unitKey(analysis.units[0]);
    if (!analysis.units.some(u => unitKey(u) === state.unitId)) state.unitId = unitKey(analysis.units[0]);
    state.campus = q.get('connectionsCampus') === 'all' ? 'all' : 'same'; state.level = q.get('connectionsLevel') === 'all' ? 'all' : 'same';
    state.mode = ['courses', 'language'].includes(q.get('connectionsMode')) ? q.get('connectionsMode') : 'both'; state.includeGeneralEducation = q.get('connectionsGenEd') === '1'; state.all = q.get('connectionsAll') === '1';
    state.selectedId = q.get('connection') || ''; state.selectedUnit = q.get('connectionUnit') || ''; state.selectedFrom = q.get('connectionFrom') || '';
    if (JSON.stringify(state) !== renderedKey || !result) render();
  }
  function changed(id) {
    if (id === 'pcView') { state.view = get(id).value; if (state.view === 'unit') state.unitId = analysis.profile(state.concentrationId || state.programId)?.unitKey || state.unitId; }
    if (id === 'pcProgram') { state.programId = get(id).value; state.concentrationId = ''; }
    if (id === 'pcConcentration') state.concentrationId = get(id).value;
    if (id === 'pcUnit') state.unitId = get(id).value;
    if (id === 'pcCampus') state.campus = get(id).value;
    if (id === 'pcLevel') state.level = get(id).value;
    if (id === 'pcMode') state.mode = get(id).value;
    if (id === 'pcGenEd') state.includeGeneralEducation = get(id).checked;
    state.all = false; state.selectedId = ''; state.selectedUnit = ''; state.selectedFrom = ''; render(true);
  }
  for (const id of ['pcView', 'pcProgram', 'pcConcentration', 'pcUnit', 'pcCampus', 'pcLevel', 'pcMode', 'pcGenEd']) get(id).addEventListener('change', () => changed(id));
  get('pcSearch').addEventListener('input', populate);
  get('pcMap').addEventListener('click', event => { const button = event.target.closest('[data-pc-unit]'); if (button) detail(result.items.find(item => unitKey(item.unit) === button.dataset.pcUnit), true); });
  get('pcMore').addEventListener('click', () => { state.all = !state.all; render(true); });
  get('pcRecenter').addEventListener('click', () => {
    if (!currentItem) return;
    if (state.view === 'unit') state.unitId = unitKey(currentItem.unit); else { const p = parentOf(state.selectedId); state.programId = p.id; state.concentrationId = hierarchy.parentById.has(state.selectedId) ? state.selectedId : ''; }
    state.selectedId = ''; state.selectedUnit = ''; state.selectedFrom = ''; state.all = false; get('pcSearch').value = ''; render(true); get(state.view === 'unit' ? 'pcUnit' : 'pcProgram').focus();
  });
  window.addEventListener('popstate', syncRoute); window.addEventListener('hashchange', syncRoute);
  window.AtlasProgramConnections = {model, analysis, state, get currentResult() { return result; }, syncRoute, draw() {}, render};
  if (location.hash === '#view=collaboration') syncRoute(); else render();
})();
