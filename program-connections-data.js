/* Curated disciplinary connections, grounded in the linked public UNM descriptions.
 * These are relationships to explore, not course equivalencies or transfer agreements.
 */
(function(root,factory){
 'use strict';
 const data=factory();
 if(typeof module==='object'&&module.exports)module.exports=data;
 else root.AtlasDisciplinaryConnections=data;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const geographyBS='868266ab8d980aa6',geographyBA='0b8a8b54b09b795d';
 const geographySource={title:'UNM Geography & Environmental Studies',url:'https://ascas.unm.edu/about-us/academics/department/geography-environmental-studies.html'};
 const disciplines=[
  {
   b:'c4fa4dc688314cb7',discipline:'Environmental Science',label:'Environmental systems',
   reason:'Both fields investigate environmental systems and change. Geography adds spatial and human–environment perspectives to questions about the natural environment.',
   compare:'Compare supporting science and mathematics sequences, laboratory requirements, and the role of geography and environmental science electives in each degree.',
   sources:[geographySource,{title:'UNM B.S. in Environmental Science',url:'https://eps.unm.edu/undergraduate/degrees/bs-in-env-sc.html'}]
  },
  {
   b:'adf51193a815d83f',discipline:'Environmental Planning and Design',label:'People, place & environment',
   reason:'Both fields connect people, places and environments. Spatial research and GIS can inform questions about communities and the ways places change.',
   compare:'Compare planning and community-based project work with geography methods and electives. Review how completed coursework fits the requirements of each degree.',
   sources:[geographySource,{title:'UNM Community & Regional Planning degree programs',url:'https://crp.unm.edu/degree-programs/index.html'}]
  },
  {
   b:'439abc024ac7e88e',discipline:'Statistics',label:'Data & analysis',
   reason:'Geography and statistics use data to investigate questions and explain patterns. Spatial analysis provides a setting in which statistical methods can be applied.',
   compare:'Compare calculus preparation, the statistics core, and spatial-analysis coursework. Check the prerequisites and elective expectations of each degree.',
   sources:[geographySource,{title:'UNM undergraduate Statistics program',url:'https://math.unm.edu/undergraduate/statistics-program'}]
  },
  {
   b:'1ca5f04aa9370308',discipline:'Anthropology',label:'People, landscapes & field research',
   reason:'Geography and anthropology connect spatial thinking with the study of human communities and material evidence. UNM’s archaeology option includes spatial analysis and geoarchaeology.',
   compare:'Compare the chosen anthropology concentration and its breadth across subfields with the geography emphasis. Review research methods and laboratory or field coursework.',
   sources:[geographySource,{title:'UNM Anthropology at UNM',url:'https://anthropology.unm.edu/undergraduate/anthropology-at-unm.html'},{title:'UNM Archaeology concentration',url:'https://anthropology.unm.edu/undergraduate/concentrations1/index.html'}]
  },
  {
   b:'264c85d84fe72f4a',discipline:'Computer Science',label:'Computing & spatial data',
   reason:'Geography’s GIScience work and computer science connect through computing and data analysis. Together, these approaches link spatial applications with programming and computational problem-solving.',
   compare:'Compare programming and mathematics sequences, prerequisites, and degree requirements. A move into Computer Science also requires checking School of Engineering admission steps.',
   sources:[geographySource,{title:'UNM Computer Science bachelor’s degree',url:'https://cs.unm.edu/programs-and-degrees/bachelors/index.html'},{title:'UNM Computer Science undergraduate admissions',url:'https://www.cs.unm.edu/admissions/undergraduate-admissions.html'}]
  }
 ];
 const links=[{
  a:geographyBS,b:geographyBA,kind:'same-field',discipline:'Geography',label:'Geography degree options',
  reason:'Ten course codes appear in both captured 2026–27 degree records. The B.A. emphasizes breadth across geography, while the B.S. offers a more focused field of study.',
  compare:'Compare the required and elective coursework, intended emphasis, and how completed courses apply to each degree. Common named references can include requirements and options.',
  sources:[geographySource,{title:'2026–27 UNM Geography B.S. catalog record',url:'https://catalog.unm.edu/#/programs/rJxaQlQci5'},{title:'2026–27 UNM Geography B.A. catalog record',url:'https://catalog.unm.edu/#/programs/BJboQxQcsq'}]
 }];
 for(const a of [geographyBS,geographyBA])for(const d of disciplines)links.push({a,b:d.b,kind:'discipline',discipline:d.discipline,label:d.label,reason:d.reason,compare:d.compare,sources:d.sources.map(s=>({...s}))});
 return {edition:'2026–2027',asOf:'2026-12-13',links};
});
