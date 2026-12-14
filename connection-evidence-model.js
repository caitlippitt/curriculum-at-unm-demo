/*
 * Conservative catalog evidence for curricular discovery.
 *
 * This module describes each record's own references. A concentration's required
 * courses are required within that concentration, never automatically within its
 * parent. Exact codes are not equivalencies. The original catalog remains the
 * source for exceptions, substitutions, credits, and individual applicability.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasConnectionEvidenceModel = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  const METHOD_VERSION = 'catalog-evidence-1';
  const FIELD_NAMES = Object.freeze({
    'Program requirements': 'Requirements',
    'Concentration requirements': 'Concentration Requirements',
    'Graduation requirements': 'Graduation Requirements',
    'Certificate requirements': 'Certificate Requirements',
    'Minor requirements': 'Minor Requirements',
    'Emphasis rules': 'Emphasis Rules'
  });
  const codeText = value => String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const unique = values => [...new Set(values)];
  const ordered = values => [...values].sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
  const union = sets => new Set(sets.flatMap(set => [...set]));

  function plain(value) {
    return String(value || '')
      .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
      .replace(/<\/(?:p|div|li|h[1-6]|tr)>|<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(?:amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo);/g, s => ({
        '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ',
        '&ndash;': '–', '&mdash;': '—', '&rsquo;': '’', '&lsquo;': '‘', '&rdquo;': '”', '&ldquo;': '“'
      })[s])
      .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, digits) => {
        const n = digits[0].toLowerCase() === 'x' ? parseInt(digits.slice(1), 16) : Number(digits);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
      })
      .replace(/[\t\u00a0 ]+/g, ' ')
      .replace(/ *\n */g, '\n').trim();
  }

  // Only description fields enter the language corpus. Explicit administrative
  // sections and routine procedural sentences are removed; course descriptions
  // are not synthesized from titles or other sources.
  function cleanDescription(value) {
    const marked = String(value || '').replace(/<h[1-6]\b[^>]*>/gi, '\n@@HEADING@@');
    const blocks = plain(marked).split(/\n+/).map(s => s.trim()).filter(Boolean);
    const administrativeHeading = /^(?:departmental honors?|admissions?(?: requirements?)?|application(?:s| procedures?| requirements?| process)?|graduation requirements?|degree requirements?|program requirements?|(?:major|minor)(?: study)?(?: requirements?)?|requirements?|advis(?:ing|ement)|contact(?: us| information)?|tuition(?: and fees)?|fees|financial aid|academic regulations|scholarships?|course requirements?)(?:\s*\([^)]*\))?\s*:?[\s.]*$/i;
    const administrativeSentence = /(?:\bgrade point average\b|\bGPA\b|\b(?:admission|admissions|admitted|applicants)\b|\bappl(?:y|ying) for (?:admission|this program|the program|financial aid)\b|\bapplication (?:deadlines?|materials?|process|procedures?|forms?|fees?|requirements?)\b|\b(?:tuition|financial aid|contact information)\b|\b(?:minimum|total) (?:of )?\d+(?:\.\d+)? (?:credit|semester) hours\b|\b(?:see|refer to|consult) (?:the )?(?:current |university |online )?(?:catalog|website|handbook)\b|\bconsult with (?:an? |the )?(?:undergraduate |graduate |academic )?advis(?:or|er)\b|\b(?:department|school|college)\b[^.!?]{0,100}\boffers? the following (?:degrees|programs)\b|https?:\/\/|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b)/i;
    const output = [];
    let skipSection = false;
    for (let block of blocks) {
      const heading = block.startsWith('@@HEADING@@');
      block = block.replace(/^@@HEADING@@/, '').trim();
      if (heading) {
        skipSection = administrativeHeading.test(block);
        if (skipSection) continue;
      } else if (administrativeHeading.test(block)) {
        skipSection = true;
        continue;
      }
      if (skipSection) continue;
      const sentences = block.split(/(?<=[.!?])\s+(?=[A-Z][a-z]{2,}\b)/);
      for (const sentence of sentences) {
        if (!administrativeSentence.test(sentence)) output.push(sentence);
      }
    }
    return unique(output).join(' ').replace(/\s+/g, ' ').trim();
  }

  function courseLine(value) {
    const text = String(value || '').trim();
    const match = text.match(/^([A-Z]{2,12})(\d{2,5}[A-Z]{0,4})\s+-\s+(.+)$/);
    if (!match) return null;
    let title = match[3], credits = '';
    const credit = title.match(/\s+\((\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?)\)\s*$/);
    if (credit) { credits = credit[1]; title = title.slice(0, credit.index).trim(); }
    return {code: match[1] + ' ' + match[2], title: plain(title), credits};
  }

  function rule(text) {
    const label = String(text || '').trim().replace(/:$/, '');
    if (/\b(?:excluding|except(?: for)?|not permitted|not allowed|cannot be counted|cannot be used|may not be used|do not include)\s*$/i.test(label)) return {kind: 'excluded'};
    if (/^(?:Grand )?Total Credits?\b|^\d+(?:\s*[-–]\s*\d+)? Total Credits?\b|^No Rules$/i.test(label)) return {kind: 'annotation'};
    if (/^Complete (?:all of )?the following$/i.test(label)) return {kind: 'all'};
    if (/^Earn(?:ed)? a minimum grade of [A-F][+-]? in each of the following$/i.test(label)) return {kind: 'all'};
    let match = label.match(/^(?:Complete|Choose|Select) (?:at least )?(\d+) (?:courses? )?(?:of|from) the following$/i);
    if (match) return {kind: 'count', minimum: Number(match[1])};
    match = label.match(/^Earn(?:ed)? a minimum grade of [A-F][+-]? in at least (\d+) of the following$/i);
    if (match) return {kind: 'count', minimum: Number(match[1])};
    match = label.match(/^(?:[^;.!?]+\(\s*(?:Choose|Select) (one|\d+)\s*\)|Plan options\s*[-–:]\s*(?:choose|select) (one|\d+)|(?:Choose|Select) (one|\d+) options?)$/i);
    if (match) { const value = match[1] || match[2] || match[3]; return {kind: 'count', minimum: /^one$/i.test(value) ? 1 : Number(value)}; }
    match = label.match(/^Earn(?:ed)? at least (\d+(?:\.\d+)?) credits? from the following( types? of courses?)?$/i);
    if (match) return {kind: match[2] ? 'open-credits' : 'credits', minimum: Number(match[1])};
    match = label.match(/^(?:Earned|Completed) between (\d+(?:\.\d+)?) and (\d+(?:\.\d+)?) credits? from the following( types? of courses?)?$/i);
    if (match && Number(match[1]) <= Number(match[2])) return {kind: match[3] ? 'open-credits' : 'credits', minimum: Number(match[1]), maximum: Number(match[2])};
    // A short label above an explicit rule is a structural heading. Sentences,
    // instructions, conditions, and ranges never become implicit all-of rules.
    if (label.length > 0 && label.length <= 125 && label.split(/\s+/).length <= 16 &&
        !/[;?!]/.test(label) && !/\b(?:complete|choose|select|earn|must|may|should|shall|if|unless|except|excluding|waiv\w*|exempt\w*|substitut\w*|instead|following|at least|credit hours?|credits|courses? numbered)\b/i.test(label) &&
        !/\b\d{2,4}\s*[-–]\s*\d{2,4}\b/.test(label) &&
        (!/[.]/.test(label) || /^(?:B\.[AS]\.|M\.[AS]\.|Ph\.D\.)/i.test(label))) return {kind: 'heading'};
    return {kind: 'unknown'};
  }

  function contextFlags(text, previous) {
    const current = {...previous};
    const label = String(text || '');
    if (/\b(?:supporting|supportive)\b/i.test(label)) current.supporting = true;
    if (/^(?:(?:additional|UNM|university|institutional)\s+)*general education(?:\s+(?:program|curriculum|core))?(?:\s+requirements?)?\b/i.test(label) || /^(?:UNM |University )?(?:Core Curriculum|General University Requirements)\b/i.test(label)) current.generalEducation = true;
    if (/\belectives?\b/i.test(label)) current.elective = true;
    if (/\b(?:recommended|suggested|optional|waiv\w*|exempt\w*|substitut\w*|prerequisites?|pre-requisites?|admissions?)\b/i.test(label) ||
        /^(?:if |unless |for students (?:who|with|without)|students (?:who|with|without)|depending on )/i.test(label)) current.uncertain = true;
    return current;
  }

  function tree(rows) {
    const roots = [], stack = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const node = {depth: Number(row[0]), type: row[1], text: String(row[2] || ''), credits: row[3] || '', meta: row[4] || {}, index: i, children: []};
      while (stack.length && stack[stack.length - 1].depth >= node.depth) stack.pop();
      (stack.length ? stack[stack.length - 1].children : roots).push(node);
      stack.push(node);
    }
    return roots;
  }

  // Some catalog qualifications are siblings of the list they qualify rather
  // than its parent. Preserve explicit "above/following" scope before testing
  // entailed courses; otherwise a recommended list can look compulsory.
  function siblingQualifiers(nodes) {
    const result = new Map();
    const substantive = node => node.type === 'course' || node.children.length > 0;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i], text = plain(node.text);
      if (substantive(node) || !/\b(?:recommended|suggested|optional|waiv\w*|exempt\w*|substitut\w*|prerequisites?)\b/i.test(text) || !/\b(?:courses?|coursework|requirements?)\b/i.test(text)) continue;
      const direction = /\babove\b/i.test(text) ? -1 : /\b(?:following|below)\b/i.test(text) ? 1 : 0;
      if (!direction) continue;
      for (let j = i + direction; j >= 0 && j < nodes.length; j += direction) {
        if (!substantive(nodes[j])) continue;
        if (!result.has(nodes[j])) result.set(nodes[j], []);
        result.get(nodes[j]).push(text);
        break;
      }
    }
    return result;
  }

  function classifyRows(rows, options = {}) {
    const field = options.field || 'Requirements';
    const roots = tree(rows), occurrences = [], excluded = new Set(), issues = new Set();
    const initialFlags = contextFlags(field, {generalEducation: false, supporting: false, elective: false, uncertain: Boolean(options.forceUnresolved), choice: false, governed: false});

    function exclude(node, path) {
      if (node.type === 'course') {
        excluded.add(codeText(node.text));
        issues.add(field + ': ' + codeText(node.text) + ' is listed in an exclusion (' + path[path.length - 1] + ').');
      }
      for (const child of node.children) exclude(child, path);
    }

    function evaluate(node, path, inherited) {
      if (node.type === 'course') {
        const flags = {...inherited};
        const occurrence = {code: codeText(node.text), title: node.meta.title || '', flags,
          context: {field, path: path.slice(), generalEducation: flags.generalEducation && !flags.supporting, supporting: flags.supporting}};
        occurrences.push(occurrence);
        return new Set(flags.uncertain || flags.elective || !flags.governed ? [] : [occurrence.code]);
      }
      const text = plain(node.text), semantic = rule(text);
      if (semantic.kind === 'annotation') return new Set();
      const nextPath = text ? [...path, text] : path.slice();
      if (semantic.kind === 'excluded') { exclude(node, nextPath); return new Set(); }
      const flags = contextFlags(text, inherited);
      if (!text && node.children.length) flags.uncertain = true;
      if (semantic.kind === 'unknown') {
        if (node.children.length) { flags.uncertain = true; issues.add(field + ': source condition needs interpretation: ' + (text || 'unavailable context')); }
      } else if (['all', 'count', 'credits', 'open-credits'].includes(semantic.kind)) {
        flags.governed = true;
      }
      if (['count', 'credits', 'open-credits'].includes(semantic.kind)) flags.choice = true;
      if (semantic.kind === 'open-credits') issues.add(field + ': open course categories and elective ranges are not expanded into named courses.');
      const qualifiers = siblingQualifiers(node.children);
      const childResults = node.children.filter(child => rule(child.text).kind !== 'annotation').map(child => {
        const notes = qualifiers.get(child) || [];
        if (notes.length) issues.add(field + ': a published recommendation or condition qualifies a course list.');
        return evaluate(child, [...nextPath, ...notes], {...flags, uncertain: flags.uncertain || notes.length > 0});
      });
      if (flags.uncertain || flags.elective || !flags.governed) return new Set();
      if (semantic.kind === 'all' || semantic.kind === 'heading') return union(childResults);
      if (semantic.kind === 'count') {
        if (semantic.minimum <= 0 || semantic.minimum > childResults.length) {
          if (semantic.minimum > childResults.length) issues.add(field + ': the selection count exceeds the captured alternatives: ' + text + '.');
          return new Set();
        }
        // A code is unavoidable when fewer than k alternatives can satisfy this
        // choose-k rule without it. Linked all-of branches stay one alternative.
        return new Set([...union(childResults)].filter(code => childResults.filter(set => !set.has(code)).length < semantic.minimum));
      }
      if (semantic.kind === 'credits' && semantic.minimum > 0 && childResults.length) {
        // At least one option is needed. Only codes guaranteed by every option
        // are entailed. Do not infer how many times a variable/repeatable course
        // can count, or turn a minimum-credit menu into compulsory coursework.
        return new Set([...childResults[0]].filter(code => childResults.every(set => set.has(code))));
      }
      return new Set();
    }

    const required = new Set();
    const qualifiers = siblingQualifiers(roots);
    let heading = [];
    for (const node of roots) {
      const semantic = node.type === 'course' ? null : rule(plain(node.text));
      if (semantic?.kind === 'annotation') continue;
      if (semantic?.kind === 'heading' && !node.children.length) { heading = [plain(node.text)]; continue; }
      let flags = heading.reduce((f, text) => contextFlags(text, f), {...initialFlags});
      // Unwrapped plan/emphasis alternatives are not a common program core.
      if (heading.some(text => /^(?:Plan\s+[IVX1-9]+|(?:non[- ]?)?thesis(?:\s|$)|.*\bemphasis\b|.*\bconcentration\b)/i.test(text))) flags.uncertain = true;
      const notes = qualifiers.get(node) || [];
      if (notes.length) { flags.uncertain = true; issues.add(field + ': a published recommendation or condition qualifies a course list.'); }
      for (const code of evaluate(node, [...heading, ...notes], flags)) required.add(code);
    }

    const byCode = new Map();
    for (const item of occurrences) {
      if (!byCode.has(item.code)) byCode.set(item.code, []);
      byCode.get(item.code).push(item);
    }
    const courses = ordered(byCode.keys()).map(code => {
      const items = byCode.get(code);
      const roles = items.map(item => item.flags.uncertain || !item.flags.governed ? 'unresolved' : item.flags.elective ? 'elective' : item.flags.choice ? 'choice' : 'unresolved');
      const role = required.has(code) ? 'required' : roles.includes('choice') ? 'choice' : roles.includes('elective') ? 'elective' : 'unresolved';
      const contexts = items.map((item, i) => ({...item.context, role: required.has(code) && !item.flags.uncertain && !item.flags.elective ? 'required' : roles[i]}));
      return {code, role, generalEducation: contexts.every(c => c.generalEducation), supporting: contexts.some(c => c.supporting),
        contexts: [...new Map(contexts.map(c => [JSON.stringify(c), c])).values()]};
    });
    return {courses, issues: ordered(issues), excludedCodes: ordered(excluded), titles: Object.fromEntries(occurrences.filter(x => x.title).map(x => [x.code, x.title]))};
  }

  function fieldValues(detail, fieldNames, lines, name) {
    const result = [];
    for (const [index, values] of detail.fields || []) {
      if (fieldNames[index] !== name) continue;
      for (const value of values) result.push(value.map(i => {
        if (typeof lines[i] !== 'string') throw Error('Missing published source line.');
        return lines[i];
      }));
    }
    return result;
  }

  function fullRows(lines, allowed) {
    const result = [];
    for (const line of lines) {
      if (!String(line).trim()) continue;
      const depth = (String(line).match(/^ */)[0].length / 2);
      const course = courseLine(line);
      if (course && allowed.has(course.code)) result.push([depth, 'course', course.code, course.credits, {title: course.title}]);
      else result.push([depth, 'note', String(line).trim()]);
    }
    return result;
  }

  function narrativeContexts(rows, code, field) {
    const contexts = [];
    function visit(node, path) {
      if (node.type === 'course') return;
      const text = plain(node.text), next = text ? [...path, text] : path;
      if (mentionedCodes(text, [code]).length) {
        const flags = next.reduce((f, label) => contextFlags(label, f), {generalEducation: false, supporting: false});
        contexts.push({field, path: next, role: 'unresolved', generalEducation: Boolean(flags.generalEducation && !flags.supporting), supporting: Boolean(flags.supporting)});
      }
      for (const child of node.children) visit(child, next);
    }
    for (const node of tree(rows)) visit(node, []);
    return contexts;
  }

  function mentionedCodes(text, codes) {
    const clean = plain(text).replace(/\*/g, '');
    return codes.filter(code => {
      const [subject, number] = code.split(' ');
      const subjectPattern = new RegExp('\\b' + subject + '(?=\\s|\\d)');
      const numberPattern = new RegExp('\\b' + number + '\\b');
      const exactPattern = new RegExp('\\b' + subject + '\\s*' + number + '\\b');
      return exactPattern.test(clean) || (subjectPattern.test(clean) && numberPattern.test(clean));
    });
  }

  function mergeCourses(entries) {
    const byCode = new Map();
    for (const entry of entries) {
      if (!byCode.has(entry.code)) byCode.set(entry.code, []);
      byCode.get(entry.code).push(entry);
    }
    const rank = {unresolved: 0, elective: 1, choice: 2, required: 3};
    return ordered(byCode.keys()).map(code => {
      const items = byCode.get(code), best = items.slice().sort((a, b) => rank[b.role] - rank[a.role])[0];
      const contexts = [...new Map(items.flatMap(x => x.contexts).map(c => [JSON.stringify(c), c])).values()];
      return {code, role: best.role, generalEducation: contexts.every(c => c.generalEducation === true), supporting: contexts.some(c => c.supporting === true), contexts};
    });
  }

  function buildRecord({id, structured, full, fieldNames, lines}) {
    if (!structured || !full || !Array.isArray(structured.groups) || !Array.isArray(full.fields)) throw Error('Missing published record ' + id + '.');
    if ((structured.parent || null) !== (full.parent || null)) throw Error('Concentration parent mismatch for ' + id + '.');
    const entries = [], titles = new Map(), issues = new Set(), conditions = [];
    for (const [groupName, captured] of structured.groups) {
      const field = FIELD_NAMES[groupName];
      if (!field) throw Error('Unrecognized requirement field: ' + groupName + '.');
      const allowed = new Set(captured.filter(row => row[1] === 'course').map(row => codeText(row[2])));
      const values = fieldValues(full, fieldNames, lines, field), seen = new Set(), excluded = new Set(), sourceRows = [];
      if (!values.length) issues.add(field + ': full source context is unavailable; course roles remain unresolved.');
      for (const value of values) {
        const rows = fullRows(value, allowed), analysis = classifyRows(rows, {field, forceUnresolved: field === 'Emphasis Rules'});
        if (field === 'Emphasis Rules' && allowed.size) issues.add('Emphasis Rules: pathway-dependent references are retained without inferring a universal program core.');
        sourceRows.push(rows);
        entries.push(...analysis.courses);
        for (const course of analysis.courses) seen.add(course.code);
        for (const code of analysis.excludedCodes) excluded.add(code);
        for (const issue of analysis.issues) issues.add(issue);
        for (const [code, title] of Object.entries(analysis.titles)) titles.set(code, title);
        for (const row of rows) if (row[1] !== 'course') conditions.push({field, text: plain(row[2])});
      }
      for (const code of allowed) if (!seen.has(code) && !excluded.has(code)) {
        const capturedContexts = sourceRows.flatMap(rows => narrativeContexts(rows, code, field));
        const contexts = capturedContexts.length ? capturedContexts : [{field, path: ['The named reference lacks a fully interpreted source rule.'], role: 'unresolved', generalEducation: false, supporting: false}];
        entries.push({code, role: 'unresolved', generalEducation: contexts.every(c => c.generalEducation), supporting: contexts.some(c => c.supporting), contexts});
        issues.add(field + ': ' + code + ' has unresolved source wording; no compulsory role is inferred.');
      }
    }
    const courses = mergeCourses(entries), allCodes = courses.map(c => c.code);
    // Narrative exceptions can qualify a formally listed course. Keep these as
    // unresolved conditions, not inferred equivalencies or transcript decisions.
    for (const name of ['Graduation Requirements', 'Requirements', 'Minor Requirements', 'Certificate Requirements', 'Concentration Requirements', 'Emphasis Rules']) {
      for (const value of fieldValues(full, fieldNames, lines, name)) for (const line of value) {
        if (/<[^>]+>/.test(line)) for (const block of plain(line).split(/\n+/)) conditions.push({field: name, text: block});
      }
    }
    for (const condition of conditions) {
      const fragments = condition.text.split(/(?<=[.!?])\s+(?=[A-Z][a-z]{2,}\b)/);
      for (const text of fragments) {
        if (!/\b(?:waiv\w*|exempt\w*|substitut\w*|recommended|suggested|optional|in lieu of|may be replaced|can be replaced|not required)\b/i.test(text)) continue;
        for (const code of mentionedCodes(text, allCodes)) {
          const course = courses.find(c => c.code === code);
          if (course.role !== 'required') continue;
          course.role = 'unresolved';
          course.contexts.push({field: condition.field, path: [text], role: 'unresolved', generalEducation: course.generalEducation, supporting: course.supporting});
          issues.add(condition.field + ': ' + code + ' has a published exception or qualification; its compulsory role needs review.');
        }
      }
    }
    if (structured.unresolved) issues.add('The captured structured record contains unresolved source information.');
    if (!courses.length) issues.add('No positive structured named-course references were captured for this record.');
    const descriptionNames = structured.parent ? ['Concentration Description', 'Program Description'] : ['Program Description'];
    let description = '', descriptionField = '';
    for (const name of descriptionNames) {
      const text = cleanDescription(fieldValues(full, fieldNames, lines, name).map(value => value.join('\n')).join('\n'));
      if (text) { description = text; descriptionField = name; break; }
    }
    if (!description) issues.add('No substantive program or concentration description was captured; language evidence may use published course titles.');
    return {description, descriptionField, titles: unique(courses.map(c => titles.get(c.code)).filter(Boolean)), courses, issues: ordered(issues), parentId: structured.parent || null};
  }

  return Object.freeze({METHOD_VERSION, FIELD_NAMES, plain, cleanDescription, courseLine, rule, tree, classifyRows, buildRecord});
});
