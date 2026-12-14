/* Native project wording and optional worksheet files; legacy documents stay unchanged. */
(function(global){'use strict';
 const supported=new Set(['plan','mapping','rotation','workbench','evidence','profiles']);
 const normalized=node=>node.textContent.replace(/\s+/g,' ').trim();
 function apply(view,root){
  if(document.documentElement.dataset.atlasHub!=='true'||!root||!supported.has(view)||root.dataset.atlasNativeCopy===view)return;
  root.dataset.atlasNativeCopy=view;
  const doc=root.ownerDocument||document,$=id=>root.querySelector('[id="'+id+'"]'),make=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const replace=(prefix,text)=>{for(const p of root.querySelectorAll('p'))if(normalized(p).startsWith(prefix))p.textContent=text;};
  function replacePart(before,after){for(const p of root.querySelectorAll('p')){const walker=doc.createTreeWalker(p,NodeFilter.SHOW_TEXT);let text;while((text=walker.nextNode()))if(text.nodeValue.includes(before))text.nodeValue=text.nodeValue.replace(before,after);}}
  const projectNote='This work stays with your active project. Check the project save status at the bottom of Design or Review; use Download project to keep a complete copy or continue on another device.';
  const optionalNote='Download project saves all parts of this curriculum together. The worksheet files below are optional copies for a specific task or earlier Atlas worksheets.';
  function details(parent){const d=make('details');d.dataset.atlasWorksheetFiles='true';d.append(make('summary','Optional worksheet files and print'),make('p',optionalNote));parent.append(d);return d;}
  function collapseSection(saveId,statusId,title){
   const section=$(saveId)?.closest('section');if(!section||section.querySelector('[data-atlas-worksheet-files]'))return;
   const heading=section.querySelector('h2'),status=$(statusId);if(heading)heading.textContent=title;
   const nodes=[...section.children].filter(n=>n!==heading&&n!==status),d=details(section);for(const n of nodes)d.append(n);if(status)section.append(status);
  }
  function move(d,node){if(node&&node!==d&&!d.contains(node))d.append(node);}
  function collapseWorkingFiles(prefix,saveId){
   const save=$(saveId),section=save?.closest('section');if(!section||section.querySelector('[data-atlas-worksheet-files]'))return;
   const d=details(section);
   move(d,$(prefix==='design'?'design-download':'evidence-download')?.closest('.design-actions'));
   move(d,save.closest('.design-actions'));
   move(d,$(prefix+'-record-restore')?.closest('details'));
   move(d,$(prefix+'-record-message'));
   if(prefix==='design'){move(d,$('session-download')?.closest('.design-actions'));move(d,$('session-message'));}
   else {move(d,root.querySelector('label[for="evidence-output"]'));move(d,$('evidence-output'));}
  }
  if(view==='plan'){
   for(const note of root.querySelectorAll('.degree-save-note, #degree-save-note'))note.textContent='Drafts save automatically in this browser. Download project at the bottom of Design or Review keeps the full project; the worksheet below contains only the degree draft.';
   if($('degree-save'))$('degree-save').textContent='Download degree worksheet (.json)';
  }
  if(view==='mapping'){
   replace('Save an editable JSON working copy before leaving',projectNote);
   replace('Local working document.','All named curriculum courses, including unselected electives, connect to the active Design draft. Faculty supply and review learning outcomes, course roles and assessment evidence. The map supports curricular discussion; it does not establish official requirements.');
   replace('Save an editable JSON working copy for future sessions','The full project retains this learning map. Export the matrix as a CSV when you want spreadsheet review; each course–outcome pair, including unmapped pairs, retains its context.');
   replace('The JSON is the complete editable record','The optional worksheet JSON contains this map and its attached degree context. The CSV covers named-course mappings and does not represent unresolved requirement categories. Printed views may truncate long entry fields.');
   replace('Open a saved Atlas JSON map in a text editor','To reuse an earlier map, paste its worksheet JSON below. A valid restore replaces only this project’s learning map after confirmation; other project records remain. Open a complete project from the bottom of Design or Review.');
   replacePart('Use a separate map when pathways have different requirements.','Use a separate project when pathways have different requirements.');
   for(const p of root.querySelectorAll('p'))if(/^Up to \d+ courses\b/.test(normalized(p)))p.textContent=p.textContent.replace(/Up to \d+ courses/,'Up to '+(global.AtlasCurriculumMap?.MAX_COURSES||200)+' courses');
   if($('map-save'))$('map-save').textContent='Download map worksheet (.json)';
   collapseSection('map-save','map-status','6. Optional worksheet files');
  }
  if(view==='rotation'){
   replace('Save an editable JSON working copy before leaving',projectNote);
   replace('Local working scenario.','Rotation and resource assumptions are saved with this project. Use generic instructional resource pools. A blank number means unknown; enter zero only when you explicitly intend zero. This scenario supports planning and does not submit or approve a proposal.');
   replace('Save the complete editable JSON and export','Use Download project before exploring an alternative schedule. Reopen that saved project to return to its assumptions. Rotation and findings CSVs are optional spreadsheet exports; this view does not calculate a side-by-side scenario comparison.');
   replace('Open a saved JSON file in a text editor','To reuse an earlier rotation scenario, paste its worksheet JSON below. A valid restore replaces only this project’s rotation assumptions after confirmation; other project records remain. Open a complete project from the bottom of Design or Review.');
   replace('The JSON contains all entered assumptions','The optional worksheet JSON contains the rotation assumptions and resource budgets. Download project includes the degree draft, learning map and notes as well. Printed views may truncate wide tables or long fields.');
   for(const p of root.querySelectorAll('p'))if(/^Up to \d+ courses\b/.test(normalized(p)))p.textContent=p.textContent.replace(/Up to \d+ courses/,'Up to '+(global.AtlasRotation?.MAX_COURSES||200)+' courses');
   if($('rot-save'))$('rot-save').textContent='Download rotation worksheet (.json)';
   collapseSection('rot-save','rot-status','6. Optional worksheet files');
  }
  if(view==='workbench'){
   replace('Use locally.','Your workbench notes and session record are part of this project. They save automatically in this browser; check the project save status at the bottom of Design or Review. Use Download project for a complete copy you can reopen or move to another device.');
   replace('Record only information appropriate for local working files.','Move between Atlas views to consult courses, pathways or evidence; your session notes stay in this project.');
   replacePart('save your editable working copy before leaving.','download the full project when you need a portable copy.');
   replacePart('Save the editable map and spreadsheet export alongside your working brief.','Your learning map and workbench notes stay in the same project; spreadsheet exports are optional.');
   replace('Choose a saved JSON working copy or paste its contents.','To reuse an earlier workbench, choose its worksheet JSON or paste its contents. Restoration replaces only this project’s workbench notes after confirmation. Open a complete project from the bottom of Design or Review.');
   if($('design-record-save'))$('design-record-save').textContent='Download workbench worksheet (.json)';
   collapseWorkingFiles('design','design-record-save');
  }
  if(view==='evidence'){
   replace('Choose a saved JSON working copy or paste its contents.','To reuse an earlier evidence note, choose its worksheet JSON or paste its contents. Restoration replaces only this project’s evidence note after confirmation. Open a complete project from the bottom of Design or Review.');
   replace('Saved JSON working copies remain editable here.','Your evidence note stays with the project. Earlier worksheet files remain editable here, and text exports are optional readable copies.');
   if($('evidence-fields')){const p=make('p','Evidence and rationale are saved with this project. Check the project save status at the bottom of Design or Review; Download project retains the complete working record.');p.className='design-note';$('evidence-fields').before(p);}
   if($('evidence-record-save'))$('evidence-record-save').textContent='Download evidence worksheet (.json)';
   collapseWorkingFiles('evidence','evidence-record-save');
  }
  if(view==='profiles')replace('Illustrative planning aid. Checkboxes are not saved or submitted;','These checkboxes are temporary discussion prompts. Record consultation, decisions and next steps in Review to keep them with the project. Formal approval follows the applicable institutional process.');
 }
 global.AtlasNativeCopy=Object.freeze({apply});
})(window);
