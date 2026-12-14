/* Faculty-authored program structure over one degree inventory.
 * Structure sections, requirement rules and student placement are independent.
 * This model never writes course data or infers a program section from a code.
 */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasProgramMap=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const VERSION=1,MAX_SECTIONS=24,MAX_ASSIGNMENTS=2000;
 const TEMPLATES={
  undergraduate:[
   ['Lower division foundations','Introductory knowledge and preparation for the program.'],
   ['Gateway and methods','Entry points, disciplinary methods and the skills students build on.'],
   ['Upper division requirements','The common body of advanced study.'],
   ['Advanced study and concentrations','Focused study, concentrations and other advanced options.'],
   ['Electives','Course options that add breadth or depth.'],
   ['Culminating experience','Capstone, applied, research or other culminating work.']
  ],
  graduate:[
   ['Entry preparation','Preparation or foundational study for entering graduate students.'],
   ['Research and methods','Research design, disciplinary methods and professional practice.'],
   ['Required graduate study','The common body of graduate study.'],
   ['Advanced specialization','Focused study, concentrations and advanced seminars.'],
   ['Graduate electives','Options that support students’ academic or professional goals.'],
   ['Thesis, dissertation or culminating work','Program-specific research, examinations, projects or practice.']
  ],
  credential:[
   ['Foundations','Preparation and introductory study for the minor or certificate.'],
   ['Gateway and methods','Entry points and methods that support the credential.'],
   ['Required study','The common body of study for the credential.'],
   ['Advanced or focused study','Focused knowledge, skills or optional areas of study.'],
   ['Electives','Options that add breadth or depth to the credential.'],
   ['Applied or culminating work','Projects, practice or other culminating work where applicable.']
  ]
 };
 const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const normalizedCode=value=>String(value||'').trim().toUpperCase().replace(/\s+/g,' ');
 const edition=value=>String(value||'').replace(/[-–—]/g,'-').replace(/\s+/g,'');
 const unique=values=>[...new Set(values)];
 const ROLE_KEYS=['required','choice','elective','concentration','unresolved','block'];
 // Abstract patterns illustrate a design discussion. They are not inventory
 // entries, catalog claims, prerequisites or a recommended student schedule.
 const EXAMPLES={
  undergraduate:[
   {patterns:[['Introductory concepts','required'],['Supporting foundation','required']],rule:'An example rule: complete both shared foundations.',question:'What preparation should all students have in common?'},
   {patterns:[['Methods option A','choice'],['Methods option B','choice']],rule:'An example rule: choose one approved methods course.',question:'Which methods open access to more advanced work?'},
   {patterns:[['Core study A','required'],['Core study B','required']],rule:'An example rule: complete the common core.',question:'Which ideas and practices define the program?'},
   {patterns:[['Advanced option A','choice'],['Advanced option B','choice'],['Advanced option C','choice']],rule:'An example rule: select advanced work within a defined area.',question:'Where can students develop a coherent area of depth?'},
   {patterns:[['Elective option A','elective'],['Elective option B','elective'],['Elective option C','elective']],rule:'An example rule: choose from an approved elective list to meet a stated credit minimum.',question:'Where should students have room to broaden or personalize their study?'},
   {patterns:[['Capstone option','choice'],['Applied project option','choice']],rule:'An example rule: complete one culminating option.',question:'Where will students bring their learning together and demonstrate it?'}
  ],
  graduate:[
   {patterns:[['Disciplinary preparation','required'],['Research orientation','required']],rule:'An example rule: define the shared preparation needed for this program.',question:'What preparation is needed, and how will different entry backgrounds be handled?'},
   {patterns:[['Research design','required'],['Specialist method','choice']],rule:'An example rule: complete research design and an appropriate specialist method.',question:'How will students develop sound disciplinary inquiry?'},
   {patterns:[['Graduate core A','required'],['Graduate core B','required']],rule:'An example rule: complete the common graduate core.',question:'What advanced knowledge and practices should every graduate develop?'},
   {patterns:[['Specialist seminar A','choice'],['Specialist seminar B','choice']],rule:'An example rule: choose a coherent set of advanced seminars.',question:'How does focused study support students’ scholarly or professional goals?'},
   {patterns:[['Graduate elective A','elective'],['Graduate elective B','elective']],rule:'An example rule: choose approved electives within the program’s limits.',question:'What breadth or complementary expertise will support the program’s goals?'},
   {patterns:[['Research route','choice'],['Professional project route','choice']],rule:'An example rule: define the coursework and milestones for each approved route.',question:'What final work demonstrates the program’s learning expectations?'}
  ],
  credential:[
   {patterns:[['Shared introduction','required']],rule:'An example rule: complete a shared introduction.',question:'What foundation gives this credential a coherent starting point?'},
   {patterns:[['Methods option A','choice'],['Methods option B','choice']],rule:'An example rule: choose the preparation appropriate to the credential.',question:'Which skills make the focused study accessible?'},
   {patterns:[['Core course A','required'],['Core course B','required']],rule:'An example rule: complete the credential’s common core.',question:'What learning defines this minor or certificate?'},
   {patterns:[['Focused option A','choice'],['Focused option B','choice']],rule:'An example rule: choose focused study from a defined set.',question:'Where can students deepen a particular interest or skill?'},
   {patterns:[['Elective option A','elective'],['Elective option B','elective']],rule:'An example rule: use approved electives for additional breadth or depth.',question:'Which choices add value without obscuring the credential’s purpose?'},
   {patterns:[['Applied project option','choice'],['Portfolio option','choice']],rule:'An example rule: include a demonstration of learning where it fits the credential.',question:'How might students connect and demonstrate what they have learned?'}
  ]
 };
 function roleCounts(entries){
  const counts=Object.fromEntries(ROLE_KEYS.map(key=>[key,0]));
  for(const entry of entries){const key=entry.role?.key||entry.role;counts[ROLE_KEYS.includes(key)?key:'unresolved']++;}
  return {...counts,total:entries.length};
 }
 function illustration(template='undergraduate'){
  const map=empty(template);
  return {kind:'illustrative-program-structure',readOnly:true,template,sections:map.sections.map((section,index)=>{
   const example=EXAMPLES[template][index],patterns=example.patterns.map(([label,role])=>({label,role}));
   return {id:'example-'+(index+1),title:section.title,description:section.description,patterns,rule:example.rule,question:example.question,roleCounts:roleCounts(patterns)};
  })};
 }
 function exact(value,keys,label){if(!object(value)||Object.keys(value).length!==keys.length||keys.some(key=>!own(value,key)))throw Error('Incomplete or unexpected '+label+' fields.');}
 function text(value,max,label,required=false){if(typeof value!=='string'||value.length>max||required&&!value.trim())throw Error('Enter a valid '+label+(required?' that is not blank.':'.'));return value;}
 function empty(template='undergraduate'){
  if(!own(TEMPLATES,template))throw Error('Choose a supported program map template.');
  return {version:VERSION,template,sections:TEMPLATES[template].map(([title,description],i)=>({id:'section-'+(i+1),title,description})),assignments:[]};
 }
 function validate(raw){
  exact(raw,['version','template','sections','assignments'],'program map');
  if(raw.version!==VERSION||!own(TEMPLATES,raw.template))throw Error('Not a supported program map.');
  if(!Array.isArray(raw.sections)||raw.sections.length>MAX_SECTIONS)throw Error('A program map can have up to '+MAX_SECTIONS+' sections.');
  if(!Array.isArray(raw.assignments)||raw.assignments.length>MAX_ASSIGNMENTS)throw Error('The program map has too many course assignments.');
  const ids=new Set(),keys=new Set();
  const sections=raw.sections.map(section=>{
   exact(section,['id','title','description'],'program section');
   if(typeof section.id!=='string'||!/^section-[1-9]\d{0,5}$/.test(section.id)||ids.has(section.id))throw Error('Each program section needs a unique identifier.');
   ids.add(section.id);return {id:section.id,title:text(section.title,160,'section title',true),description:text(section.description,600,'section description')};
  });
  const assignments=raw.assignments.map(assignment=>{
   exact(assignment,['courseKey','sectionId'],'course assignment');
   const key=text(assignment.courseKey,700,'course assignment identity',true);
   if(!/^(creation:|legacy:)/.test(key)||keys.has(key))throw Error('A course can appear in only one program section.');
   if(!ids.has(assignment.sectionId))throw Error('A course assignment refers to a missing program section.');
   keys.add(key);return {courseKey:key,sectionId:assignment.sectionId};
  });
  return {version:VERSION,template:raw.template,sections,assignments};
 }
 function courseKey(course){
  if(!course||typeof course.id!=='string')throw Error('A course identity is required.');
  if(course.creationId)return 'creation:'+course.creationId;
  return 'legacy:'+course.id+':'+(course.kind||'Course')+':'+normalizedCode(course.kind==='Credit block'?course.title:course.code);
 }
 function assign(raw,course,sectionId){
  const map=validate(raw),key=typeof course==='string'?course:courseKey(course);
  if(sectionId&&!map.sections.some(section=>section.id===sectionId))throw Error('Choose an existing program section.');
  map.assignments=map.assignments.filter(assignment=>assignment.courseKey!==key);
  if(sectionId)map.assignments.push({courseKey:key,sectionId});
  return validate(map);
 }
 function renameSection(raw,id,title,description){
  const map=validate(raw),section=map.sections.find(item=>item.id===id);
  if(!section)throw Error('This program section is no longer available.');
  section.title=title;if(description!==undefined)section.description=description;return validate(map);
 }
 function addSection(raw,title='New program section',description=''){
  const map=validate(raw);let n=1;while(map.sections.some(section=>section.id==='section-'+n))n++;
  map.sections.push({id:'section-'+n,title,description});return validate(map);
 }
 function removeSection(raw,id){
  const map=validate(raw);
  if(!map.sections.some(section=>section.id===id))throw Error('This program section is no longer available.');
  map.sections=map.sections.filter(section=>section.id!==id);
  map.assignments=map.assignments.filter(assignment=>assignment.sectionId!==id);
  return validate(map);
 }
 function templateFor(project,options={}){
  const directory=Array.isArray(options.directory)?options.directory:[];
  const parent=directory.find(row=>row.id===project?.programId),selected=directory.find(row=>row.id===(project?.concentrationId||project?.programId));
  const level=String(parent?.level||selected?.level||''),award=String(parent?.award||selected?.award||'');
  if(/Graduate|professional/.test(level)||/\(graduate\)|Master|Doctor|Juris|Education Specialist/.test(award))return 'graduate';
  if(/Minors|Certificates/.test(level)||/Certificate/.test(award))return 'credential';
  return 'undergraduate';
 }
 function requirementSummary(group,courseById,groups){
  const members=(group.members||[]).map(id=>courseById.get(id)).filter(Boolean),linked=group.countUnit==='Linked selections';
  const unit=linked?'linked course selection'+(group.minCount===1?'':'s'):'course or credit '+(group.minCount===1?'entry':'entries');
  const minimums=[];
  if(group.minCount!==null&&group.minCount!==undefined)minimums.push('at least '+group.minCount+' '+unit);
  if(group.minCredits!==null&&group.minCredits!==undefined)minimums.push('at least '+group.minCredits+' credits');
  let rule=group.mode==='All listed'?'Complete all '+members.length+' listed '+(members.length===1?'entry':'entries')+(minimums.length?'; meet '+minimums.join(' and '):'')+'.':minimums.length?'Complete '+minimums.join(' and ')+'.':'Set the minimum number of selections or credits for this choice group.';
  if(linked)rule+=' Linked selections count a course bundle as one selection; individual entries are still shown.';
  const exclusions=(group.exclusiveWith||[]).map(id=>groups.find(other=>other.id===id)?.name).filter(Boolean);
  if(exclusions.length)rule+=' Courses counted here cannot also satisfy: '+exclusions.join('; ')+'.';
  return {id:group.id,name:group.name||'Unnamed requirement group',mode:group.mode,rule,memberIds:members.map(course=>course.id),members:members.map(course=>course.code||course.title||'Untitled entry'),notes:group.notes||'',needsReview:!members.length||group.mode==='Minimum selection'&&!minimums.length};
 }
 function sourceProfile(project,options){
  const analysis=options.analysis,evidence=options.evidence;
  const id=project.concentrationId||project.programId;
  if(!id||!analysis||typeof analysis.profile!=='function')return {profile:null,reason:'Catalog role evidence is not linked to this draft.'};
  const expected=evidence?.edition||analysis.method?.edition||'2026–2027';
  if(!project.catalogEdition||edition(project.catalogEdition)!==edition(expected))return {profile:null,reason:'Catalog role evidence is unavailable for this draft’s catalog edition.'};
  if(project.sourceSnapshot?.edition&&edition(project.sourceSnapshot.edition)!==edition(project.catalogEdition))return {profile:null,reason:'The saved source snapshot and selected catalog edition need review.'};
  const basis=project.sourceBasis;
  if(!basis?.records?.length||basis.programId!==project.programId||(basis.concentrationId||'')!==(project.concentrationId||''))return {profile:null,reason:'Start from the published program to link catalog course roles to this draft.'};
  if(basis.edition&&edition(basis.edition)!==edition(project.catalogEdition))return {profile:null,reason:'The source basis and selected catalog edition need review.'};
  if(project.baseline&&project.degree&&['unit','program','edition','route'].some(key=>project.baseline[key]!==project.degree[key]))return {profile:null,reason:'The draft scope has changed from its source; review course roles for the new scope.'};
  const profile=analysis.profile(id,{includeGeneralEducation:true});
  if(!profile||!profile.sourcePresent)return {profile:null,reason:'No captured catalog role evidence is available for this program.'};
  if(project.concentrationId&&profile.parentId!==project.programId)return {profile:null,reason:'The selected concentration and program need review.'};
  return {profile,reason:''};
 }
 function sourceRole(course){
  if(!course)return {key:'unresolved',label:'Course role needs review',detail:'No classified catalog reference is linked to this course.'};
  const conditional=!!course.concentrationDependent;
  const key=course.role==='unresolved'?'unresolved':conditional?'concentration':course.requiredInScope?'required':course.role;
  const label=course.role==='unresolved'?'Catalog role needs review':conditional?'Concentration-specific catalog reference':course.requiredInScope?'Required in catalog':course.role==='choice'?'Specified choice in catalog':course.role==='elective'?'Elective in catalog':'Catalog role needs review';
  let detail='';
  if(conditional)detail=course.role==='required'?'Required within a captured concentration; not established as required of every student in the parent program.':'A captured concentration lists this '+(course.role==='choice'?'choice':'elective')+'; availability depends on the selected concentration.';
  if(course.role==='unresolved')detail='The captured language does not establish whether this course is required or optional.';
  const contexts=unique((course.occurrences||[]).flatMap(occurrence=>(occurrence.contexts||[]).map(context=>[context.field,...(context.path||[])].filter(Boolean).join(' › '))).filter(Boolean));
  return {key,label,detail,contexts,generalEducation:!!course.generalEducation,supporting:!!course.supporting,conditional,occurrences:clone(course.occurrences||[])};
 }
 function issueText(issue){return typeof issue==='string'?issue:issue?.message||issue?.text||issue?.reason||'';}
 function view(project={},options={}){
  const degree=project.degree,template=project.programMap?.template||templateFor(project,options),map=project.programMap?validate(project.programMap):empty(template);
  const courses=Array.isArray(degree?.courses)?degree.courses:[],groups=Array.isArray(degree?.groups)?degree.groups:[],byId=new Map(courses.map(course=>[course.id,course]));
  const rules=groups.map(group=>requirementSummary(group,byId,groups)),source=sourceProfile(project,options),catalogByCode=new Map((source.profile?.courses||[]).map(course=>[normalizedCode(course.code),course]));
  const assignments=new Map(map.assignments.map(assignment=>[assignment.courseKey,assignment.sectionId]));
  const codeCounts=new Map();for(const course of courses)if(course.kind==='Course'&&normalizedCode(course.code))codeCounts.set(normalizedCode(course.code),(codeCounts.get(normalizedCode(course.code))||0)+1);
  const entries=courses.map(course=>{
   const key=courseKey(course),courseRules=rules.filter(rule=>rule.memberIds.includes(course.id));
   const prior=(project.baseline?.courses||[]).find(old=>course.creationId||old.creationId?!!course.creationId&&course.creationId===old.creationId:course.id===old.id);
   const renamed=!!prior&&normalizedCode(prior.code)!==normalizedCode(course.code);
   const catalog=sourceRole(course.kind==='Course'&&!renamed?catalogByCode.get(normalizedCode(course.code)):null);
   if(renamed)catalog.detail='The course code changed from the starting draft. Review its required or optional role.';
   let role={key:catalog.key,label:catalog.label,detail:catalog.detail,basis:'catalog'};
   if(courseRules.some(rule=>rule.mode==='All listed'))role={key:'required',label:'Required in draft',detail:'An “all listed” requirement group includes this entry.',basis:'draft'};
   else if(courseRules.some(rule=>rule.mode==='Minimum selection'))role={key:'choice',label:'Choice in draft',detail:'A minimum-selection requirement group includes this entry.',basis:'draft'};
   else if(course.kind==='Credit block')role={key:'block',label:'Provisional credit block',detail:'This placeholder represents credit to define or verify; it is not a named catalog course.',basis:'draft'};
   else if(renamed||!catalogByCode.has(normalizedCode(course.code)))role.basis='unresolved';
   return {id:course.id,key,kind:course.kind||'Course',code:course.code||'',title:course.title||'',label:course.code||course.title||'Untitled entry',credits:course.credits??null,level:course.level||'Unknown',placement:course.placement||'Unplaced',selected:course.placement!=='Not selected',sectionId:assignments.get(key)||'',role,catalog,ruleIds:courseRules.map(rule=>rule.id),duplicate:(codeCounts.get(normalizedCode(course.code))||0)>1};
  });
  const sections=map.sections.map(section=>{const assigned=entries.filter(entry=>entry.sectionId===section.id);return {...section,entries:assigned,roleCounts:roleCounts(assigned),rules:rules.filter(rule=>rule.memberIds.some(id=>assigned.some(entry=>entry.id===id)))};});
  const unassigned=entries.filter(entry=>!entry.sectionId);
  for(const rule of rules)rule.spansSections=new Set(rule.memberIds.map(id=>entries.find(entry=>entry.id===id)?.sectionId||'')).size>1;
  const catalogIssues=unique([...(project.sourceBasis?.unresolved||[]).map(issueText),...(source.profile?.issues||[]).map(issueText)].filter(Boolean));
  return {hasDegree:!!degree,map,template,templateIsSuggested:!project.programMap,sections,entries,unassigned,rules,catalogIssues,sourceMatched:!!source.profile,sourceReason:source.reason,catalog:source.profile?{id:source.profile.id,name:source.profile.name,url:source.profile.catalog,roleBasis:source.profile.roleBasis,edition:project.catalogEdition}:null,
   summary:{entryCount:entries.length,namedCourseCount:entries.filter(entry=>entry.kind==='Course').length,creditBlockCount:entries.filter(entry=>entry.kind==='Credit block').length,assignedCount:entries.length-unassigned.length,unassignedCount:unassigned.length,selectedCount:entries.filter(entry=>entry.selected).length,unselectedCount:entries.filter(entry=>!entry.selected).length,uniqueNamedCodes:codeCounts.size,degreeMinimum:degree?.totalMin??null,unresolvedRoleCount:entries.filter(entry=>entry.role.key==='unresolved').length,roleCounts:roleCounts(entries)}};
 }
 function toText(project={},options={}){
  const data=view(project,options),lines=['Program map — working draft',project.programName||project.degree?.program||'Program name not entered',''];
  if(!data.hasDegree)return lines.concat('No course inventory has been started.').join('\n');
  lines.push('These sections describe the program’s structure. Required courses and choices follow the draft rules and cited catalog context; pathway selections are separate.');
  if(data.catalog)lines.push('Catalog context: '+data.catalog.edition+' · '+data.catalog.name+'\n'+data.catalog.url);
  if(data.summary.degreeMinimum!==null)lines.push('Entered degree minimum: '+data.summary.degreeMinimum+' credits.');
  lines.push('');
  const appendEntries=entries=>{for(const entry of entries)lines.push('• '+([entry.code,entry.title].filter(Boolean).join(' — ')||entry.label)+(entry.credits!==null?' ('+entry.credits+' credits)':' (credits to verify)')+' · '+entry.role.label+(entry.role.detail?' — '+entry.role.detail:'')+(entry.role.basis==='draft'&&entry.catalog.key!=='unresolved'?' Catalog context: '+entry.catalog.label+'.':''));};
  for(const section of data.sections){lines.push(section.title);if(section.description)lines.push(section.description);if(section.entries.length)appendEntries(section.entries);else lines.push('No entries assigned.');lines.push('');}
  if(data.unassigned.length){lines.push('Courses to place in a program section');appendEntries(data.unassigned);lines.push('');}
  lines.push('Requirement rules');
  if(!data.rules.length)lines.push('No draft requirement rules entered. Review the published requirements before recording required sets, choices and minimum credits.');
  for(const rule of data.rules){lines.push(rule.name+': '+rule.rule,'Entries: '+(rule.members.join('; ')||'No entries assigned.'));if(rule.notes)lines.push('Notes: '+rule.notes);}
  if(data.catalogIssues.length)lines.push('','Source conditions to review',...data.catalogIssues.map(issue=>'• '+issue));
  if(!data.sourceMatched)lines.push('',data.sourceReason);
  return lines.join('\n');
 }
 return {VERSION,MAX_SECTIONS,MAX_ASSIGNMENTS,empty,validate,courseKey,templateFor,assign,renameSection,addSection,removeSection,view,toText,roleCounts,illustration};
});
