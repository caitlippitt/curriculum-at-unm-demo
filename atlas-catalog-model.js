/*
 * Current catalog adapter. Pure functions; no requests or mutable application state.
 *
 * Public API:
 *   record(directoryRecord, structuredShard, fullShard) -> catalog record
 *   select(parentRecord, selectedConcentrationRecord?) -> selection
 *   starter(selection, AtlasDegreeDesign) -> {scenario, baseline, sourceBasis,
 *                                           unresolved, summary}
 *   compare(leftSelection, rightSelection) -> exact named-reference comparison
 *
 * Only an explicitly selected concentration is added to its parent. Named course
 * references are candidates, not proof that every course is compulsory. Conversion
 * supports explicit flat all/minimum rules on unambiguous all-of paths; other rules
 * remain in the captured fields and are reported as unresolved. No private data is
 * read, synthesized, or persisted by this adapter.
 */
(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasCatalogModel = api;
})(typeof window === 'object' ? window : globalThis, function() {
  'use strict';
  const EDITION = '2026–2027';
  const ID = /^[0-9a-f]{16}$/;
  const clone = value => JSON.parse(JSON.stringify(value));
  const codeText = value => String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const unique = list => [...new Set(list)];
  const exactNumber = (value, maximum) => {
    const text = String(value ?? '').trim();
    if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
    const n = Number(text);
    return Number.isFinite(n) && n <= maximum ? n : null;
  };
  const sourceOf = item => ({
    id: item.program.id, name: item.program.name, campus: item.program.campus,
    url: item.program.catalog || '', parentId: item.parentId || null
  });
  const plain = value => String(value ?? '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/(?:p|div|li|h[1-6]|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, s => ({'&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' '})[s])
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => {
      const value = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n);
      return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : '';
    }).trim();

  function record(program, structured, full) {
    if (!program || !ID.test(program.id || '')) throw Error('Choose a published catalog record.');
    if (structured?.schema !== 1 || full?.schema !== 2 || structured.edition !== EDITION || full.edition !== EDITION) {
      throw Error('Current catalog records must use the 2026–2027 published snapshot.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(structured.snapshot || '') || structured.snapshot !== full.snapshot) {
      throw Error('Catalog sources have different snapshot dates.');
    }
    const short = structured.records?.[program.id], detail = full.records?.[program.id];
    if (!short || !detail || !Array.isArray(short.groups) || !Array.isArray(short.credits) || !Array.isArray(detail.fields)) {
      throw Error('The selected published requirements are unavailable.');
    }
    if ((short.parent || null) !== (detail.parent || null) || (short.parent && !ID.test(short.parent))) {
      throw Error('The catalog concentration parent does not match.');
    }
    if (!Array.isArray(full.fieldNames) || !Array.isArray(full.lines)) throw Error('Invalid catalog field index.');
    const fields = detail.fields.map(([index, values]) => {
      if (!Number.isInteger(index) || typeof full.fieldNames[index] !== 'string' || !Array.isArray(values)) throw Error('Invalid catalog field.');
      return {index, name: full.fieldNames[index], values: values.map(lines => {
        if (!Array.isArray(lines)) throw Error('Invalid catalog field value.');
        return lines.map(line => {
          if (!Number.isInteger(line) || typeof full.lines[line] !== 'string') throw Error('Invalid catalog source line.');
          return full.lines[line];
        });
      })};
    });
    for (const group of short.groups) {
      if (!Array.isArray(group) || typeof group[0] !== 'string' || !Array.isArray(group[1])) throw Error('Invalid structured requirement group.');
      for (const row of group[1]) {
        if (!Array.isArray(row) || !Number.isInteger(row[0]) || row[0] < 0 || !['rule', 'course', 'note'].includes(row[1])) throw Error('Invalid structured requirement row.');
        if (row[1] !== 'note' && typeof row[2] !== 'string') throw Error('Invalid structured requirement text.');
      }
    }
    return {
      program: clone(program), edition: EDITION, snapshot: structured.snapshot,
      parentId: short.parent || null, structured: clone(short), fields
    };
  }

  function tree(rows) {
    const roots = [], stack = [];
    rows.forEach((row, rowIndex) => {
      const node = {depth: row[0], type: row[1], text: row[2] || '', credits: row[3] ?? '', rowIndex, children: []};
      while (stack.length && stack[stack.length - 1].depth >= node.depth) stack.pop();
      (stack.length ? stack[stack.length - 1].children : roots).push(node);
      stack.push(node);
    });
    return roots;
  }

  function references(records) {
    const courses = new Map();
    for (const item of records) {
      item.structured.groups.forEach(([field, rows], groupIndex) => {
        const stack = [];
        rows.forEach((row, rowIndex) => {
          while (stack.length && stack[stack.length - 1].depth >= row[0]) stack.pop();
          if (row[1] === 'course') {
            const code = codeText(row[2]);
            if (!courses.has(code)) courses.set(code, {code, references: []});
            courses.get(code).references.push({
              recordId: item.program.id, recordName: item.program.name,
              scope: item.parentId ? 'concentration' : 'program', field, groupIndex, rowIndex,
              credits: String(row[3] ?? ''), context: stack.map(r => r.text).filter(Boolean),
              source: sourceOf(item)
            });
          }
          stack.push({depth: row[0], text: row[1] === 'rule' ? row[2] : ''});
        });
      });
    }
    return [...courses.values()].sort((a, b) => a.code.localeCompare(b.code, undefined, {numeric: true}));
  }

  function select(parent, concentration = null) {
    if (!parent?.program || parent.parentId) throw Error('Select the parent program before its concentration.');
    if (parent.edition !== EDITION) throw Error('Use the current published catalog edition.');
    if (concentration && (concentration.parentId !== parent.program.id || concentration.program.campus !== parent.program.campus || concentration.edition !== parent.edition || concentration.snapshot !== parent.snapshot)) {
      throw Error('This concentration does not belong to the selected program and snapshot.');
    }
    const records = concentration ? [parent, concentration] : [parent];
    return {
      edition: parent.edition, snapshot: parent.snapshot,
      program: clone(parent.program), concentration: concentration ? clone(concentration.program) : null,
      records: clone(records), namedCourses: references(records)
    };
  }

  function rule(text) {
    const label = String(text || '').trim();
    if (/^Complete (?:all of )?the following:?$/i.test(label)) return {kind: 'all'};
    let match = label.match(/^Complete at least (\d+) of the following:?$/i);
    if (match) return {kind: 'minimum-count', value: Number(match[1])};
    match = label.match(/^Earn at least (\d+(?:\.\d+)?) credits? from the following:?$/i);
    if (match) return {kind: 'minimum-credits', value: Number(match[1])};
    match = label.match(/^Complete (\d+) of the following:?$/i);
    if (match) return {kind: 'exact-count', value: Number(match[1])};
    return {kind: 'unresolved'};
  }

  function provenance(selection, unresolved) {
    return {
      edition: selection.edition, snapshot: selection.snapshot,
      programId: selection.program.id, concentrationId: selection.concentration?.id || '',
      records: selection.records.map(sourceOf), unresolved: clone(unresolved)
    };
  }

  function titles(selection) {
    const result = new Map();
    for (const item of selection.records) for (const field of item.fields) for (const value of field.values) for (const line of value) {
      const match = plain(line).match(/^([A-Z][A-Z0-9]{1,11})\s*(\d{2,5}[A-Z]{0,4})\s+-\s+(.+?)\s+\([^)]*\)$/);
      if (match && !result.has(match[1] + ' ' + match[2])) result.set(match[1] + ' ' + match[2], match[3]);
    }
    return result;
  }

  function starter(selection, degree) {
    if (!selection || selection.edition !== EDITION || !Array.isArray(selection.records) || !Array.isArray(selection.namedCourses)) throw Error('Load a current program before starting a design.');
    if (!degree?.empty || !degree?.validate || !degree?.addCourse || !degree?.addGroup) throw Error('The degree design model is unavailable.');
    const unresolved = [], groupSpecs = [], issueKeys = new Set();
    function issue(item, kind, field, message, extra = {}) {
      const issue = {recordId: item?.program?.id || selection.program.id, kind, field, message, ...extra};
      const key = JSON.stringify(issue);
      if (!issueKeys.has(key)) { issueKeys.add(key); unresolved.push(issue); }
    }
    const summary = {namedCourses: selection.namedCourses.length, importedCourses: 0, importedGroups: 0, requiredCourses: 0, unresolvedCount: 0, complete: false};
    function finish(scenario) {
      summary.unresolvedCount = unresolved.length;
      return {
        scenario, baseline: scenario ? degree.validate(clone(scenario)) : null,
        sourceBasis: provenance(selection, unresolved), unresolved: clone(unresolved), summary
      };
    }
    if (selection.namedCourses.length > degree.MAX_COURSES) {
      issue(null, 'capacity', '', 'This selection contains ' + selection.namedCourses.length + ' named courses; the design editor supports ' + degree.MAX_COURSES + '. No partial baseline was imported.');
      return finish(null);
    }
    const scenario = degree.empty(), sourceTitles = titles(selection), byCode = new Map();
    scenario.unit = String(selection.program.department || selection.program.unit || '').slice(0, 240);
    scenario.program = String(selection.program.name || '').slice(0, 240);
    scenario.edition = selection.edition;
    scenario.route = (selection.concentration ? 'Concentration: ' + selection.concentration.name : 'Published program; no concentration selected').slice(0, 240);

    for (const named of selection.namedCourses) {
      if (!named.code || named.code.length > 48) {
        issue(null, 'course-identity', '', 'A captured course identity cannot fit the design editor. No partial baseline was imported.', {code: named.code});
        return finish(null);
      }
      const row = degree.addCourse(scenario), values = unique(named.references.map(ref => ref.credits.trim()));
      row.code = named.code;
      row.title = String(sourceTitles.get(named.code) || '').slice(0, 240);
      row.credits = values.length === 1 ? exactNumber(values[0], 100) : null;
      row.level = 'Unknown';
      row.stage = 'Other';
      row.placement = 'Not selected';
      row.notes = ('Published ' + selection.edition + ' named reference. ' + unique(named.references.map(ref => ref.recordName + ' · ' + ref.field)).join('; ') + '. A reference may be required, an option, or conditional. Source record(s): ' + unique(named.references.map(ref => ref.recordId)).join(', ')).slice(0, 2000);
      if (row.credits === null) issue(null, 'course-credits', '', named.code + ': confirm the credit value; the source reports ' + (values.filter(Boolean).join(' / ') || 'no fixed value') + '.', {code: named.code});
      byCode.set(named.code, row);
    }

    function addSpec(item, field, node, mode, members, minimum) {
      const codes = unique(members.map(child => codeText(child.text)));
      if (!codes.length || codes.some(code => !byCode.has(code))) {
        issue(item, 'requirement-rule', field, 'The complete named candidate set is unavailable for this rule.', {rule: node.text, rowIndex: node.rowIndex});
        return;
      }
      groupSpecs.push({item, field, node, mode, codes, minimum});
    }
    function visit(item, field, node) {
      if (node.type !== 'rule') {
        issue(item, node.type === 'note' ? 'source-condition' : 'unqualified-reference', field,
          node.type === 'note' ? 'A narrative condition or nested branch remains in the captured source; it has not been converted to a required group.' : 'A named course has no supported all-of or minimum rule establishing its role.',
          {rule: node.text || 'See the captured source field.', rowIndex: node.rowIndex});
        return;
      }
      const parsed = rule(node.text), children = node.children;
      if (parsed.kind === 'all') {
        const direct = children.filter(child => child.type === 'course' && !child.children.length);
        if (direct.length) addSpec(item, field, node, 'All listed', direct, null);
        for (const child of children.filter(child => !direct.includes(child))) visit(item, field, child);
        if (!children.length) issue(item, 'requirement-rule', field, 'This rule has no captured child requirements.', {rule: node.text, rowIndex: node.rowIndex});
        return;
      }
      const flat = children.length && children.every(child => child.type === 'course' && !child.children.length);
      if (flat && ['minimum-count', 'minimum-credits'].includes(parsed.kind)) {
        const max = parsed.kind === 'minimum-count' ? degree.MAX_COURSES : 300;
        if (parsed.value > max || (parsed.kind === 'minimum-count' && parsed.value > unique(children.map(child => codeText(child.text))).length)) {
          issue(item, 'requirement-rule', field, 'This minimum cannot be represented safely in the degree editor.', {rule: node.text, rowIndex: node.rowIndex});
        } else addSpec(item, field, node, 'Minimum selection', children, parsed);
        return;
      }
      if (flat && parsed.kind === 'exact-count' && parsed.value === children.length && unique(children.map(child => codeText(child.text))).length === children.length) {
        addSpec(item, field, node, 'All listed', children, null);
        return;
      }
      issue(item, 'requirement-rule', field,
        'This conditional, nested, exact-choice, or open elective rule remains unresolved. Its named courses are retained as candidates without making every option compulsory.',
        {rule: node.text, rowIndex: node.rowIndex});
    }
    for (const item of selection.records) {
      if (!item.structured.groups.length) issue(item, 'missing-rules', '', 'No structured course-selection rules are captured for this record. Read its full fields before defining requirements.');
      if (item.structured.unresolved) issue(item, 'source-status', '', 'This record is marked unresolved in the structured source snapshot.');
      for (const [field, rows] of item.structured.groups) for (const node of tree(rows)) visit(item, field, node);
      for (const field of item.fields.filter(field => [0, 3, 8].includes(field.index))) {
        if (field.values.some(value => value.some(line => plain(line)))) issue(item, 'source-condition', field.name, 'Review the captured ' + field.name.toLowerCase() + '; these conditions are not evaluated by the design model.');
      }
    }
    if (groupSpecs.length > degree.MAX_GROUPS) {
      issue(null, 'capacity', '', 'This selection contains ' + groupSpecs.length + ' supported requirement groups; the design editor supports ' + degree.MAX_GROUPS + '. No partial baseline was imported.');
      return finish(null);
    }
    for (const spec of groupSpecs) {
      const group = degree.addGroup(scenario);
      group.name = (spec.field + ' · ' + spec.node.text).slice(0, 160);
      group.mode = spec.mode;
      group.members = spec.codes.map(code => byCode.get(code).id);
      if (spec.minimum?.kind === 'minimum-count') group.minCount = spec.minimum.value;
      if (spec.minimum?.kind === 'minimum-credits') group.minCredits = spec.minimum.value;
      group.notes = ('Imported explicit source rule from ' + spec.item.program.name + ' (' + spec.item.program.id + '), ' + selection.edition + ', ' + spec.field + ', source row ' + (spec.node.rowIndex + 1) + ': ' + spec.node.text + '. Check additional captured conditions, overlap and eligibility.').slice(0, 2000);
      if (group.mode === 'All listed') for (const code of spec.codes) byCode.get(code).placement = 'Unplaced';
    }
    const totalValues = unique(selection.records[0].structured.credits.filter(row => /^degree hours$/i.test(row[0])).map(row => String(row[1]).trim()));
    scenario.totalMin = totalValues.length === 1 ? exactNumber(totalValues[0], 300) : null;
    if (scenario.totalMin === null) issue(selection.records[0], 'degree-credits', 'Degree Hours', 'No single fixed degree-credit minimum could be imported. Confirm the published degree or credential total.');
    if (!selection.concentration && selection.records[0].fields.some(field => field.index === 3 && field.values.some(value => value.some(line => /^(?:yes|true|required)$/i.test(plain(line)))))) {
      issue(selection.records[0], 'concentration-selection', 'Concentration Required', 'The source indicates that a concentration is required; choose one before completing this baseline.');
    }
    scenario.assumptions = ('Published catalog baseline · ' + selection.edition + ' · snapshot ' + selection.snapshot + '. ' +
      'Program: ' + selection.program.name + ' (' + selection.program.id + '). ' +
      (selection.concentration ? 'Selected concentration: ' + selection.concentration.name + ' (' + selection.concentration.id + '). ' : 'No concentration requirements have been added. ') +
      'Only explicit supported rules have been modeled. Named options remain unselected; unsupported rules remain unresolved in the source review. Course level, timing, prerequisites, eligibility, overlap and repeat rules have not been inferred. ' +
      unresolved.length + ' source items need review. Sources: ' + selection.records.map(item => item.program.catalog).filter(Boolean).join(' ; ')).slice(0, 4000);
    scenario.overlapNotes = 'No course equivalence, permitted overlap, substitution or waiver is inferred from catalog references. Review the captured source rules.';
    summary.importedCourses = scenario.courses.length;
    summary.importedGroups = scenario.groups.length;
    summary.requiredCourses = scenario.courses.filter(course => course.placement !== 'Not selected').length;
    return finish(degree.validate(scenario));
  }

  function compare(left, right) {
    if (!left || !right || left.edition !== EDITION || right.edition !== EDITION || left.snapshot !== right.snapshot) throw Error('Compare records from the same current catalog snapshot.');
    const a = new Map(left.namedCourses.map(course => [course.code, course]));
    const b = new Map(right.namedCourses.map(course => [course.code, course]));
    const shared = [...a.keys()].filter(code => b.has(code)).map(code => ({code, left: clone(a.get(code).references), right: clone(b.get(code).references)}));
    return {
      edition: EDITION, snapshot: left.snapshot, sameCampus: left.program.campus === right.program.campus,
      left: {program: clone(left.program), concentration: clone(left.concentration)},
      right: {program: clone(right.program), concentration: clone(right.concentration)},
      shared, leftOnly: [...a.values()].filter(course => !b.has(course.code)).map(clone),
      rightOnly: [...b.values()].filter(course => !a.has(course.code)).map(clone),
      notes: [
        'Exact named-course references include required courses, choices and conditional rules. Sharing a code does not establish equivalent requirements or approved shared credit.',
        'Only the selected program and explicitly selected concentration are compared. Other concentrations, elective ranges, substitutions and uncaptured references are not expanded.',
        ...(left.program.campus !== right.program.campus ? ['These records belong to different campuses. Confirm campus-specific requirements and any collaboration or transfer arrangements.'] : [])
      ]
    };
  }

  return Object.freeze({EDITION, record, select, references, tree, rule, starter, compare, plain});
});
