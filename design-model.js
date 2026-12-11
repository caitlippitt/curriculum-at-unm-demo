/* Original Curriculum Atlas planning prompts; not institutional policy. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasDesign=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const stages=[
  {
    "id": "diagnose",
    "title": "Understand your existing curriculum",
    "purpose": "Agree on a problem worth solving before selecting a solution. Distinguish a curricular problem from a scheduling, advising, or implementation problem.",
    "questions": [
      "What are students, advisors, and instructors experiencing? Where do they encounter unnecessary barriers or uncertainty?",
      "What evidence supports the concern, and what remains uncertain? Examine student pathways, enrollment, completion, advising feedback, assessment, and peer curricula as appropriate.",
      "Who needs to participate? How will a small working group share evidence with the whole faculty, surface disagreements, and document decisions?"
    ],
    "output": "A concise problem statement, a source-linked evidence summary, and an agreed faculty discussion plan.",
    "resources": [
      [
        "Explore public unit profiles",
        "unit-profiles.html"
      ],
      [
        "Authorized CEDAR evidence",
        "https://unm.cedarplatform.org/"
      ],
      [
        "Official UNM Catalog",
        "https://catalog.unm.edu/"
      ]
    ]
  },
  {
    "id": "purpose",
    "title": "Establish program purpose and goals",
    "purpose": "Establish what the degree promises its graduates and how it serves the discipline, students, and society.",
    "questions": [
      "What knowledge, skills, experiences, and perspectives should every graduate gain?",
      "What distinguishes this credential from related offerings? Which aspects of the disciplinary identity should be preserved as the curriculum changes?",
      "What student needs, disciplinary developments, community needs, and career or further-study opportunities should inform the program?"
    ],
    "output": "A short program purpose statement and a shared list of program goals, with documented tradeoffs.",
    "resources": [
      [
        "Explore published curriculum",
        "landscape.html"
      ],
      [
        "Compare historical offerings",
        "history.html"
      ]
    ]
  },
  {
    "id": "outcomes",
    "title": "Define student learning outcomes",
    "purpose": "Translate broad goals into observable capabilities that can be developed and assessed across the curriculum.",
    "questions": [
      "What should students understand and what should they be able to demonstrate by graduation?",
      "Are the outcomes sufficiently specific, assessable, and appropriate to the degree level?",
      "What authentic student work would provide evidence of each outcome, and how will faculty interpret that evidence?"
    ],
    "output": "A reviewed set of program-level outcomes with suggested assessment evidence; distinguish outcomes from courses, activities, and aspirations.",
    "resources": []
  },
  {
    "id": "alignment",
    "title": "Map courses to learning outcomes",
    "purpose": "Work backward from program outcomes to the learning experiences that develop them. Consider both program-level alignment and consistency across sections of foundational courses.",
    "questions": [
      "Where is each outcome introduced, reinforced, and demonstrated? Which courses are required, and which learning experiences depend on elective choices?",
      "Are students prepared consistently across sections and routes into the program? Where are gaps, productive repetition, or unnecessary duplication?",
      "What shared course-level outcomes, signature assignments, assessment artifacts, and instructor coordination would strengthen alignment while allowing disciplinary and pedagogical flexibility?"
    ],
    "output": "A curriculum map with course-to-outcome relationships, a progression level for each mapped relationship, candidate assessment artifacts, and course-alignment actions.",
    "resources": [
      [
        "Historical course requirements",
        "requirements.html"
      ]
    ]
  },
  {
    "id": "pathways",
    "title": "Design degree requirements and pathways",
    "purpose": "Design a clear, coherent route through the degree with appropriate flexibility and meaningful advanced learning.",
    "questions": [
      "How can students enter the program early? What common foundations, intermediate development, advanced study, and opportunities for application are essential?",
      "Which courses or competencies must be compulsory? Which can be met through transparent alternatives, electives, or specializations?",
      "How do prerequisites, corequisites, transfer credit, degree credits, and expected course offerings interact? Where are there avoidable bottlenecks or overly open choices?"
    ],
    "output": "A draft requirement structure, a prerequisite map, and sample first-time and transfer student pathways. Verify credit and policy constraints against current institutional sources.",
    "resources": [
      [
        "Design Degree Requirements & Evaluate Student Pathways",
        "degree-design.html"
      ],
      [
        "UNM Degree Roadmaps",
        "https://degrees.unm.edu/name_search"
      ],
      [
        "UNM Catalog",
        "https://catalog.unm.edu/"
      ],
      [
        "CEDAR Degree Explorer and pathways",
        "https://unm.cedarplatform.org/"
      ]
    ]
  },
  {
    "id": "capacity",
    "title": "Evaluate curricular feasibility",
    "purpose": "Test whether the unit can deliver the proposed curriculum reliably, including the courses and learning experiences it requires.",
    "questions": [
      "Who can teach each required course, how often can it be offered, and what section, lab, supervision, or advising resources are needed?",
      "What happens if a required course is not offered, a faculty member is unavailable, or student demand changes?",
      "Can a multi-year course rotation support both on-time progression and viable elective choice? What resource or scheduling assumptions need confirmation?"
    ],
    "output": "A course rotation and capacity check with alternate scenarios, resource assumptions, and unresolved risks.",
    "resources": [
      [
        "Evaluate Course Rotation & Instructional Feasibility",
        "rotation-feasibility.html"
      ],
      [
        "CEDAR course demand and instructional activity",
        "https://unm.cedarplatform.org/"
      ]
    ]
  },
  {
    "id": "experience",
    "title": "Evaluate the student experience",
    "purpose": "Examine the curriculum from the perspectives of students with different entry routes, scheduling constraints, and learning needs.",
    "questions": [
      "Can students and advisors understand the pathway, make informed choices, and recover from a missed course?",
      "How will the design support transfer students, part-time students, and those changing majors or following earlier catalog requirements?",
      "Where can internships, research, community-engaged learning, fieldwork, or other applied experiences develop and demonstrate outcomes? What support makes these opportunities accessible?"
    ],
    "output": "A student pathway review, a list of potential barriers and mitigations, and a plan for advising, accessibility, experiential learning, and catalog transitions.",
    "resources": [
      [
        "Degree Roadmaps",
        "https://degrees.unm.edu/name_search"
      ],
      [
        "Authorized student pathways evidence",
        "https://unm.cedarplatform.org/"
      ]
    ]
  },
  {
    "id": "consult",
    "title": "Coordinate across academic units",
    "purpose": "Treat curricular relationships as opportunities for early consultation, coordinated change, and shared learning pathways.",
    "questions": [
      "Which units teach courses required by your program or depend on courses you propose to modify? Which transfer partners or other academic programs may be affected?",
      "Where might shared requirements, complementary offerings, coordinated rotations, or joint experiential opportunities benefit students?",
      "What agreements, differences, and outstanding concerns need to be documented? How will faculty and advisors participate in transition planning?"
    ],
    "output": "An affected-unit and consultation record, including issues raised, responses, and actions to resolve outstanding dependencies.",
    "resources": [
      [
        "Course-change evidence lookup",
        "unit-profiles.html#courseImpact"
      ],
      [
        "Compare curricular relationships",
        "requirements.html#courseUseSection"
      ]
    ]
  },
  {
    "id": "review",
    "title": "Prepare for curricular review",
    "purpose": "Turn the faculty's design decisions into a coherent proposal and an actionable transition plan.",
    "questions": [
      "Does the proposal clearly explain its academic rationale, evidence, intended learning benefits, and the changes to requirements or courses?",
      "Are catalog language, credit totals, prerequisites, syllabi, roadmaps, assessment plans, and consultation records consistent?",
      "How will students move between old and new requirements? What advising communication, course equivalencies, approvals, resources, and implementation dates need confirmation?"
    ],
    "output": "A draft proposal brief, a supporting-document checklist, a transition plan, and confirmation of official submission requirements.",
    "resources": [
      [
        "Kuali Curriculum Management",
        "https://unm.kuali.co/cm/"
      ],
      [
        "Faculty Governance",
        "https://facgov.unm.edu/"
      ],
      [
        "Registrar resources",
        "https://registrar.unm.edu/faculty--staff-resources/index.html"
      ]
    ]
  },
  {
    "id": "sustain",
    "title": "Assess and refine your curriculum",
    "purpose": "Plan beyond approval. Assign responsibilities for consistent implementation, evaluation, and subsequent improvement.",
    "questions": [
      "Who will coordinate multi-section courses, program pathways, assessment evidence, and course rotation after the changes are approved?",
      "What indicators and student work will show whether the changes support learning and progression? How will faculty distinguish observed outcomes from anticipated benefits?",
      "When will faculty review implementation, revisit unresolved issues, and update materials or requirements? How will continuity be maintained when leadership changes?"
    ],
    "output": "An implementation and assessment plan with assigned responsibilities, evidence sources, review dates, and a process for ongoing improvement.",
    "resources": [
      [
        "Authorized CEDAR student and instructional evidence",
        "https://unm.cedarplatform.org/"
      ]
    ]
  }
];
const statuses=['Not started','In discussion','Decision documented','Revisit'];
const fields=[['evidence','Evidence and uncertainties'],['decision','Working decision or options'],['action','Deliverable, responsible role and next action']];
const clean=v=>String(v??'').trim();
function progress(records){const counts=Object.fromEntries(statuses.map(s=>[s,0]));for(const stage of stages){const s=records?.[stage.id]?.status;counts[statuses.includes(s)?s:statuses[0]]++;}return counts;}
const sessionSteps=[
 {minutes:10,title:'Summarize the evidence',fields:[['evidence','Curricular question, finding, source locator, date, scope and limitations']]},
 {minutes:15,title:'Choose a learning-outcome change',fields:[['outcome','Proposed learning outcome or alignment change, rationale and candidate assessment artifact']]},
 {minutes:10,title:'Test one student degree pathway',fields:[['pathway','Student starting point, affected requirements, barrier, mitigation or unanswered question']]},
 {minutes:10,title:'Agree on the decision, owner and date',fields:[['decision','Working decision, consultation needed and specific next action'],['owner','Responsible role or owner'],['date','Target date']]}
];
function sessionSection(session){
 const lines=['## Focused 45-minute faculty design session','','Working record; not an approval or official submission.',''];
 for(const step of sessionSteps){lines.push('### '+step.minutes+' minutes | '+step.title,'');for(const [key,title] of step.fields)lines.push(title+':','',clean(session?.[key])||'Not entered','');}
 return lines;
}
function sessionBrief(meta,session){
 return ['# Curriculum Atlas at UNM | Focused faculty design session','','Academic unit: '+(clean(meta?.unit)||'Not entered'),'Credential or scope: '+(clean(meta?.scope)||'Not entered'),'Working group / meeting date: '+(clean(meta?.meeting)||'Not entered'),'',...sessionSection(session),'Review the evidence and official requirements before advancing a curricular proposal. Keep this record in appropriate institutional storage.',''].join('\n');
}
function brief(meta,records,session){
 const lines=['# Curriculum Atlas at UNM | Curricular design working brief','','Independent planning aid; not an official submission, approval, or assessment report.','','Academic unit: '+(clean(meta?.unit)||'Not entered'),'Credential or scope: '+(clean(meta?.scope)||'Not entered'),'Working group / meeting date: '+(clean(meta?.meeting)||'Not entered'),''];
 if(sessionSteps.some(step=>step.fields.some(([key])=>clean(session?.[key]))))lines.push(...sessionSection(session));
 for(const [i,stage] of stages.entries()){const r=records?.[stage.id]||{};lines.push('## '+String(i+1).padStart(2,'0')+'. '+stage.title,'','Status: '+(statuses.includes(r.status)?r.status:statuses[0]),'', 'Target deliverable: '+stage.output,'');for(const [key,label] of fields)lines.push('### '+label,'',clean(r[key])||'Not entered','');}
 lines.push('---','','Review current institutional guidance and verify source dates, requirements, and permissions before sharing or using this brief in formal curricular review.','');
 return lines.join('\n');
}
/* Editable, local faculty workbench state. Never an approval or institutional record. */
const RECORD_LIMIT=1000000,FIELD_LIMIT=10000,META_LIMIT=240;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function recordText(v,max=FIELD_LIMIT){if(typeof v!=='string'||v.length>max)throw Error('Invalid or excessively long workbench field.');return v;}
const sessionKeys=sessionSteps.flatMap(s=>s.fields.map(([k])=>k));
function record(meta,records,session){
 const out={kind:'atlas-design-workbench',version:1,meta:{},records:{},session:{}};
 for(const k of ['unit','scope','meeting'])out.meta[k]=recordText(meta?.[k]??'',META_LIMIT);
 for(const stage of stages){const row=records?.[stage.id]??{},status=row.status??statuses[0];if(!statuses.includes(status))throw Error('Invalid stage status.');const v={status};for(const [k] of fields)v[k]=recordText(row[k]??'');out.records[stage.id]=v;}
 for(const k of sessionKeys)out.session[k]=recordText(session?.[k]??'',k==='date'?10:k==='owner'?META_LIMIT:FIELD_LIMIT);
 if(out.session.date){const v=out.session.date;if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('Invalid focused-session target date.');}
 if(JSON.stringify(out).length>RECORD_LIMIT)throw Error('Workbench record exceeds local size limit.');
 return out;
}
function validateRecord(raw){
 if(!object(raw)||raw.kind!=='atlas-design-workbench'||raw.version!==1||!object(raw.meta)||!object(raw.records)||!object(raw.session))throw Error('Not a supported editable faculty workbench record.');
 const exact=(o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 if(!exact(raw.meta,['unit','scope','meeting'])||!exact(raw.records,stages.map(s=>s.id))||!exact(raw.session,sessionKeys))throw Error('Incomplete or unexpected workbench fields.');
 for(const stage of stages){const row=raw.records[stage.id];if(!exact(row,['status',...fields.map(([k])=>k)])||!statuses.includes(row.status)||fields.some(([k])=>typeof row[k]!=='string'))throw Error('Invalid workbench stage record.');}
 if([...Object.values(raw.meta),...Object.values(raw.session)].some(v=>typeof v!=='string'))throw Error('Invalid workbench text.');
 return record(raw.meta,raw.records,raw.session);
}
function parseRecord(value){if(typeof value!=='string'||value.length>RECORD_LIMIT)throw Error('Workbench file exceeds local size limit.');return validateRecord(JSON.parse(value));}
return {stages,statuses,fields,progress,brief,sessionSteps,sessionBrief,record,validateRecord,parseRecord,RECORD_LIMIT,FIELD_LIMIT,META_LIMIT};
});
