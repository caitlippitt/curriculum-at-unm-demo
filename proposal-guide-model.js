/* Proposal drafts and conditional guidance. No form submission or workflow engine. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./proposal-guide-data.js') : root.AtlasProposalGuideData);
  if (node) module.exports = api; else root.AtlasProposalGuide = api;
})(typeof window === 'object' ? window : globalThis, function (D) {
  'use strict';
  if (!D) throw Error('Proposal guidance data must load before the guide model.');
  const VERSION = 1, MAX_FIELD = 20000, MAX_TOTAL = 2000000;
  const own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.prototype.toString.call(v) === '[object Object]';
  const clone = v => JSON.parse(JSON.stringify(v));
  const types = new Map(D.types.map(t => [t.id, t]));
  const fields = new Map(Object.values(D.fields).map(f => [f.id, f]));
  const options = new Map(Object.values(D.options).map(o => [o.id, o]));
  const newTypes = new Set(['newug', 'newgrad', 'cert']);
  function getType(id) { if (!types.has(id)) throw Error('Unknown proposal type.'); return types.get(id); }
  function exact(v, keys, label) {
    if (!object(v) || Object.keys(v).length !== keys.length || keys.some(k => !own(v, k))) throw Error('Incomplete or unexpected ' + label + ' fields.');
  }
  function allowedFields(type) { return new Set(type.sections.flatMap(s => s.fields.map(k => D.fields[k].id))); }
  function applicableOption(o, t) { return (!o.only || o.only.includes(t.id)) && (!o.course || t.family === 'course') && (!o.program || t.family === 'program'); }
  function allowedOptions(type) { return new Set(type.sections.flatMap(s => s.options.map(k => D.options[k])).filter(o => applicableOption(o, type)).map(o => o.id)); }
  function blank() { return {version: VERSION, drafts: {}}; }
  function validate(raw) {
    exact(raw, ['version', 'drafts'], 'proposal guide');
    if (raw.version !== VERSION || !object(raw.drafts)) throw Error('Unsupported proposal guide record.');
    const out = blank();
    for (const [id, draft] of Object.entries(raw.drafts)) {
      const t = getType(id), af = allowedFields(t), ao = allowedOptions(t);
      exact(draft, ['fields', 'options'], 'proposal draft');
      if (!object(draft.fields) || !object(draft.options)) throw Error('Proposal responses and options must be objects.');
      const checked = {fields: {}, options: {}};
      for (const [key, value] of Object.entries(draft.fields)) {
        if (!af.has(key) || typeof value !== 'string' || value.length > MAX_FIELD) throw Error('Invalid or excessively long proposal response: ' + key + '.');
        checked.fields[key] = value;
      }
      for (const [key, value] of Object.entries(draft.options)) {
        if (!ao.has(key) || typeof value !== 'string' || !options.get(key).values.some(v => v[0] === value)) throw Error('Invalid proposal option: ' + key + '.');
        checked.options[key] = value;
      }
      out.drafts[id] = checked;
    }
    if (JSON.stringify(out).length > MAX_TOTAL) throw Error('Proposal drafts exceed the supported project size. Download a copy before shortening the draft.');
    return out;
  }
  function setField(record, type, field, value) {
    const out = validate(record); getType(type);
    out.drafts[type] = out.drafts[type] || {fields: {}, options: {}};
    if (!allowedFields(getType(type)).has(field)) throw Error('This field is not part of the selected proposal type.');
    out.drafts[type].fields[field] = value;
    return validate(out);
  }
  function setOption(record, type, option, value) {
    const out = validate(record); getType(type);
    out.drafts[type] = out.drafts[type] || {fields: {}, options: {}};
    if (!allowedOptions(getType(type)).has(option)) throw Error('This option is not part of the selected proposal type.');
    out.drafts[type].options[option] = value;
    return validate(out);
  }
  function valuesFor(type, draftOptions) {
    const result = {};
    for (const id of allowedOptions(type)) {
      const o = options.get(id), value = draftOptions && draftOptions[id];
      result[id] = o.values.some(v => v[0] === value) ? value : o.fallback;
    }
    return result;
  }
  function contextFor(context = {}) {
    const value = (key, values, fallback) => values.includes(context[key]) ? context[key] : fallback;
    return {
      level: value('level', ['unsure', 'lower', 'upper', 'grad', 'dual'], 'unsure'),
      gen: value('gen', ['no', 'yes', 'unsure'], 'no'),
      campus: value('campus', ['main', 'branch', 'unsure'], 'main'),
      programLevel: value('programLevel', ['unsure', 'ug', 'grad'], 'unsure')
    };
  }
  function conditions(t, c, o) {
    const course = ['course', 'adoption', 'retirement-course'].includes(t.family);
    return {
      newSubject: t.id === 'newcourse' && o['new-subject'] === 'yes',
      variableCredits: t.family === 'course' && o['credit-format'] !== 'fixed',
      nonstandardGrade: t.family === 'course' && o.grading !== 'letter',
      aoa: t.family === 'course' && o.aoa !== 'no',
      graduateCourse: course && (['grad', 'dual'].includes(c.level) || ['double', 'starred'].includes(o['course-arrangement'])),
      lowerCourse: course && c.level === 'lower',
      gened: course && ['lower', 'unsure'].includes(c.level) && ['yes', 'unsure'].includes(c.gen),
      nestedProgram: (t.id === 'newminor' && ['concentration', 'emphasis'].includes(o['program-kind'])) || (t.id === 'programchange' && o['program-change-kind'] === 'concentration'),
      newProgram: newTypes.has(t.id),
      fullNewProgram: newTypes.has(t.id) && o.stage === 'full',
      licensure: t.family === 'program' && ['yes', 'review'].includes(o.licensure),
      shared: t.id === 'shared',
      transition: ['coursechange', 'programchange', 'shared', 'retirecourse', 'retireprogram'].includes(t.id)
    };
  }
  function routeFor(t, c, o) {
    const branch = c.campus === 'branch', course = ['course', 'adoption', 'retirement-course'].includes(t.family);
    const graduate = course ? ['grad', 'dual'].includes(c.level) || ['double', 'starred'].includes(o['course-arrangement']) : t.id === 'newgrad' || t.id === 'shared' || (t.id !== 'newug' && c.programLevel === 'grad');
    let steps, summary, notes = [];
    if (t.id === 'catalog') {
      summary = 'Use the relevant Other Forms request for a non-curricular catalog update.';
      steps = ['Locate the catalog page and proposed text', 'Confirm the update with the responsible unit and Registrar'];
      notes.push('A change to academic requirements or course content needs the appropriate curricular proposal.');
    } else if (t.id === 'adopt') {
      summary = 'The published adoption route uses Other Forms and Registrar review.';
      steps = ['Confirm the existing approved course and campus request', 'Registrar technical and course-availability review', 'Applicable state classification review', 'Registrar scheduling availability'];
      notes.push('The state classification step applies when needed. Confirm the applicable campus arrangement.');
    } else if (t.family.startsWith('retirement')) {
      summary = 'Prepare the retirement through the current course or program action and confirm its review route.';
      steps = ['Document the rationale and affected students', 'Coordinate with dependent programs and the responsible offices', 'Confirm the Kuali retirement action and required reviews'];
      notes.push('The public revision and deletion guidance does not establish the live retirement routing for every case.');
    } else if (t.family === 'course') {
      if (t.id === 'newcourse') {
        summary = 'The published new-course route includes academic review before the Registrar updates the record.';
        steps = branch ? ['Registrar technical review', 'Branch academic and library review', 'Associate Provost review', 'Registrar update after applicable approvals'] : ['Unit and Registrar technical review', 'College and library review', (graduate ? 'Graduate and ' : '') + 'Faculty Senate curricular review', 'Provost or applicable HSC review; Registrar update'];
        if (o['new-subject'] === 'yes') notes.push('The published route adds state review for a new subject code.');
      } else {
        summary = 'The published course-revision route begins with the sponsoring unit and technical review.';
        steps = branch ? ['Registrar technical review', 'Branch dean and curriculum review', 'Associate Provost review', 'Registrar update'] : ['Unit and Registrar technical review', 'College review' + (graduate ? ' and Graduate Studies review' : ''), 'Curricula Committee chair review', 'Registrar update'];
      }
    } else if (newTypes.has(t.id)) {
      summary = o.stage === 'preliminary' ? 'This selection is executive-summary planning before Kuali. Confirm the credential’s preliminary review route.' : 'The published new-program route includes preliminary review, institutional approvals, and applicable external review.';
      steps = o.stage === 'preliminary' ? ['Develop academic purpose, need, curriculum concept, and resources', 'Coordinate preliminary review with the responsible offices', 'Prepare the full proposal after the appropriate preliminary review'] : ['Document the preliminary review', 'Unit, technical, college, and academic committee review', 'Institutional governance and leadership review', 'Applicable state or external review; Registrar update'];
      notes.push('The route varies by credential, campus, and level. Confirm which Regents, state, graduate, and other external reviews apply.');
    } else {
      summary = t.id === 'newminor' ? 'Confirm the correct program or concentration form and its relationship to the parent curriculum.' : 'The published program route includes academic and institutional review of the proposed requirements.';
      steps = branch ? ['Registrar technical review', 'Branch academic and library review', 'Associate Provost review', 'Registrar update after applicable approvals'] : ['Unit and Registrar technical review', 'College and library review', (graduate ? 'Graduate and ' : '') + 'Faculty Senate curricular review', 'Provost or applicable HSC review; Senate and Registrar steps'];
      if (t.id === 'shared') notes.push('Coordinate the participating units and Graduate Studies. A shared-credit agreement must distinguish both degrees and each level’s requirements.');
      if (t.id === 'newminor' && o['program-kind'] === 'emphasis') notes.push('Confirm whether this option is handled in a parent-program revision rather than a separate credential.');
    }
    if (c.campus === 'unsure' && t.id !== 'catalog') notes.push('Confirm the campus route; branch academic and branch technical curricula may follow different processes.');
    if (['newcourse', 'coursechange'].includes(t.id) && c.level === 'unsure' && !['double', 'starred'].includes(o['course-arrangement'])) notes.push('Select the course level to show the relevant lower division or graduate guidance.');
    if (['yes', 'unsure'].includes(c.gen) && ['lower', 'unsure'].includes(c.level) && ['course', 'adoption'].includes(t.family)) notes.push('General Education designation has additional review; confirm the current designation process separately.');
    return {summary, steps, notes, sources: t.id === 'catalog' ? ['tips', 'resources'] : ['flow', t.source], qualifier: 'Published route outline, not a live Kuali workflow. Check the current form, routing, and deadlines with the responsible offices.'};
  }
  function template(typeId = 'newcourse', context = {}, draftOptions = {}) {
    const original = getType(typeId), c = contextFor(context), o = valuesFor(original, draftOptions);
    const concentration = (typeId === 'newminor' && o['program-kind'] === 'concentration') || (typeId === 'programchange' && o['program-change-kind'] === 'concentration');
    const t = concentration ? {...original, source: 'concentrations', label: typeId === 'programchange' ? 'Change an existing concentration' : 'New concentration', intro: 'Prepare the published concentration fields: proposal information, effective term, justification, associated forms, parent degree, concentration name and level, and requirement rules. Select the level above.'} : original;
    const when = conditions(t, c, o), seen = new Set();
    const preliminary = newTypes.has(t.id) && o.stage === 'preliminary';
    const sections = [];
    const sectionList = concentration ? [
      {id: 'proposal', title: 'Proposal and purpose', fields: ['sponsor','affiliation','effective','justification','linked'], options: ['programKind','programChangeKind']},
      {id: 'identity', title: 'Concentration information', fields: ['parentProgram','programTitle'], options: []},
      {id: 'requirements', title: 'Concentration requirements', fields: ['requirements'], options: []}
    ] : t.sections;
    for (const s of sectionList) {
      if (s.id === 'preliminary' && !newTypes.has(t.id)) continue;
      if (preliminary && !['proposal', 'preliminary', 'identity', 'documents'].includes(s.id)) continue;
      const sf = [];
      for (const key of s.fields) {
        const f = D.fields[key];
        if (f.when && !when[f.when]) continue;
        if (seen.has(f.id)) continue;
        if (preliminary && s.id === 'identity' && f.id !== 'program-description') continue;
        if (t.id === 'newminor' && f.id === 'concentrations') continue;
        seen.add(f.id);
        const descriptor = {...clone(f), ...(t.family.includes('program') && f.program ? clone(f.program) : {})};
        descriptor.source = f.source || t.source;
        if (f.id === 'justification') {
          const first = t.id === 'newcourse' ? 1 : t.family === 'program' ? 2 : 0;
          descriptor.examples = [descriptor.examples[first], ...descriptor.examples.filter((example, index) => index !== first)];
        }
        if (t.family.includes('program') && f.program?.source) descriptor.source = f.program.source;
        if (f.id === 'graduate-expectations' && c.level === 'grad' && !['double', 'starred'].includes(o['course-arrangement'])) {
          descriptor.label = 'Graduate learning and assessment';
          descriptor.help = 'Explain the advanced disciplinary learning, independent work, and assessment appropriate to this graduate course.';
          descriptor.detail = 'Use the current graduate expectations and grading guidance. For a course offered with an undergraduate counterpart, identify the distinct graduate work and confirm the course arrangement.';
        }
        if (t.id === 'newminor' && f.id === 'program-title') descriptor.label = o['program-kind'] === 'emphasis' ? 'Emphasis or track name' : 'Degree, Minor, or Certificate Name';
        if (concentration) {
          descriptor.source = 'concentrations';
          if (f.id === 'program-title') descriptor.label = 'Concentration Name';
          if (f.id === 'parent-program') { descriptor.label = 'Degree Name'; descriptor.help = 'Identify the associated degree in which this concentration will sit.'; descriptor.detail = 'Use the linked program record in Kuali. The published guide describes a separate concentration record for each associated degree.'; }
          if (f.id === 'program-requirements') descriptor.label = 'Concentration Requirements';
        }
        if (['attachments','student-transition','shared-credit-rules'].includes(f.id)) descriptor.planningNote = 'Atlas planning prompt. Use this material in the appropriate form section or supporting document; it is not a separate verified Kuali field.';
        if (['need','assessment','enrollment'].includes(f.id) || (f.id === 'resources' && t.family === 'program')) descriptor.planningNote = newTypes.has(t.id) ? 'Supporting-proposal content. Draft this material for the executive summary or full proposal attachment.' : 'Optional Atlas planning prompt. Use the relevant content in the justification or supporting documents.';
        if (f.id === 'program-outcomes') {
          descriptor.source = 'programs';
          if (t.id === 'newminor') descriptor.planningNote = 'Optional Atlas planning prompt for this program option. The published program guide identifies the Learning Outcomes field for degrees and certificates.';
          if (t.id === 'programchange') descriptor.planningNote = 'Published form field for degrees and certificates. For a minor revision, use this as optional Atlas planning guidance.';
        }
        if (f.id === 'sample-pathway' && t.id !== 'newug') descriptor.planningNote = 'Optional Atlas planning prompt here. The published guide specifies a sample degree plan for new baccalaureate programs.';
        if (f.id === 'program-duplication' && !newTypes.has(t.id)) descriptor.planningNote = 'Optional Atlas planning prompt. Describe relevant relationships in the justification or supporting documents.';
        if (f.id === 'retirement') descriptor.label = 'Justification: retirement or inactivation';
        sf.push(descriptor);
      }
      const so = s.options.map(k => D.options[k]).filter(v => applicableOption(v, t)).filter(v => !preliminary || v.id !== 'licensure').map(v => ({...clone(v), value: o[v.id]}));
      if (sf.length || so.length) sections.push({id: s.id, title: s.title, fields: sf, options: so});
    }
    const visibleControls = ['hub-type'];
    if (['course', 'adoption', 'retirement-course'].includes(t.family)) visibleControls.push('hub-level');
    if (['course', 'adoption'].includes(t.family) && ['lower', 'unsure'].includes(c.level)) visibleControls.push('hub-gen');
    if (t.id !== 'catalog') visibleControls.push('hub-campus');
    if (['programchange', 'newminor', 'cert', 'retireprogram'].includes(t.id)) visibleControls.push('hub-proglevel');
    return {id: t.id, label: t.label, family: t.family, intro: preliminary ? 'Draft the executive-summary content before completing Kuali. This shorter planning worksheet is not the initial Kuali form; choose Kuali program form above to prepare all published program fields.' : t.intro, source: t.source, context: c, options: o, sections, fields: sections.flatMap(s => s.fields), visibleControls, route: routeFor(t, c, o), preliminary, concentration, note: D.note};
  }
  function studio(t) {
    if (!t || !Array.isArray(t.sections)) throw Error('A proposal template is required.');
    const admin = new Set(D.studio.administrative), primaryOptions = new Set(['stage','program-kind','program-change-kind']);
    const administrative = [], preparationOptions = [];
    const sections = D.studio.flow.map(group => ({id:group.id, title:group.title, navTitle:group.navTitle, prompt:group.prompt, empty:group.empty, optionTitle:group.optionTitle, fields:[], options:[]}));
    const sectionById = new Map(sections.map(section => [section.id, section]));
    const fieldGroups = new Map(D.studio.flow.flatMap(group => group.fields.map(id => [id, group.id])));
    const optionGroups = new Map(D.studio.flow.flatMap(group => group.options.map(id => [id, group.id])));
    for (const section of t.sections) {
      for (const f of section.fields) {
        const copy = clone(f);
        if (admin.has(f.id)) administrative.push(copy);
        else sectionById.get(fieldGroups.get(f.id) || 'prepare').fields.push(copy);
      }
      for (const o of section.options) {
        const copy = clone(o);
        if (primaryOptions.has(o.id)) preparationOptions.push(copy);
        else sectionById.get(optionGroups.get(o.id) || 'prepare').options.push(copy);
      }
    }
    return {sections, administrative, preparationOptions, initialSection:sections.find(s => s.fields.some(f => ['justification','retirement'].includes(f.id)))?.id || sections.find(s => s.fields.length)?.id || sections[0]?.id || ''};
  }
  function microGuide(field, registry = {}, exampleOverride = null) {
    const supplied = registry.fields?.[field.id] || {}, example = exampleOverride?.text ? exampleOverride : supplied.example?.text ? supplied.example : field.examples?.[0];
    const sentence = example?.text?.match(/^.+?[.!?](?:\s|$)/s)?.[0]?.trim() || example?.text || '';
    const short = sentence.length <= 300 ? sentence : sentence.slice(0, 297).replace(/\s+\S*$/, '') + '…';
    return {principle: supplied.principle || field.help,
      selfCheck: supplied.selfCheck || D.studio.checks[field.id] || 'Is the response clear, accurate, and consistent with the supporting material?',
      example: example ? {text:short, fullText:example.text, label:example.label || 'Illustrative example', why:example.why || '', title:example.title || '', adapted:example.adapted === true, sourceId:example.sourceId || ''} : null,
      sourceIds: Array.isArray(supplied.sourceIds) ? supplied.sourceIds.filter(id => registry.sources?.[id]) : []};
  }
  function recordExamples(fieldId, typeId, resolvedOptions = {}, registry = {}) {
    const examples = registry.fields?.[fieldId];
    if (!Array.isArray(examples)) return [];
    return examples.filter(example => example.text && registry.sources?.[example.sourceId] &&
      (!example.scope?.types || example.scope.types.includes(typeId)) &&
      Object.entries(example.scope?.excludeOptions || {}).every(([id, values]) => !values.includes(resolvedOptions[id]))
    ).map(clone);
  }
  function preview(record, typeId, context = {}, project = {}) {
    const r = validate(record), draft = r.drafts[typeId] || {fields: {}, options: {}}, t = template(typeId, context, draft.options);
    const lines = ['# ' + t.label + ' — working proposal draft', '', 'Prepared in Curriculum Atlas at UNM. Review and enter the final responses in the current Kuali form.'];
    if (project.title) lines.push('Project: ' + project.title);
    if (project.programName) lines.push('Program: ' + project.programName);
    lines.push('', t.intro, '');
    for (const s of t.sections) {
      lines.push('## ' + s.title);
      for (const o of s.options) lines.push(o.label + ': ' + o.values.find(v => v[0] === o.value)[1]);
      for (const f of s.fields) { lines.push('', '### ' + f.label); if (f.planningNote) lines.push('[' + f.planningNote + ']'); lines.push(draft.fields[f.id]?.trim() || '[Not drafted]'); }
      lines.push('');
    }
    const visible = new Set(t.fields.map(f => f.id)), hidden = Object.entries(draft.fields).filter(([id, value]) => value.trim() && !visible.has(id));
    if (hidden.length) {
      lines.push('## Saved responses outside the current selection', 'These responses are retained from another option or preparation stage. Check whether they apply before using them in the current proposal.', '');
      for (const [id, value] of hidden) lines.push('### ' + fields.get(id).label, value, '');
    }
    // Project-level planning notes are distinct from responses entered for this proposal type.
    // Include only recorded material and never present it as a verified Kuali form field.
    const related=[
      ['Proposed change',project.review?.change],
      ['Student and curricular rationale',project.review?.rationale],
      ['Consultation and affected units',project.review?.consultations],
      ['Decisions to document',project.review?.decisions],
      ['Next steps',project.review?.nextSteps]
    ].filter(([,value])=>typeof value==='string'&&value.trim());
    const unresolved=project.sourceBasis?.unresolved||[];
    if(related.length||unresolved.length){
      lines.push('## Supporting planning context (not Kuali form responses)','The following notes are retained separately from the proposal fields above. Confirm their accuracy, relevance and status before incorporating them into an official submission.','');
      for(const [label,value] of related)lines.push('### '+label,value.trim(),'');
      if(unresolved.length){
        lines.push('### Published requirements requiring interpretation');
        for(const condition of unresolved)lines.push('- '+(typeof condition==='string'?condition:condition.message||condition.text||'Unresolved source condition'));
        lines.push('');
      }
    }
    lines.push('## Source and status note', D.note, D.institutionalScope, 'Guide sources:');
    const ids = new Set([t.source, 'flow', ...t.fields.map(f => f.source)]);
    for (const id of ids) { const s = D.sources[id]; if (s) lines.push('- ' + s.label + ' (' + s.date + '): ' + s.url); }
    lines.push('', 'This is a preparation document. It has not been submitted to Kuali and does not record an institutional approval.');
    return lines.join('\n') + '\n';
  }
  return {VERSION, MAX_FIELD, MAX_TOTAL, blank, validate, setField, setOption, template, studio, microGuide, recordExamples, preview, types: D.types.map(t => ({id: t.id, label: t.label, family: t.family}))};
});
