/* Curriculum Atlas: locally generated evidence and decision note. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasEvidence=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const groups=[
  {
    "title": "Frame the curricular question",
    "fields": [
      [
        "question",
        "Question or proposed decision",
        "What do we need to understand or decide, and why?",
        "textarea"
      ],
      [
        "scope",
        "Academic unit, credential or course scope",
        "Use a non-sensitive description of the scope.",
        "text"
      ]
    ]
  },
  {
    "title": "Record the evidence so it can be revisited",
    "fields": [
      [
        "source",
        "Source system, report or document",
        "Example: CEDAR > Pathways > Student Pathways; or catalog edition and page.",
        "text"
      ],
      [
        "locator",
        "Report locator, version or reference",
        "Record a reproducible report reference, public URL or approved internal file reference. Do not include credentials or sensitive tokens.",
        "text"
      ],
      [
        "retrieved",
        "Date retrieved or exported",
        "Record the date of the source snapshot; enter unknown if unavailable.",
        "text"
      ],
      [
        "period",
        "Reporting period, catalog edition or term status",
        "Distinguish finalized, provisional and future terms where relevant.",
        "text"
      ],
      [
        "population",
        "Population, filters, inclusion and exclusion rules",
        "Describe campus, academic unit, student group, courses, cohorts and other relevant filters.",
        "textarea"
      ],
      [
        "method",
        "Measure definitions and analytical choices",
        "For example: census vs end-of-term enrollment, cross-listing rules, what counts as passing, denominator, or transfer treatment. Record source definitions, not assumptions.",
        "textarea"
      ],
      [
        "reproduce",
        "Reproduction details and transformations",
        "Record report settings, relevant cone or code reference/version if available, and any subsequent aggregation or exclusions. If not known, identify what needs confirmation.",
        "textarea"
      ]
    ]
  },
  {
    "title": "Interpret before deciding",
    "fields": [
      [
        "finding",
        "Observed finding",
        "Describe what the evidence actually shows. Record an aggregate result only when appropriate for the intended audience.",
        "textarea"
      ],
      [
        "uncertainty",
        "Limitations, alternative explanations and unanswered questions",
        "What might change the interpretation? What additional evidence or consultation is needed? Distinguish association from cause.",
        "textarea"
      ]
    ]
  },
  {
    "title": "Record the decision and next steps",
    "fields": [
      [
        "consultation",
        "Perspectives and consultation",
        "Which roles or units contributed, and what questions or disagreements remain? Avoid personal or confidential details.",
        "textarea"
      ],
      [
        "decision",
        "Working decision, options or rationale",
        "Identify the decision under consideration or documented recommendation, including why an option was chosen or deferred.",
        "textarea"
      ],
      [
        "action",
        "Next action, responsible role and review date",
        "What will be done, by which role, and when will the evidence and decision be revisited?",
        "textarea"
      ]
    ]
  }
];
const required=["question","source","retrieved","period","population","method","finding","uncertainty"];
const fields=groups.flatMap(g=>g.fields);
const clean=v=>typeof v==='string'?v.trim():'';
const unresolved=v=>!clean(v)||/^(unknown|not known|not available|not recorded|tbd|to be confirmed|unverified)\b/i.test(clean(v));
function completeness(values){const missing=required.filter(k=>unresolved(values?.[k]));return {documented:required.length-missing.length,total:required.length,missing:missing.map(k=>fields.find(f=>f[0]===k)[1])};}
function note(values){
 const c=completeness(values);
 const lines=['CURRICULUM ATLAS AT UNM | EVIDENCE & DECISION NOTE','Independent working document. Not an institutional report, proposal submission or approval.','Documented evidence context: '+c.documented+' of '+c.total+' core fields (self-entered, not verified).','Missing or unresolved: '+(c.missing.join('; ')||'None flagged by this field check; source accuracy still requires review.'),''];
 for(const group of groups){lines.push(group.title.toUpperCase(),'');for(const [key,label] of group.fields)lines.push(label+':',clean(values?.[key])||'Not recorded','');}
 lines.push('Source and disclosure reminder: Verify source definitions, report settings, limitations and current institutional requirements. Use appropriate institutional storage and sharing permissions. Do not treat an observation as causal or a working decision as approval.','');
 return lines.join('\n');
}
return {groups,fields,required,completeness,note};
});
