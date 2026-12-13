/*
 * Current public catalog loader and inert renderer. Requires AtlasCatalogModel
 * and AtlasProgramDirectory. Load this script from the site root.
 *
 * AtlasCatalog.load(id, {concentrationId?}) -> Promise<selection>
 *   A concentration id resolves its actual parent. A parent without an explicit
 *   concentration includes no concentration requirements. availableConcentrations
 *   lists metadata for the selector; those records are not loaded or unioned.
 * AtlasCatalog.render(selection, element)
 * AtlasCatalog.renderStarter(starterResult, element)
 * AtlasCatalog.renderComparison(comparisonResult, element)
 *
 * All rendering is synchronous; callers own async selection/race management.
 * Only checked-in public shards are requested. This module does not change drafts.
 */
(function(root) {
  'use strict';
  const document = root.document;
  const scriptURL = document?.currentScript?.src || document?.baseURI || root.location?.href;
  const base = new URL('.', scriptURL);
  const cache = new Map(), version = '20261213-current-integration-1';
  const ID = /^[0-9a-f]{16}$/;
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const currentModel = () => {
    if (!root.AtlasCatalogModel) throw Error('The catalog adapter is unavailable. Reload Atlas.');
    return root.AtlasCatalogModel;
  };
  function getJSON(path) {
    if (!cache.has(path)) cache.set(path, root.fetch(new URL(path + '?v=' + version, base), {credentials: 'same-origin'})
      .then(response => {
        if (!response.ok) throw Error('The published catalog snapshot could not be loaded.');
        return response.json();
      }).catch(error => { cache.delete(path); throw error; }));
    return cache.get(path);
  }
  async function read(id, directory) {
    if (!ID.test(id || '') || !directory.has(id)) throw Error('Choose a published catalog program.');
    const [structured, full] = await Promise.all([
      getJSON('workspace/public-requirements/' + id[0] + '.json'),
      getJSON('workspace/public-requirements-full/' + id[0] + '.json')
    ]);
    return currentModel().record(directory.get(id), structured, full);
  }
  async function load(id, options = {}) {
    const list = root.AtlasProgramDirectory;
    if (!Array.isArray(list)) throw Error('The current program directory is unavailable. Reload Atlas.');
    const directory = new Map(list.map(program => [program.id, program]));
    const first = await read(id, directory);
    let parent = first, concentration = null;
    if (first.parentId) {
      if (options.concentrationId && options.concentrationId !== first.program.id) throw Error('Choose one concentration for this program.');
      parent = await read(first.parentId, directory);
      concentration = first;
    } else if (options.concentrationId) {
      concentration = await read(options.concentrationId, directory);
    }
    const selection = currentModel().select(parent, concentration);
    const index = await getJSON('workspace/public-requirements-full/concentrations.json');
    if (index?.schema !== 1 || !index.children || Array.isArray(index.children)) throw Error('The concentration index is unavailable.');
    const children = index.children[parent.program.id] || [];
    if (!Array.isArray(children) || children.some(child => !ID.test(child) || !directory.has(child))) throw Error('Invalid concentration identities.');
    if (concentration && !children.includes(concentration.program.id)) throw Error('The selected concentration is not listed under this program.');
    selection.availableConcentrations = children.map(child => ({...directory.get(child)}));
    return selection;
  }

  function catalogLink(url, text) {
    let parsed;
    try { parsed = new URL(url); } catch (_) { return node('span', text); }
    if (parsed.protocol !== 'https:') return node('span', text);
    const link = node('a', text);
    link.href = parsed.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  const markup = /<\/?(?:p|br|span|ul|li|div|b|strong|em|i|h[1-6]|ol|hr|table|tbody|tr|td|th)\b[^>]*>/i;
  const allowed = new Set('p br span ul li div b strong em i h1 h2 h3 h4 h5 h6 ol hr table tbody thead tfoot tr td th blockquote'.split(' '));
  const blocked = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template']);
  function appendSource(target, value) {
    if (!markup.test(value)) {
      const text = node('div', currentModel().plain(value), 'atlas-catalog-source-text');
      text.style.whiteSpace = 'pre-wrap';
      target.append(text);
      return;
    }
    const parsed = new root.DOMParser().parseFromString(value, 'text/html');
    function copy(original, parent) {
      if (original.nodeType === 3) { parent.append(document.createTextNode(original.textContent)); return; }
      if (original.nodeType !== 1 || blocked.has(original.localName.toLowerCase())) return;
      const name = original.localName.toLowerCase();
      if (!allowed.has(name)) { for (const child of original.childNodes) copy(child, parent); return; }
      const element = node(/^h[1-6]$/.test(name) ? 'h5' : name);
      for (const child of original.childNodes) copy(child, element);
      parent.append(element);
    }
    for (const child of parsed.body.childNodes) copy(child, target);
  }

  function render(selection, target) {
    if (!target || !selection?.records) throw Error('A catalog selection and display region are required.');
    const fragment = document.createDocumentFragment();
    const context = node('p', selection.edition + ' · Published snapshot ' + selection.snapshot + ' · ' + selection.program.campus, 'atlas-catalog-context');
    fragment.append(context);
    if (selection.concentration) fragment.append(node('p', 'Selected concentration: ' + selection.concentration.name));
    else if (selection.availableConcentrations?.length) fragment.append(node('p', 'No concentration selected. The requirements below include the parent program only; choose a concentration to add its separate record.', 'atlas-catalog-note'));
    for (const item of selection.records) {
      const section = node('section', undefined, 'atlas-catalog-record');
      section.dataset.catalogRecord = item.program.id;
      section.append(node('h3', item.program.name));
      section.append(node('p', [item.program.award, item.program.department || item.program.unit, item.program.campus].filter(Boolean).join(' · ')));
      const source = node('p');
      source.append(catalogLink(item.program.catalog, item.program.direct ? 'Official catalog entry' : 'Official campus catalog'));
      section.append(source);
      for (const field of item.fields) {
        if (!field.values.some(value => value.some(line => line.trim()))) continue;
        const details = node('details', undefined, 'atlas-catalog-field');
        details.dataset.catalogField = String(field.index);
        details.open = [1, 4, 5, 7, 9, 10, 11, 12].includes(field.index);
        details.append(node('summary', field.name));
        for (const lines of field.values) {
          if (!lines.some(line => line.trim())) continue;
          const value = node('div', undefined, 'atlas-catalog-source-value');
          appendSource(value, lines.join('\n'));
          details.append(value);
        }
        section.append(details);
      }
      if (!item.fields.length) section.append(node('p', 'This record has no captured display fields. Use its official catalog source.'));
      fragment.append(section);
    }
    target.replaceChildren(fragment);
    target.dataset.catalogEdition = selection.edition;
    target.dataset.catalogProgram = selection.program.id;
  }

  function renderStarter(result, target) {
    if (!target || !result?.summary) throw Error('A catalog starter and display region are required.');
    const fragment = document.createDocumentFragment(), summary = result.summary;
    fragment.append(node('h3', result.scenario ? 'Catalog baseline prepared' : 'Catalog baseline needs a smaller scope'));
    fragment.append(node('p', summary.namedCourses + ' named courses · ' + summary.importedGroups + ' supported requirement groups · ' + result.unresolved.length + ' source items to resolve.'));
    fragment.append(node('p', 'Named course options remain unselected. Only supported explicit all-of rules select required entries; timing, course level and other unmodeled conditions still need review.', 'atlas-catalog-note'));
    if (result.unresolved.length) {
      const details = node('details', undefined, 'atlas-catalog-unresolved');
      details.open = true;
      details.append(node('summary', 'Unresolved source rules and conditions (' + result.unresolved.length + ')'));
      const list = node('ul'), names = new Map(result.sourceBasis.records.map(record => [record.id, record.name]));
      for (const issue of result.unresolved) {
        const item = node('li');
        item.append(node('strong', [names.get(issue.recordId), issue.field].filter(Boolean).join(' · ')));
        item.append(node('p', issue.message));
        if (issue.rule) item.append(node('blockquote', issue.rule));
        list.append(item);
      }
      details.append(list);
      fragment.append(details);
    }
    target.replaceChildren(fragment);
  }

  function referenceText(references) {
    return [...new Set(references.map(ref => (ref.scope === 'concentration' ? 'Selected concentration: ' : 'Program: ') + ref.recordName + ' · ' + ref.field))].join('; ');
  }
  function renderComparison(comparison, target) {
    if (!target || !comparison?.shared) throw Error('A current comparison and display region are required.');
    const fragment = document.createDocumentFragment();
    fragment.append(node('h3', comparison.shared.length + ' named courses in common'));
    fragment.append(node('p', comparison.edition + ' · Snapshot ' + comparison.snapshot));
    fragment.append(node('p', comparison.left.program.name + ' · ' + comparison.left.program.campus + ' compared with ' + comparison.right.program.name + ' · ' + comparison.right.program.campus));
    for (const note of comparison.notes) fragment.append(node('p', note, 'atlas-catalog-note'));
    if (comparison.shared.length) {
      const table = node('table'), caption = node('caption', 'Exact shared references and their selected source records'), head = node('thead'), row = node('tr');
      for (const label of ['Course', 'First program reference', 'Second program reference']) { const cell = node('th', label); cell.scope = 'col'; row.append(cell); }
      head.append(row);
      const body = node('tbody');
      for (const course of comparison.shared) {
        const tr = node('tr'), code = node('th', course.code);
        code.scope = 'row';
        tr.append(code, node('td', referenceText(course.left)), node('td', referenceText(course.right)));
        body.append(tr);
      }
      table.append(caption, head, body);
      const scroll = node('div', undefined, 'atlas-catalog-comparison-table');
      scroll.style.overflowX = 'auto';
      scroll.append(table);
      fragment.append(scroll);
    } else fragment.append(node('p', 'No exact shared named references were captured for these selections. Open elective ranges and uncaptured references can include other courses.'));
    for (const [label, courses] of [['First program only', comparison.leftOnly], ['Second program only', comparison.rightOnly]]) {
      const details = node('details');
      details.append(node('summary', label + ' · ' + courses.length + ' named courses'));
      const list = node('ul');
      for (const course of courses) list.append(node('li', course.code + ' · ' + referenceText(course.references)));
      details.append(list);
      fragment.append(details);
    }
    target.replaceChildren(fragment);
  }

  root.AtlasCatalog = Object.freeze({load, render, renderStarter, renderComparison});
})(window);
