/* Reproducible catalog-reference and catalog-language comparisons.
 * The scores describe captured evidence. They do not establish equivalence,
 * instructional quality, duplication, demand, or an approved shared pathway. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasConnectionAnalysis = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  const method = Object.freeze({
    version: 'catalog-connections-1',
    defaultLimit: 8,
    minimumTextTokens: 12,
    minimumDistinctTextTerms: 8,
    minimumSharedTextTerms: 3,
    minimumTextCosine: 0.05,
    language: 'Exact-word TF-IDF cosine on published program and concentration descriptions; sublinear term frequency and smoothed inverse document frequency.',
    tokenization: 'Lowercase Unicode-normalized words of at least three letters, with punctuation and possessives separated and a uniform English, academic and administrative stoplist removed. No stemming, synonyms or inferred course descriptions.',
    corpusNote: 'N counts available parent-program and concentration description records with at least one retained word; df counts records containing that word. Titles and requirement rules are outside this corpus.',
    textFormula: 'tf = 1 + ln(count); idf = 1 + ln((N + 1) / (df + 1)); cosine = dot product / vector lengths.',
    courseFormula: 'Jaccard = shared distinct codes / distinct codes in either active reference set. Directional coverage = shared codes / that side’s active set.',
    courseRanking: 'Descending captured-reference Jaccard, then shared-code count, then stable name and identity.',
    languageRanking: 'Descending description cosine, then shared-term count, then stable name and identity.',
    combinedRanking: 'Alternate the course and language rankings, beginning with courses, and show each external unit once. No weighted composite score.',
    textThresholdNote: 'The minimum text and shared-term rules are explicit discovery filters, not empirically validated academic-similarity thresholds.',
    titleFallbackNote: 'Course titles remain available as context but never qualify a language-only connection.',
    generalEducationNote: 'Explicitly marked General Education references are excluded by default. A supporting course outside General Education remains visible.',
    roleNote: 'Unresolved role references remain in named-code denominators and never become required through inference.',
    maximumCachedComparisons: 4096
  });
  const stopWords = new Set((
    'a about above after again against all also am an and any are aren as at be because been before being below between both but by can cannot could did do does doing don down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves ' +
    'unm university universities college colleges school schools student students course courses program programs degree degrees credit credits hour hours requirement requirements catalog admission admissions academic undergraduate graduate bachelors bachelor masters master doctorate doctoral minor minors certificate certificates concentration concentrations semester semesters applicant applicants faculty offered offers offering complete completed completion completing minimum maximum total must may one two three four five six seven eight nine ten first second third fourth new mexico information contact apply application applications website see include includes including provide provides designed required requires elective electives option options within following additional applicable appropriate available currently accordance pursuant please consult department departments successfully successful study studies knowledge skills prepare prepared preparation ability abilities learn learning technique techniques question questions focus focuses focused field fields concept concepts address addresses across graduates graduating majors major pursuing entrance careers career based broad breadth depth range emphasis emphasizes encourage encouraged opportunity opportunities gain gains take taking enable enables use uses used using understanding understand ' +
    'many well wide variety world majoring emphasizing emphasis emphasize develop develops developed developmentally advance advanced continue continuing build builds built base foundation foundations objective objectives professional profession professions education educational scientific science sciences graduation earn earned earning pursue further seeks seek seeking offer develop develop undergraduate undergraduates graduates experience experiences diverse diversity various several particular specifically essential important excellent excellence outstanding unique overall generally typically usually since throughout either neither whether even much every another become becoming becomes able towards toward beyond need needs needed related respective particular comprehensive introduction introductory ' +
    'advisor advisors adviser advisers advising advised departmental substitution substitutions possible possibility approval approve approved obtain obtained obtaining permission petition petitions enrollment enroll enrolled admitted eligible eligibility select selected selection regularly concurrently taken others place places time times teach teaches taught teaching content'
  ).split(/\s+/));
  const roles = new Set(['required', 'choice', 'elective', 'unresolved']);
  const sortText = (a, b) => String(a || '').localeCompare(String(b || ''), 'en', { numeric: true });
  const uniq = values => [...new Set(values)];
  const normalizeCode = value => String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const plain = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|amp|quot|apos|lt|gt);/g, entity => ({ '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' })[entity]).replace(/\s+/g, ' ').trim();
  const tokens = value => (plain(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]s\b/g, '').match(/[a-z]{3,}/g) || []).filter(word => !stopWords.has(word));
  const effectiveRole = occurrences => occurrences.some(o => o.role === 'required') ? 'required' : occurrences.some(o => o.role === 'unresolved') ? 'unresolved' : occurrences.some(o => o.role === 'choice') ? 'choice' : occurrences.some(o => o.role === 'elective') ? 'elective' : 'unresolved';

  function create(directory, evidence, hierarchy) {
    const records = new Map(directory.map(row => [row.id, row]));
    const source = evidence && evidence.records || {};
    const parents = (hierarchy && hierarchy.parents || directory.filter(row => !['Concentrations', 'Other catalog records'].includes(row.level))).slice().sort((a, b) => sortText(a.name, b.name) || sortText(a.campus, b.campus) || sortText(a.id, b.id));
    const parentById = new Map(parents.map(row => [row.id, row]));
    const childParent = new Map();
    for (const row of directory.filter(row => row.level === 'Concentrations')) {
      const parent = hierarchy && hierarchy.parentById.get(row.id) || records.get(source[row.id] && source[row.id].parentId);
      if (parent && parentById.has(parent.id)) childParent.set(row.id, parent);
    }
    const concentrations = directory.filter(row => childParent.has(row.id)).slice().sort((a, b) => sortText(a.parent, b.parent) || sortText(a.name, b.name) || sortText(a.id, b.id));
    const children = new Map();
    for (const child of concentrations) {
      const id = childParent.get(child.id).id;
      if (!children.has(id)) children.set(id, []);
      children.get(id).push(child);
    }
    const childrenOf = row => children.get(row.id) || [];
    const unitKeyFor = row => JSON.stringify([row.campus || '', row.unit || '', row.department || '']);
    const unitMap = new Map();
    for (const row of parents) {
      const key = unitKeyFor(row);
      if (!unitMap.has(key)) {
        const name = row.department || row.unit || 'Academic unit not recorded';
        unitMap.set(key, {
          key, id: 'unit:' + key, name,
          label: row.department && row.unit ? name + ' · ' + row.unit : name,
          campus: row.campus || '', unit: row.unit || '', department: row.department || '',
          departmentRecorded: Boolean(row.department),
          affiliationNote: row.department ? 'Recorded department and college affiliation; compound affiliations are kept intact.' : 'Department not recorded; grouped by the recorded college or academic area.',
          programIds: [], levels: []
        });
      }
      unitMap.get(key).programIds.push(row.id);
      unitMap.get(key).levels.push(row.level);
    }
    const units = [...unitMap.values()].map(unit => ({ ...unit, programIds: unit.programIds.slice().sort(sortText), levels: uniq(unit.levels).sort(sortText) })).sort((a, b) => sortText(a.name, b.name) || sortText(a.campus, b.campus) || sortText(a.key, b.key));
    for (const unit of units) unitMap.set(unit.key, unit);
    const profileCache = new Map(), unitCache = new Map(), vectorCache = new WeakMap(), comparisonCache = new Map(), segmentTokenCache = new WeakMap();

    // Each available, authored program/concentration description is one corpus
    // document. Titles, affiliation labels and course-selection rules are absent.
    const documentFrequency = new Map();
    let documentCount = 0;
    for (const row of [...parents, ...concentrations]) {
      const words = tokens(source[row.id] && source[row.id].description);
      if (!words.length) continue;
      documentCount++;
      for (const word of new Set(words)) documentFrequency.set(word, (documentFrequency.get(word) || 0) + 1);
    }
    const idf = word => 1 + Math.log((documentCount + 1) / ((documentFrequency.get(word) || 0) + 1));
    const unitFor = id => {
      const row = parentById.get(id) || childParent.get(id);
      return row ? unitMap.get(unitKeyFor(row)) : null;
    };
    function descriptionSegments(rows) {
      const segments = [], seen = new Set();
      for (const row of rows) {
        const record = source[row.id] || {}, text = plain(record.description);
        if (!text || seen.has(text)) continue;
        seen.add(text);
        segments.push({ recordId: row.id, recordName: row.name, parentId: childParent.get(row.id)?.id || null, kind: childParent.has(row.id) ? 'concentration' : 'program', field: record.descriptionField || (childParent.has(row.id) ? 'Concentration Description' : 'Program Description'), text, catalog: row.catalog || '' });
      }
      return segments;
    }
    function courseEvidence(selected, includeGeneralEducation) {
      const index = new Map(), excluded = new Set();
      for (const item of selected) {
        const row = item.row, parent = childParent.get(row.id) || row;
        for (const course of source[row.id]?.courses || []) {
          const code = normalizeCode(course.code);
          if (!code) continue;
          if (course.generalEducation && !course.supporting && !includeGeneralEducation) { excluded.add(code); continue; }
          if (!index.has(code)) index.set(code, []);
          index.get(code).push({
            recordId: row.id, recordName: row.name, programId: parent.id, programName: parent.name,
            parentId: childParent.has(row.id) ? parent.id : null,
            campus: parent.campus || '', level: parent.level || '', unitKey: unitKeyFor(parent), catalog: row.catalog || parent.catalog || '',
            role: roles.has(course.role) ? course.role : 'unresolved', conditional: Boolean(item.conditional),
            concentration: childParent.has(row.id), generalEducation: Boolean(course.generalEducation), supporting: Boolean(course.supporting),
            contexts: (course.contexts || []).map(context => ({ ...context, field: context.field || '', path: Array.isArray(context.path) ? context.path.slice() : [] }))
          });
        }
      }
      const courses = [...index].map(([code, occurrences]) => {
        const direct = occurrences.filter(occurrence => !occurrence.conditional), relevant = direct.length ? direct : occurrences;
        const concentrationDependent = direct.length === 0;
        const role = effectiveRole(relevant);
        return { code, role, scopeRole: concentrationDependent ? 'concentration' : role,
          requiredInScope: !concentrationDependent && role === 'required', concentrationDependent,
          concentrationOnly: occurrences.every(occurrence => occurrence.concentration), viaConcentrations: occurrences.some(occurrence => occurrence.concentration),
          generalEducation: occurrences.some(occurrence => occurrence.generalEducation), supporting: occurrences.some(occurrence => occurrence.supporting),
          occurrences, programIds: uniq(occurrences.map(occurrence => occurrence.programId)).sort(sortText)
        };
      }).sort((a, b) => sortText(a.code, b.code));
      return { courses, excludedGeneralEducation: [...excluded].filter(code => !index.has(code)).sort(sortText) };
    }
    function profile(id, options = {}) {
      const includeGeneralEducation = Boolean(options.includeGeneralEducation), key = id + '|' + includeGeneralEducation;
      if (profileCache.has(key)) return profileCache.get(key);
      const row = records.get(id), parent = parentById.get(id) || childParent.get(id);
      if (!row || !parent) return null;
      const isConcentration = childParent.has(id), nested = childrenOf(parent), unit = unitFor(id);
      const selected = isConcentration ? [{ row: parent, conditional: false }, { row, conditional: false }] : [{ row: parent, conditional: false }, ...nested.map(child => ({ row: child, conditional: true }))];
      const selectedRows = selected.map(item => item.row), courseData = courseEvidence(selected, includeGeneralEducation);
      const textSegments = descriptionSegments(isConcentration ? [parent, row] : [parent]);
      const titles = uniq(selectedRows.flatMap(item => (source[item.id]?.titles || []).map(plain)).filter(Boolean)).sort(sortText);
      const name = isConcentration ? parent.name + ' · ' + row.name : row.name;
      const result = {
        id, kind: isConcentration ? 'concentration' : 'program', name, recordName: row.name,
        program: { ...row, name, parentId: isConcentration ? parent.id : null }, parentId: isConcentration ? parent.id : null, parentName: isConcentration ? parent.name : '',
        campus: parent.campus || '', level: parent.level || '', levels: [parent.level], catalog: row.catalog || parent.catalog || '',
        unitKey: unit.key, unitLabel: unit.name, unit,
        scope: { kind: isConcentration ? 'concentration' : 'program', label: isConcentration ? 'Selected concentration and its parent program' : 'Parent program, including captured concentration options', parentId: parent.id, concentrationIds: isConcentration ? [row.id] : nested.map(child => child.id), includesConcentrations: isConcentration || nested.length > 0 },
        includeGeneralEducation, roleBasis: isConcentration ? 'Required within the selected concentration and parent scope' : 'Required in the parent program; concentration-only references remain conditional',
        ...courseData, textSegments, description: textSegments.map(segment => segment.text).join('\n\n'), titles,
        textSource: textSegments.length ? 'description' : titles.length ? 'titles-only' : 'missing',
        issues: uniq(selectedRows.flatMap(item => source[item.id]?.issues || [])), sourcePresent: selectedRows.some(item => Boolean(source[item.id]))
      };
      profileCache.set(key, result);
      return result;
    }
    function unitProfile(key, options = {}) {
      key = String(key || '').replace(/^unit:/, '');
      const unit = unitMap.get(key);
      if (!unit || options.campus && !['same', 'all', unit.campus].includes(options.campus)) return null;
      const includeGeneralEducation = Boolean(options.includeGeneralEducation), cacheKey = key + '|' + includeGeneralEducation;
      if (unitCache.has(cacheKey)) return unitCache.get(cacheKey);
      const memberProfiles = unit.programIds.map(id => profile(id, { includeGeneralEducation })), index = new Map();
      for (const member of memberProfiles) for (const course of member.courses) {
        if (!index.has(course.code)) index.set(course.code, []);
        index.get(course.code).push({ member, course });
      }
      const courses = [...index].map(([code, uses]) => {
        const occurrences = uses.flatMap(use => use.course.occurrences), requiredInScope = uses.some(use => use.course.requiredInScope);
        const concentrationDependent = uses.every(use => use.course.concentrationDependent);
        const direct = occurrences.filter(occurrence => !occurrence.conditional), relevant = direct.length ? direct : occurrences;
        // At unit level a verified option in one member program remains an
        // option even if another member's use is unresolved. All uses survive.
        const role = requiredInScope ? 'required' : relevant.some(occurrence => occurrence.role === 'choice') ? 'choice' : relevant.some(occurrence => occurrence.role === 'elective') ? 'elective' : concentrationDependent && relevant.some(occurrence => occurrence.role === 'required') ? 'required' : 'unresolved';
        return { code, role, scopeRole: concentrationDependent ? 'concentration' : role, requiredInScope, concentrationDependent,
          concentrationOnly: occurrences.every(occurrence => occurrence.concentration), viaConcentrations: occurrences.some(occurrence => occurrence.concentration),
          generalEducation: occurrences.some(occurrence => occurrence.generalEducation), supporting: occurrences.some(occurrence => occurrence.supporting), occurrences,
          programIds: uses.map(use => use.member.id).sort(sortText),
          programRoles: uses.map(use => ({ programId: use.member.id, programName: use.member.name, level: use.member.level, role: use.course.role, requiredInScope: use.course.requiredInScope, concentrationDependent: use.course.concentrationDependent }))
        };
      }).sort((a, b) => sortText(a.code, b.code));
      const memberRows = unit.programIds.flatMap(id => [parentById.get(id), ...childrenOf(parentById.get(id))]);
      const textSegments = descriptionSegments(memberRows), titles = uniq(memberProfiles.flatMap(member => member.titles)).sort(sortText);
      const result = { id: unit.id, kind: 'unit', name: unit.name, campus: unit.campus, level: 'All credential categories', levels: unit.levels.slice(), unitKey: key, unitLabel: unit.name, unit,
        parentId: null, programIds: unit.programIds.slice(), memberProfiles,
        scope: { kind: 'unit', label: 'All recorded parent programs and concentration options in this unit', levels: unit.levels.slice(), programIds: unit.programIds.slice(), includesConcentrations: memberRows.length > memberProfiles.length },
        includeGeneralEducation, roleBasis: 'Required in at least one member program, not necessarily every program in the unit', courses,
        excludedGeneralEducation: uniq(memberProfiles.flatMap(member => member.excludedGeneralEducation)).filter(code => !index.has(code)).sort(sortText),
        textSegments, description: textSegments.map(segment => segment.text).join('\n\n'), titles, textSource: textSegments.length ? 'description' : titles.length ? 'titles-only' : 'missing',
        issues: uniq(memberProfiles.flatMap(member => member.issues)), sourcePresent: memberProfiles.some(member => member.sourcePresent)
      };
      unitCache.set(cacheKey, result);
      return result;
    }
    function vector(entity) {
      if (vectorCache.has(entity)) return vectorCache.get(entity);
      const words = tokens(entity.description), counts = new Map(), weights = new Map();
      for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
      let norm = 0;
      for (const [word, n] of counts) { const weight = (1 + Math.log(n)) * idf(word); weights.set(word, weight); norm += weight * weight; }
      const result = { counts, weights, norm: Math.sqrt(norm), tokenCount: words.length, distinctTerms: counts.size };
      vectorCache.set(entity, result);
      return result;
    }
    function excerpts(entity, terms) {
      const termSet = new Set(terms), ranked = entity.textSegments.map(segment => {
        if (!segmentTokenCache.has(segment)) segmentTokenCache.set(segment, uniq(tokens(segment.text)));
        return { segment, hits: segmentTokenCache.get(segment).filter(word => termSet.has(word)) };
      }).filter(item => item.hits.length).sort((a, b) => b.hits.length - a.hits.length || sortText(a.segment.recordId, b.segment.recordId));
      return ranked.slice(0, 2).map(({ segment, hits }) => {
        const text = segment.text, lower = text.toLowerCase(), first = Math.min(...hits.map(word => lower.indexOf(word)).filter(n => n >= 0)), start = Math.max(0, Number.isFinite(first) ? first - 85 : 0), end = Math.min(text.length, start + 300);
        return { recordId: segment.recordId, recordName: segment.recordName, parentId: segment.parentId, kind: segment.kind, field: segment.field, catalog: segment.catalog, text: (start ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '') };
      });
    }
    function languageComparison(left, right) {
      const a = vector(left), b = vector(right), shared = [];
      let dot = 0;
      for (const [term, weight] of a.weights) if (b.weights.has(term)) {
        const contribution = weight * b.weights.get(term); dot += contribution;
        shared.push({ term, contribution, leftCount: a.counts.get(term), rightCount: b.counts.get(term), idf: idf(term) });
      }
      shared.sort((x, y) => y.contribution - x.contribution || sortText(x.term, y.term));
      const cosine = a.norm && b.norm ? Math.max(0, Math.min(1, dot / (a.norm * b.norm))) : null;
      const sufficientText = a.tokenCount >= method.minimumTextTokens && b.tokenCount >= method.minimumTextTokens && a.distinctTerms >= method.minimumDistinctTextTerms && b.distinctTerms >= method.minimumDistinctTextTerms;
      const qualified = sufficientText && shared.length >= method.minimumSharedTextTerms && cosine >= method.minimumTextCosine;
      const sharedTerms = shared.slice(0, 8).map(item => item.term);
      const reason = !left.description || !right.description ? 'A published program or concentration description is missing; course titles do not qualify a language connection.' : !sufficientText ? 'Too little substantive catalog description text for this comparison.' : shared.length < method.minimumSharedTextTerms ? 'Fewer than ' + method.minimumSharedTextTerms + ' shared substantive description terms.' : cosine < method.minimumTextCosine ? 'Description cosine is below the stated discovery filter.' : 'Supported by shared description terms and source excerpts; this is lexical evidence, not curricular equivalence.';
      const result = { cosine, qualified, sufficientText, sharedTerms, sharedTermCount: shared.length, termEvidence: shared.slice(0, 8), leftTokenCount: a.tokenCount, rightTokenCount: b.tokenCount, leftDistinctTerms: a.distinctTerms, rightDistinctTerms: b.distinctTerms, reason, corpusDocuments: documentCount };
      // Most candidate pairs never appear on screen. Build their readable
      // source excerpts only if the UI or an export actually requests them.
      let cachedExcerpts;
      Object.defineProperty(result, 'excerpts', { enumerable: true, get() { return cachedExcerpts || (cachedExcerpts = { left: excerpts(left, sharedTerms), right: excerpts(right, sharedTerms) }); } });
      return result;
    }
    function resolve(value, options = {}) {
      if (value && typeof value === 'object') return value;
      return unitMap.has(String(value || '').replace(/^unit:/, '')) ? unitProfile(value, options) : profile(value, options);
    }
    function compare(leftInput, rightInput, options = {}) {
      const left = resolve(leftInput, options), right = resolve(rightInput, options);
      if (!left || !right) return null;
      const cacheKey = JSON.stringify([left.id, left.includeGeneralEducation, right.id, right.includeGeneralEducation]);
      if (comparisonCache.has(cacheKey)) return comparisonCache.get(cacheKey);
      const rightCourses = new Map(right.courses.map(course => [course.code, course]));
      const groups = { requiredBoth: [], requiredOptional: [], optionalBoth: [], concentrationDependent: [], unresolved: [] };
      const shared = left.courses.filter(course => rightCourses.has(course.code)).map(course => {
        const other = rightCourses.get(course.code);
        const category = course.role === 'unresolved' || other.role === 'unresolved' ? 'unresolved' : course.concentrationDependent || other.concentrationDependent ? 'concentrationDependent' : course.requiredInScope && other.requiredInScope ? 'requiredBoth' : course.requiredInScope || other.requiredInScope ? 'requiredOptional' : 'optionalBoth';
        const row = { code: course.code, left: course, right: other, leftRole: course.scopeRole, rightRole: other.scopeRole, category, concentrationDependent: course.concentrationDependent || other.concentrationDependent, viaConcentrations: course.viaConcentrations || other.viaConcentrations, generalEducation: course.generalEducation || other.generalEducation, supporting: course.supporting || other.supporting };
        groups[category].push(row);
        return row;
      });
      const leftRequired = new Set(left.courses.filter(course => course.requiredInScope).map(course => course.code)), rightRequired = new Set(right.courses.filter(course => course.requiredInScope).map(course => course.code));
      const requiredSharedCount = [...leftRequired].filter(code => rightRequired.has(code)).length;
      const unionCount = left.courses.length + right.courses.length - shared.length, requiredUnionCount = leftRequired.size + rightRequired.size - requiredSharedCount;
      const result = { left, right, shared, ...groups,
        metrics: { sharedCount: shared.length, leftCount: left.courses.length, rightCount: right.courses.length, unionCount,
          jaccard: unionCount ? shared.length / unionCount : null, leftShare: left.courses.length ? shared.length / left.courses.length : null, rightShare: right.courses.length ? shared.length / right.courses.length : null,
          requiredSharedCount, leftRequiredCount: leftRequired.size, rightRequiredCount: rightRequired.size, requiredUnionCount, requiredJaccard: requiredUnionCount ? requiredSharedCount / requiredUnionCount : null,
          requiredLeftShare: leftRequired.size ? requiredSharedCount / leftRequired.size : null, requiredRightShare: rightRequired.size ? requiredSharedCount / rightRequired.size : null },
        language: languageComparison(left, right), courseQualified: shared.length > 0,
        roleBasis: left.kind === 'unit' || right.kind === 'unit' ? 'Unit role counts mean required in at least one represented program on that side.' : 'Roles apply to each selected program or concentration scope.'
      };
      if (comparisonCache.size >= method.maximumCachedComparisons) comparisonCache.delete(comparisonCache.keys().next().value);
      comparisonCache.set(cacheKey, result);
      return result;
    }
    const courseOrder = (a, b) => (b.metrics.jaccard ?? -1) - (a.metrics.jaccard ?? -1) || b.metrics.sharedCount - a.metrics.sharedCount || sortText(a.right.name, b.right.name) || sortText(a.right.id, b.right.id);
    const languageOrder = (a, b) => (b.language.cosine ?? -1) - (a.language.cosine ?? -1) || b.language.sharedTermCount - a.language.sharedTermCount || sortText(a.right.name, b.right.name) || sortText(a.right.id, b.right.id);
    const supports = (comparison, mode) => Boolean(comparison && (mode === 'courses' ? comparison.courseQualified : mode === 'language' ? comparison.language.qualified : comparison.courseQualified || comparison.language.qualified));
    const programMetadata = entity => entity.program || { id: entity.id, name: entity.name, campus: entity.campus, level: entity.level, parentId: entity.parentId, catalog: entity.catalog };
    function related(id, requested = {}) {
      const kind = requested.kind === 'unit' ? 'unit' : 'program', options = {
        kind, campus: requested.campus === 'all' ? 'all' : 'same', level: kind === 'unit' || requested.level === 'all' ? 'all' : 'same',
        includeGeneralEducation: Boolean(requested.includeGeneralEducation), mode: ['courses', 'language'].includes(requested.mode) ? requested.mode : 'both',
        limit: Number.isFinite(Number(requested.limit)) && Number(requested.limit) > 0 ? Math.floor(Number(requested.limit)) : method.defaultLimit, all: Boolean(requested.all)
      };
      const focus = kind === 'unit' ? unitProfile(unitMap.has(String(id).replace(/^unit:/, '')) ? id : unitFor(id)?.key, options) : profile(id, options);
      if (!focus) return { focus: null, items: [], total: 0, shown: 0, options, excluded: {}, message: 'The selected catalog identity is not available.' };
      const grouped = new Map(), excluded = { sameUnit: 0, campus: 0, level: 0, unsupported: 0 };
      if (kind === 'program') {
        for (const row of [...parents, ...concentrations]) {
          // Apply catalog scope before constructing potentially large nested
          // evidence profiles. A concentration uses its parent's broad level.
          const parent = parentById.get(row.id) || childParent.get(row.id);
          if (unitKeyFor(parent) === focus.unitKey) { excluded.sameUnit++; continue; }
          if (options.campus === 'same' && parent.campus !== focus.campus) { excluded.campus++; continue; }
          if (options.level === 'same' && parent.level !== focus.level) { excluded.level++; continue; }
          const candidate = profile(row.id, options);
          const comparison = compare(focus, candidate);
          if (!supports(comparison, options.mode)) { excluded.unsupported++; continue; }
          if (!grouped.has(candidate.unitKey)) grouped.set(candidate.unitKey, { unit: candidate.unit, comparisons: [] });
          grouped.get(candidate.unitKey).comparisons.push(comparison);
        }
        for (const group of grouped.values()) {
          group.course = group.comparisons.filter(comparison => comparison.courseQualified).sort(courseOrder)[0] || null;
          group.language = group.comparisons.filter(comparison => comparison.language.qualified).sort(languageOrder)[0] || null;
        }
      } else {
        const focusMembers = focus.programIds.flatMap(programId => [profile(programId, options), ...childrenOf(parentById.get(programId)).map(child => profile(child.id, options))]);
        for (const unit of units) {
          if (unit.key === focus.unitKey) { excluded.sameUnit++; continue; }
          if (options.campus === 'same' && unit.campus !== focus.campus) { excluded.campus++; continue; }
          const candidate = unitProfile(unit.key, options), aggregate = compare(focus, candidate);
          if (!supports(aggregate, options.mode)) { excluded.unsupported++; continue; }
          const candidates = unit.programIds.flatMap(programId => [profile(programId, options), ...childrenOf(parentById.get(programId)).map(child => profile(child.id, options))]), comparisons = [];
          for (const left of focusMembers) for (const right of candidates) {
            const comparison = compare(left, right);
            if (supports(comparison, options.mode)) comparisons.push(comparison);
          }
          const coursePairs = comparisons.filter(comparison => comparison.courseQualified).sort(courseOrder), languagePairs = comparisons.filter(comparison => comparison.language.qualified).sort(languageOrder);
          // An aggregate description alone cannot supply a supposed partner:
          // retain at least one independently supported program/concentration pair.
          const course = aggregate.courseQualified && coursePairs.length ? aggregate : null, language = aggregate.language.qualified && languagePairs.length ? aggregate : null;
          if (!(options.mode === 'courses' ? course : options.mode === 'language' ? language : course || language)) { excluded.unsupported++; continue; }
          grouped.set(unit.key, { unit, comparisons, aggregate, course, language, coursePair: coursePairs[0], languagePair: languagePairs[0] });
        }
      }
      const groups = [...grouped.values()], courseGroups = groups.filter(group => group.course).sort((a, b) => courseOrder(a.course, b.course) || sortText(a.unit.key, b.unit.key)), languageGroups = groups.filter(group => group.language).sort((a, b) => languageOrder(a.language, b.language) || sortText(a.unit.key, b.unit.key));
      const ordered = [], seen = new Set();
      const append = (group, selectedBy) => { if (group && !seen.has(group.unit.key)) { seen.add(group.unit.key); ordered.push({ group, selectedBy }); } };
      if (options.mode === 'courses') for (const group of courseGroups) append(group, 'courses');
      else if (options.mode === 'language') for (const group of languageGroups) append(group, 'language');
      else {
        let a = 0, b = 0;
        while (a < courseGroups.length || b < languageGroups.length) {
          while (a < courseGroups.length && seen.has(courseGroups[a].unit.key)) a++;
          if (a < courseGroups.length) append(courseGroups[a++], 'courses');
          while (b < languageGroups.length && seen.has(languageGroups[b].unit.key)) b++;
          if (b < languageGroups.length) append(languageGroups[b++], 'language');
        }
      }
      const shown = options.all ? ordered : ordered.slice(0, options.limit);
      const items = shown.map(({ group, selectedBy }) => {
        const representative = kind === 'unit' ? selectedBy === 'language' ? group.languagePair || group.coursePair : group.coursePair || group.languagePair : selectedBy === 'language' ? group.language || group.course : group.course || group.language;
        const match = kind === 'unit' ? group.aggregate : representative;
        const orderedComparisons = group.comparisons.slice().sort(selectedBy === 'language' ? languageOrder : courseOrder);
        const alternatives = [], alternativeIds = new Set([representative.right.id]);
        for (const comparison of orderedComparisons) if (!alternativeIds.has(comparison.right.id)) { alternativeIds.add(comparison.right.id); alternatives.push({ program: programMetadata(comparison.right), match: comparison }); }
        return { unit: group.unit, program: programMetadata(representative.right), match,
          programMatches: orderedComparisons.map(comparison => ({ left: comparison.left, right: comparison.right, comparison })),
          otherPrograms: alternatives, selectedBy, evidenceBasis: group.course && group.language ? 'both' : group.course ? 'courses' : 'language',
          courseMatch: group.course, languageMatch: group.language, programMatchCount: orderedComparisons.length };
      });
      return { focus, items, total: ordered.length, shown: items.length, options, excluded,
        message: ordered.length ? (ordered.length < method.defaultLimit ? 'Only ' + ordered.length + ' other units meet the active evidence and scope filters; no weaker or zero-evidence units were added.' : '') : 'No other unit meets the active evidence and scope filters. This does not establish absence of a curricular connection.' };
    }
    return { programs: parents, concentrations, units, profile, unitProfile, unitFor, compare, related, method: { ...method, corpusDocuments: documentCount, edition: evidence && evidence.edition || '', snapshot: evidence && evidence.snapshot || '', evidenceMethodVersion: evidence && evidence.methodVersion || '' } };
  }
  return { create, method };
});
