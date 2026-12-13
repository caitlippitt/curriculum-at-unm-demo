/*
 * Synchronize native learning/rotation records with a project's degree design.
 *
 * sync(project, 'mapping'|'rotation', {degree, map, rotation}) -> {record, notes}
 * needsSync(project, kind, {degree}) -> boolean
 *
 * Inputs are never mutated. Unsafe shortening, ambiguous identities and capacity
 * failures throw before a result is returned, so callers retain the old record.
 * Existing planner IDs and authored evidence survive. Prior degreeContext links
 * a previous exact code to its persistent creation identity within the same degree
 * scope. Legacy rows can use c-numbers only when both lack a creation identity;
 * exact-code matching is the fallback. IDs are not course equivalence evidence.
 */
(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasPlanningModel = api;
})(typeof window === 'object' ? window : globalThis, function() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const code = value => String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const MAP_RETAINED = 'Outside the current degree selection. ';
  const ROTATION_RETAINED = 'Retained as an offering outside the current degree selection. ';
  const sameScope = (a, b) => !!a && ['unit', 'program', 'edition', 'route'].every(key => a[key] === b[key]);
  const sameCreation = (a, b) => !!a && !!b && (a.creationId || b.creationId ? !!a.creationId && a.creationId === b.creationId : a.id === b.id);
  const withoutPrefix = (text, prefix) => text.startsWith(prefix) ? text.slice(prefix.length) : text;
  function bounded(text, limit, message) {
    if (text.length > limit) throw Error(message + ' The existing record was retained; no text was truncated.');
    return text;
  }
  function appendNote(original, note, limit, label) {
    if (!note || original.includes(note)) return original;
    return bounded([original, note].filter(Boolean).join('\n'), limit, label + ' has no room for the preservation note.');
  }
  function byUniqueCode(rows) {
    const grouped = new Map();
    for (const row of rows) {
      const value = code(row.code);
      if (!value) continue;
      if (!grouped.has(value)) grouped.set(value, []);
      grouped.get(value).push(row);
    }
    return new Map([...grouped].filter(([, matches]) => matches.length === 1).map(([value, matches]) => [value, matches[0]]));
  }
  function selectedCourses(degree) {
    return degree.courses.filter(course => course.kind === 'Course' && course.placement !== 'Not selected');
  }
  function matches(existing, desired, previousDegree, degree, notes) {
    const source = byUniqueCode(selectedCourses(degree));
    const previous = byUniqueCode((previousDegree?.courses || []).filter(course => course.kind === 'Course'));
    const result = new Map(), used = new Set();
    if (sameScope(previousDegree, degree)) {
      for (const next of desired) {
        const currentSource = source.get(code(next.code));
        const candidates = existing.filter(row => sameCreation(previous.get(code(row.code)), currentSource));
        if (candidates.length > 1) throw Error('More than one existing planner row refers to ' + next.code + '. Reconcile the duplicate identities before synchronizing; the existing record was retained.');
        if (candidates.length === 1) { result.set(next, candidates[0]); used.add(candidates[0].id); }
      }
    } else if (previousDegree) {
      notes.push('The degree scope changed. Existing evidence was matched by exact course code; row IDs were not treated as course equivalences across programs or editions.');
    }
    for (const next of desired) {
      if (result.has(next)) continue;
      const candidates = existing.filter(row => !used.has(row.id) && code(row.code) === code(next.code));
      if (candidates.length > 1) throw Error('More than one existing planner row uses ' + next.code + '. Reconcile the duplicates before synchronizing; the existing record was retained.');
      if (candidates.length === 1) { result.set(next, candidates[0]); used.add(candidates[0].id); }
    }
    return {rows: result, retained: existing.filter(row => !used.has(row.id))};
  }
  function verifyUnique(rows) {
    const seen = new Set();
    for (const row of rows) {
      const value = code(row.code);
      if (!value) continue;
      if (seen.has(value)) throw Error('Synchronizing would leave duplicate rows for ' + value + '. Existing evidence was retained; reconcile that identity before continuing.');
      seen.add(value);
    }
  }
  function previousStarter(kind, previous, models) {
    if (!previous) return null;
    try { return kind === 'mapping' ? models.degree.mapStarter(previous, models.map) : models.degree.rotationStarter(previous, models.rotation); }
    catch (_) { return null; } // Preserve authored fields if the old source no longer converts.
  }

  function mapping(project, degree, models, notes) {
    const M = models.map, desired = models.degree.mapStarter(degree, M);
    if (!project.mapping) return M.validate(desired);
    const output = M.validate(project.mapping), previous = output.degreeContext;
    const priorGenerated = byUniqueCode(previousStarter('mapping', previous, models)?.courses || []);
    const linked = matches(output.courses, desired.courses, previous, degree, notes);
    const additions = desired.courses.filter(row => !linked.rows.has(row));
    if (output.courses.length + additions.length > M.MAX_COURSES) throw Error('The learning map would exceed ' + M.MAX_COURSES + ' rows while retaining existing learning evidence. The existing map was retained; review its scope before adding more courses.');
    for (const next of desired.courses) {
      let row = linked.rows.get(next);
      if (!row) { row = M.addCourse(output); Object.assign(row, {...next, id: row.id}); continue; }
      const oldCode = code(row.code), oldPathway = withoutPrefix(row.pathway, MAP_RETAINED), priorPathway = priorGenerated.get(oldCode)?.pathway;
      row.code = next.code;
      row.title = next.title || row.title;
      row.role = next.role;
      if (!oldPathway || oldPathway === priorPathway) row.pathway = next.pathway;
      else {
        row.pathway = oldPathway;
        if (oldPathway !== next.pathway) notes.push(next.code + ': the authored learning-map pathway note was preserved. Current degree groups are available in the linked degree context.');
      }
      if (oldCode !== code(next.code)) notes.push(oldCode + ' is now ' + next.code + ' in the degree. Its learning-map row, outcome relationships and demonstration evidence were preserved; review the renamed course.');
    }
    for (const row of linked.retained) {
      row.role = 'Undecided';
      row.pathway = bounded(MAP_RETAINED + withoutPrefix(row.pathway, MAP_RETAINED), 240, 'The scope note for ' + (row.code || row.id) + ' would overwrite its existing pathway text.');
    }
    if (linked.retained.length) notes.push(linked.retained.length + ' learning-map course row(s) are outside the current degree selection. They remain Undecided, with their learning outcomes, cells and assessment evidence intact.');
    output.unit = desired.unit; output.program = desired.program; output.edition = desired.edition;
    output.degreeContext = models.degree.validate(degree);
    verifyUnique(output.courses);
    return M.validate(output);
  }

  function hasAssumptionsAt(record, index) {
    return record.courses.some(course => course.offerings[index] && Object.values(course.offerings[index]).some(value => value !== null && value !== '')) || record.pools.some(pool => pool.available[index] !== null && pool.available[index] !== undefined);
  }
  function rotation(project, degree, models, notes) {
    const R = models.rotation, desired = models.degree.rotationStarter(degree, R);
    if (!project.rotation) return R.validate(desired);
    const output = R.validate(project.rotation), previous = output.degreeContext;
    const generated = previousStarter('rotation', previous, models), priorGenerated = byUniqueCode(generated?.courses || []);
    const beforeTerms = R.terms(output).map(term => term.label), oldHorizon = output.horizon;
    const changedDates = R.terms(desired).filter((term, index) => index < oldHorizon && beforeTerms[index] !== term.label && hasAssumptionsAt(output, index));
    // The existing model rejects loss of entered future offerings, pool budgets,
    // pathway placements, and repeat enrollments. Work only on the validated copy.
    try { R.resize(output, desired.horizon); }
    catch (error) { throw Error('Rotation was not synchronized. ' + error.message + ' The existing rotation and its source context were retained.'); }
    const linked = matches(output.courses, desired.courses, previous, degree, notes);
    const additions = desired.courses.filter(row => !linked.rows.has(row));
    if (output.courses.length + additions.length > R.MAX_COURSES) throw Error('The rotation would exceed ' + R.MAX_COURSES + ' rows while retaining existing offerings and resources. The existing rotation was retained; review its scope before adding more courses.');
    for (const next of desired.courses) {
      let row = linked.rows.get(next);
      if (!row) { row = R.addCourse(output); Object.assign(row, clone({...next, id: row.id})); continue; }
      const oldCode = code(row.code), authoredNotes = withoutPrefix(row.notes, ROTATION_RETAINED), oldGeneratedNotes = priorGenerated.get(oldCode)?.notes;
      row.code = next.code;
      row.title = next.title || row.title;
      row.role = next.role; row.credits = next.credits; row.term = next.term;
      // An unknown degree-level repeat policy does not erase a policy authored
      // in the rotation. Explicit degree values take precedence when present.
      row.repeatLimit = next.repeatLimit ?? row.repeatLimit;
      row.repeatBasis = next.repeatBasis || row.repeatBasis;
      row.extraEnrollments = clone(next.extraEnrollments);
      row.notes = !authoredNotes || authoredNotes === oldGeneratedNotes ? next.notes : authoredNotes;
      if (oldCode !== code(next.code)) {
        row.rulesReviewed = false;
        const note = 'Degree course renamed from ' + oldCode + ' to ' + next.code + '. Authored prerequisite and corequisite text was retained unchanged and needs review.';
        row.notes = appendNote(row.notes, note, 2000, next.code + ' course notes');
        notes.push(note);
      }
    }
    for (const row of linked.retained) {
      const priorPath = [];
      if (row.term !== null) priorPath.push(row.term === -1 ? 'prior credit' : beforeTerms[row.term]);
      for (const enrollment of row.extraEnrollments) priorPath.push((enrollment.term === -1 ? 'prior credit' : enrollment.term === null ? 'unplaced' : beforeTerms[enrollment.term]) + ' (' + (enrollment.credits ?? 'unknown') + ' credits)');
      row.notes = bounded(ROTATION_RETAINED + withoutPrefix(row.notes, ROTATION_RETAINED), 2000, 'The scope note for ' + (row.code || row.id) + ' would overwrite existing course notes.');
      if (priorPath.length) row.notes = appendNote(row.notes, 'Previous student-pathway placements: ' + priorPath.join('; ') + '.', 2000, (row.code || row.id) + ' course notes');
      row.role = 'Other offering'; row.term = null; row.extraEnrollments = [];
    }
    if (linked.retained.length) notes.push(linked.retained.length + ' course row(s) are outside the current degree selection. They remain Other offering, with prerequisite text, offerings, resource assignments and workload assumptions preserved; their student-pathway placements were cleared.');
    output.unit = desired.unit; output.scope = desired.scope; output.edition = desired.edition;
    output.startYear = desired.startYear; output.startSeason = desired.startSeason;
    output.termLabels = clone(desired.termLabels); output.creditLimit = desired.creditLimit;
    if (!output.assumptions || output.assumptions === generated?.assumptions) output.assumptions = desired.assumptions;
    if (changedDates.length) {
      const note = 'Planning-slot dates changed: ' + changedDates.map(term => beforeTerms[term.index] + ' → ' + term.label).join('; ') + '. Existing offering and resource assumptions remain in the same slot positions; review their calendar alignment.';
      output.assumptions = appendNote(output.assumptions, note, 4000, 'Rotation assumptions');
      notes.push(note);
    }
    if (desired.horizon > oldHorizon) notes.push('The rotation now has ' + desired.horizon + ' planning slots. Existing assumptions were preserved; added offering and resource slots remain unknown.');
    if (desired.horizon < oldHorizon) notes.push('The rotation now has ' + desired.horizon + ' planning slots. Only empty later slots were removed.');
    output.degreeContext = models.degree.validate(degree);
    verifyUnique(output.courses);
    return R.validate(output);
  }

  function sync(project, kind, models) {
    if (!['mapping', 'rotation'].includes(kind)) throw Error('Choose learning alignment or rotation planning.');
    if (!models?.degree || (kind === 'mapping' && !models.map) || (kind === 'rotation' && !models.rotation)) throw Error('The required planning model is unavailable.');
    if (!project?.degree) throw Error('Create or load a degree design before synchronizing this planning view. Existing planning work was retained.');
    const degree = models.degree.validate(project.degree), notes = [];
    const record = kind === 'mapping' ? mapping(project, degree, models, notes) : rotation(project, degree, models, notes);
    const creditBlocks = degree.courses.filter(course => course.kind === 'Credit block' && course.placement !== 'Not selected');
    if (creditBlocks.length) notes.push(creditBlocks.length + ' selected credit block(s) remain in the degree context. They do not become named course rows in ' + (kind === 'mapping' ? 'the learning map.' : 'the rotation.'));
    if (!selectedCourses(degree).length) notes.push('No named courses are currently selected in the degree. Choose the intended course options in Design; existing planning evidence remains available outside that selection.');
    return {record, notes: [...new Set(notes)]};
  }
  function needsSync(project, kind, models) {
    if (!['mapping', 'rotation'].includes(kind)) throw Error('Unknown planning record.');
    if (!project?.degree) return false;
    if (!models?.degree) throw Error('The degree model is unavailable.');
    const record = project[kind];
    if (!record?.degreeContext) return true;
    return JSON.stringify(models.degree.validate(project.degree)) !== JSON.stringify(models.degree.validate(record.degreeContext));
  }

  return Object.freeze({sync, needsSync});
});
