/* Atlas project review: explicit local artifacts; never institutional approval. */
(function(root,factory){'use strict';const node=typeof module==='object'&&module.exports;const api=factory(node?require('./degree-design-model.js'):root.AtlasDegreeDesign,node?require('./curriculum-map-model.js'):root.AtlasCurriculumMap,node?require('./rotation-model.js'):root.AtlasRotation,node?require('./design-model.js'):root.AtlasDesign,node?require('./evidence-model.js'):root.AtlasEvidence);if(node)module.exports=api;else root.AtlasProjectReview=api;})(typeof window==='object'?window:globalThis,function(D,M,R,W,E){
'use strict';
const fields=[['workbench','Faculty working brief or focused session record','mixed','design-workbench.html'],['evidence','Evidence and rationale note','mixed','evidence-note.html'],['degree','Degree scenario or baseline/proposal comparison','json','degree-design.html'],['mapping','Curriculum map','json','curriculum-map.html'],['rotation','Rotation feasibility scenario','json','rotation-feasibility.html']];
const keys=fields.map(f=>f[0]);
const summaryFields=[['change','Proposed change'],['rationale','Why this change matters'],['decisions','Decisions and open questions']];
const summaryLimit=20000;
const maxText=1000000,maxJson=5000000,maxBundle=12000000;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const string=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Invalid or excessively long text.');return v;};
const blank=()=>({kind:'atlas-project-review',version:3,title:'',summary:Object.fromEntries(summaryFields.map(([k])=>[k,''])),notes:'',artifacts:Object.fromEntries(keys.map(k=>[k,null]))});
function artifact(key,raw){
 if(raw===null)return null;
 if(key==='workbench'||key==='evidence'){if(obj(raw))return key==='workbench'?W.validateRecord(raw):E.validateRecord(raw);const value=string(raw,maxText);return value.trim()?value:null;}
 if(key==='degree')return raw?.kind==='atlas-degree-comparison'?D.validateComparison(raw):D.validate(raw);
 if(key==='mapping')return M.validate(raw);
 if(key==='rotation')return R.validate(raw);
 throw Error('Unknown artifact type.');
}
function parse(key,value,format='auto'){if(!keys.includes(key))throw Error('Unknown artifact type.');if(key==='workbench'||key==='evidence'){const input=string(value,maxText);if(!['auto','text','json'].includes(format))throw Error('Unsupported note format.');if(format==='json'||(format==='auto'&&input.trimStart().startsWith('{')))return artifact(key,JSON.parse(input.replace(/^\uFEFF/,'')));return artifact(key,input);}return artifact(key,JSON.parse(string(value,maxJson)));}
function validate(raw){
 if(!obj(raw)||raw.kind!=='atlas-project-review'||![1,2,3].includes(raw.version)||!obj(raw.artifacts))throw Error('Not a supported Atlas project review bundle.');
 const s=blank();s.title=string(raw.title,240);s.notes=string(raw.notes,20000);
 if(raw.version===3){
  if(!obj(raw.summary)||Object.keys(raw.summary).length!==summaryFields.length||summaryFields.some(([k])=>!Object.hasOwn(raw.summary,k)))throw Error('Not a supported planning summary.');
  for(const [k] of summaryFields)s.summary[k]=string(raw.summary[k],summaryLimit);
 }
 for(const k of keys){if(!Object.hasOwn(raw.artifacts,k))throw Error('Missing artifact slot: '+k);s.artifacts[k]=artifact(k,raw.artifacts[k]);}
 return s;
}
function parseBundle(value){return validate(JSON.parse(string(value,maxBundle)));}
const code=v=>String(v??'').trim().toUpperCase().replace(/\s+/g,' ');
const text=v=>String(v??'').trim();
const desc=v=>text(v)||'Not entered';
function noteText(key,a){if(!a)return 'Not attached.';if(typeof a==='string')return a;return key==='workbench'?W.brief(a.meta,a.records,a.session):E.note(a.values);}
function proposal(d){return d?.kind==='atlas-degree-comparison'?d.proposal:d;}
function review(raw){
 const s=validate(raw),a=s.artifacts,d=proposal(a.degree),issues=[],add=(area,message)=>issues.push({area,message});
 const views=[['Degree',d],['Learning map',a.mapping],['Rotation',a.rotation]].filter(x=>x[1]);
 for(const key of ['unit','edition']){
  const values=views.map(([label,v])=>[label,text(v[key])]);
  if(values.some(x=>!x[1]))add('Context','Missing '+key+' in '+values.filter(x=>!x[1]).map(x=>x[0]).join(', ')+'. Verify scope.');
  if(new Set(values.filter(x=>x[1]).map(x=>x[1])).size>1)add('Context','Different '+key+' labels: '+values.filter(x=>x[1]).map(x=>x.join(': ')).join('; ')+'. Confirm the artifacts describe the intended scope.');
 }
 const selected=d?d.courses.filter(c=>c.kind==='Course'&&c.placement!=='Not selected'):[];
 const normRows=rows=>rows.map(c=>code(c.code));
 const required=d?new Set(d.groups.filter(g=>g.mode==='All listed').flatMap(g=>g.members)) :new Set();
 function checkLocal(label,local,kind){
  if(!local)return;
  const rows=local.courses.filter(c=>kind!=='rotation'||c.role!=='Other offering'),codes=normRows(rows);
  if(codes.some(c=>!c))add(label,'One or more local course rows have no course code.');
  const dup=[...new Set(codes.filter((c,i)=>c&&codes.indexOf(c)!==i))];if(dup.length)add(label,'Duplicate local course codes: '+dup.join(', ')+'. Resolve identities before comparison.');
  if(!d)return;
  const scope=kind==='mapping'?d.courses.filter(c=>c.kind==='Course'):selected,source=new Set(normRows(scope).filter(Boolean));
  if(!local.degreeContext)add(label,'No source degree snapshot attached. The local scenario may be standalone.');
  else if(JSON.stringify(local.degreeContext)!==JSON.stringify(d))add(label,'Attached source degree snapshot differs from the primary proposal. Reconcile deliberately; the tool will not overwrite either record.');
  const active=new Set(codes.filter(Boolean));
  const missing=[...source].filter(c=>!active.has(c)),extra=[...active].filter(c=>!source.has(c));
  if(missing.length)add(label,(kind==='mapping'?'Curriculum courses':'Selected degree courses')+' absent from the local scenario: '+missing.join(', ')+'.');
  if(extra.length)add(label,'Additional local course codes: '+extra.join(', ')+'. Confirm whether intentionally included.');
  for(const c of scope){
   const k=code(c.code);if(!k||scope.filter(x=>code(x.code)===k).length!==1)continue;
   const matches=rows.filter(x=>code(x.code)===k);if(matches.length!==1)continue;
   const x=matches[0],expected=required.has(c.id);
   if((x.role==='Required')!==expected)add(label,k+': required-course role differs from the degree\u2019s all-listed groups. Check whether scope or choice rules explain the difference.');
   if(kind==='rotation'){
    if(x.credits!==c.credits)add(label,k+': entered credits differ from the primary degree scenario.');
    const term=c.placement==='Term'?c.term:c.placement==='Prior credit'?-1:null;
    if(x.term!==term)add(label,k+': pathway placement differs from the primary degree scenario.');
    if(x.repeatLimit!==c.repeatLimit||x.repeatBasis!==c.repeatBasis||JSON.stringify(x.extraEnrollments)!==JSON.stringify(c.extraEnrollments))add(label,k+': repeat-enrollment assumptions differ.');
   }
  }
  if(kind==='rotation'&&JSON.stringify(D.terms(d).map(t=>t.label))!==JSON.stringify(R.terms(local).map(t=>t.label)))add(label,'Planning-slot labels differ. Compare timing before interpreting placement checks.');
 }
 checkLocal('Learning map',a.mapping,'mapping');checkLocal('Rotation',a.rotation,'rotation');
 const degree=d?D.analyze(d):null;
 const changes=a.degree?.kind==='atlas-degree-comparison'?D.changeDetails(a.degree.baseline,d):null;
 const comparison=a.degree?.kind==='atlas-degree-comparison'?D.compare(a.degree.baseline,d).rows:null;
 const rotation=a.rotation?R.evaluate(a.rotation):null;
 const mapping=a.mapping?M.summarize(a.mapping).map((o,i)=>({...o,statement:a.mapping.outcomes[i].statement,evidence:a.mapping.courses.flatMap(c=>{const cell=M.cell(a.mapping,c.id,o.id);return cell.stage==='D'&&text(cell.artifact)?[{course:desc(c.code||c.title),role:c.role,artifact:cell.artifact}]:[];})})):null;
 if(a.mapping&&!mapping.length)add('Learning map','No program learning outcomes entered.');
 if(a.mapping&&!a.mapping.courses.length)add('Learning map','No mapped course rows entered.');
 if(mapping)for(const o of mapping){if(!o.statement.trim())add('Learning map',desc(o.label)+': outcome statement not entered.');if(!o.required.D)add('Learning map',desc(o.label)+': no demonstration in a course marked required; verify pathway-specific coverage.');if(!o.requiredArtifacts)add('Learning map',desc(o.label)+': no candidate demonstration artifact in a required course.');}
 if(d&&!selected.length)add('Degree','No selected named course rows. Credit blocks or other requirements may still be unresolved.');
 if(a.rotation&&!a.rotation.courses.length)add('Rotation','No course rows entered; absence of modeled conflicts is not evidence of feasibility.');
 return {state:s,degree,changes,comparison,mapping,rotation,issues};
}
function narrative(lines,s){for(const [k,label] of summaryFields)if(text(s.summary[k]))lines.push('',label.toUpperCase(),s.summary[k]);}
function summary(raw){
 const q=review(raw),s=q.state,attached=fields.filter(([k])=>s.artifacts[k]),l=['CURRICULUM ATLAS AT UNM | PLANNING SUMMARY'];
 if(text(s.title))l.push('Project: '+s.title);
 narrative(l,s);
 if(text(s.notes))l.push('','NEXT STEPS & CONSULTATION',s.notes);
 if(attached.length){
  l.push('','SUPPORTING RECORDS',attached.map(([,label])=>label).join('; ')+'.');
  if(q.degree)l.push('Degree plan: '+q.degree.total.known+' known selected credits; '+q.degree.conflicts+' modeled conflicts; '+q.degree.reviews+' review items.');
  if(q.mapping)l.push('Curriculum map: '+q.mapping.length+' learning outcomes; '+q.mapping.reduce((n,o)=>n+o.evidence.length,0)+' candidate assessment examples.');
  if(q.rotation)l.push('Course rotation: '+q.rotation.conflicts+' modeled conflicts; '+q.rotation.reviews+' review items.');
  if(q.issues.length)l.push('Questions across supporting records: '+q.issues.length+'. See the detailed worksheet report.');
 }
 l.push('','Faculty working document.','');
 return l.join('\n');
}
function brief(raw){
 const q=review(raw),s=q.state,a=s.artifacts,d=proposal(a.degree),l=['CURRICULUM ATLAS AT UNM | DETAILED WORKSHEET REPORT','Independent working document. Not an official proposal, degree audit, assessment determination or approval.','Project: '+desc(s.title),'Working scope: '+(d?[d.unit,d.program,d.edition,d.route].filter(Boolean).join(' | ')||'Not entered':'No degree scenario attached')];
 narrative(l,s);l.push('','ATTACHED ARTIFACTS');
 for(const [k,label] of fields)l.push(label+': '+(a[k]?'Attached (user-supplied, not verified)':'Not attached'));
 l.push('','CROSS-TOOL RECONCILIATION & OPEN QUESTIONS','Findings flag differences and missing context, not formal approval requirements.');
 if(q.issues.length)for(const i of q.issues)l.push('• '+i.area+': '+i.message);else l.push('No differences flagged by these limited checks. Verify scope, assumptions and requirements independently.');
 l.push('','DEGREE DESIGN');
 if(q.degree){const v=q.degree;l.push('Known unique selected credits: '+v.total.known+'; unknown credit entries: '+v.total.unknown,'Known upper-division credits: '+v.upper.known,'Modeled conflicts: '+v.conflicts+'; review items: '+v.reviews,'Entered assumptions: '+desc(d.assumptions));for(const i of v.issues)l.push('• '+i.level+' | '+i.category+': '+i.message);}
 else l.push('Not attached.');
 if(q.comparison){l.push('','Baseline → proposal (known values, not institutional certification)');for(const [name,x,y] of q.comparison)l.push(name+': '+x+' → '+y);l.push('Explicit change record:');if(!q.changes.length)l.push('No modeled changes.');for(const c of q.changes)l.push(c.category+' | '+c.identity+' | '+c.change,'  Baseline: '+c.baseline,'  Proposal: '+c.proposal);}
 l.push('','LEARNING ALIGNMENT & CANDIDATE ASSESSMENT EVIDENCE');
 if(q.mapping){for(const o of q.mapping){l.push(desc(o.label)+' — '+desc(o.statement),'  Required course mappings I/R/D: '+[o.required.I,o.required.R,o.required.D].join('/')+'; choice/elective: '+[o.optional.I,o.optional.R,o.optional.D].join('/')+'; undecided: '+[o.unknown.I,o.unknown.R,o.unknown.D].join('/'));for(const e of o.evidence)l.push('  '+e.course+' | '+e.role+' | '+e.artifact);if(!o.evidence.length)l.push('  No demonstration artifact recorded.');}if(!q.mapping.length)l.push('No outcomes entered.');}
 else l.push('Not attached.');
 l.push('','ROTATION & INSTRUCTIONAL FEASIBILITY');
 if(q.rotation){l.push('Modeled conflicts: '+q.rotation.conflicts+'; review items: '+q.rotation.reviews,'Entered assumptions: '+desc(a.rotation.assumptions),'Prior completion assumptions: '+desc(a.rotation.prior));for(const i of q.rotation.issues)l.push('• '+i.level+' | '+i.category+' | '+i.course+' | '+i.term+': '+i.message);}
 else l.push('Not attached.');
 l.push('','FACULTY DECISIONS (SOURCE RECORD)',noteText('workbench',a.workbench),'','EVIDENCE AND RATIONALE (SOURCE RECORD)',noteText('evidence',a.evidence),'','CONSULTATION, RECONCILIATION & NEXT STEPS',desc(s.notes),'','Before submission: confirm current catalog and policy, scope and evidence definitions, consultation and resource needs, transition and assessment plans, and official Kuali instructions. Do not treat modeled counts as a determination of readiness or approval. Retain the source artifacts and use appropriate institutional storage.','');
 return l.join('\n');
}
return {fields,summaryFields,summaryLimit,maxText,maxJson,maxBundle,blank,artifact,parse,validate,parseBundle,review,summary,brief,noteText};
});
