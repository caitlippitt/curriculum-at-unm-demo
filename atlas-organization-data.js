/* Published organization metadata. Course evidence never assigns organizational ownership. */
(function(root,factory){
 'use strict';
 const data=factory();
 if(typeof module==='object'&&module.exports)module.exports=data;
 else root.AtlasOrganizationData=data;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const portfolioSource='unm-as-area-portfolios-2024';
 const portfolioBasis='Listed in the named academic-area column of the college\'s published area associate dean portfolios. The separately marked home-department exceptions are excluded.';
 const roster={
  humanities:[
   ['Africana Studies'],
   ['American Studies'],
   ['Chicano & Chicana Studies'],
   ['English'],
   ['History'],
   ['Languages Cultures & Literatures','Languages, Cultures & Literatures'],
   ['Latin American Studies'],
   ['Native American Studies'],
   ['Philosophy'],
   ['Religious Studies']
  ],
  'social-sciences':[
   ['Communication & Journalism'],
   ['Economics'],
   ['Geography & Environmental Studies'],
   ['International Studies  Institute','International Studies Institute'],
   ['Linguistics'],
   ['Museum Studies'],
   ['Political Science'],
   ['Public Policy','Master of Public Policy'],
   ['Sociology & Criminology','Sociology'],
   ['Women, Gender & Sexuality Studies','Women, Gender, & Sexuality Studies']
  ],
  'natural-sciences':[
   ['Biology'],
   ['Chemistry'],
   ['Mathematics & Statistics'],
   ['Physics & Astronomy'],
   ['Psychology'],
   ['Speech & Hearing Sciences']
  ]
 };
 const assignments=Object.entries(roster).flatMap(([division,entries])=>entries.map(([department,sourceLabel])=>({
  department,division,sourceLabel:sourceLabel||department,
  sourceIds:[portfolioSource],sourceDate:'2024-07-25',basis:portfolioBasis,
  note:'Published college grouping; roster content dated July 2024. Current institutional confirmation remains pending.'
 })));
 const catalogAssignments=[
  ['Interdisciplinary: A&S Humanities','humanities','unm-catalog-as-humanities-2026'],
  ['Interdisciplinary: A&S Social Science','social-sciences','unm-catalog-as-social-science-2026'],
  ['Interdisciplinary: A&S Natural Sciences','natural-sciences','unm-catalog-as-natural-sciences-2026']
 ];
 for(const [department,division,sourceId] of catalogAssignments)assignments.push({
  department,division,sourceLabel:department,
  sourceIds:[sourceId],sourceDate:'2026-12-09',
  basis:'The captured catalog unit label explicitly names the A&S division. This assignment applies only to this catalog unit.',
  note:'Published 2026–2027 catalog unit label, captured December 9, 2026.'
 });
 return {
  version:'20261214-collaborate-divisions-6',
  reviewedOn:'2026-12-14',
  note:'A&S groupings use a published July 2024 roster and explicit catalog unit labels. Units whose division is not confirmed remain visible.',
  sources:[
   {
    id:'unm-as-bylaws-2024',
    title:'College of Arts & Sciences Bylaws',
    url:'https://artsci.unm.edu/assets/docs/as_bylaws_2024-05-07.pdf',
    date:'2024-05-06',
    note:'Names Natural Sciences, Social Sciences, and Humanities as the main divisions. The document is dated May 6, 2024; the college records approval in May 2024.'
   },
   {
    id:portfolioSource,
    title:'College of Arts & Sciences Area Associate Dean Portfolios',
    url:'https://asinternal.unm.edu/assets/docs/area-associate-dean-portfolios.pdf',
    date:'2024-07-25',
    linkedFrom:'https://asinternal.unm.edu/faculty/promotion-tenure.html',
    note:'PDF creation/modification metadata dates the content to July 25, 2024. Still linked by the college\'s public RPT guidance when checked December 14, 2026. A later web-server timestamp is not a mapping update. Home-department oversight exceptions are not used as division assignments.'
   },
   {
    id:'unm-as-deans',
    title:'College of Arts & Sciences: Our Deans',
    url:'https://artsci.unm.edu/college/index.html',
    date:null,
    note:'Published dean titles checked December 14, 2026 corroborate the short division labels. Dean appointments alone do not establish a department\'s division.'
   },
   {
    id:'unm-catalog-as-humanities-2026',
    title:'2026–2027 catalog: English-Philosophy B.A. unit identity',
    url:'https://catalog.unm.edu/#/programs/rJloXemcjq',
    date:'2026-12-09',edition:'2026–2027',snapshot:'2026-12-09',
    note:'Representative source record for the captured unit label Interdisciplinary: A&S Humanities. The catalog label classifies this unit only.'
   },
   {
    id:'unm-catalog-as-social-science-2026',
    title:'2026–2027 catalog: Sustainability Studies minor unit identity',
    url:'https://catalog.unm.edu/#/programs/BkWDXx75o5',
    date:'2026-12-09',edition:'2026–2027',snapshot:'2026-12-09',
    note:'Representative source record for the captured unit label Interdisciplinary: A&S Social Science. The catalog label classifies this unit only.'
   },
   {
    id:'unm-catalog-as-natural-sciences-2026',
    title:'2026–2027 catalog: Biochemistry B.A. unit identity',
    url:'https://catalog.unm.edu/#/programs/ry2QgQ9o9',
    date:'2026-12-09',edition:'2026–2027',snapshot:'2026-12-09',
    note:'Representative source record for the captured unit label Interdisciplinary: A&S Natural Sciences. The catalog label classifies this unit only.'
   }
  ],
  colleges:[{
   campus:'Main + North Campus',college:'College of Arts & Sciences',
   sourceIds:['unm-as-bylaws-2024',portfolioSource,'unm-as-deans'],
   note:'Published divisions; department groupings use the July 2024 roster where supported. Unconfirmed and combined affiliations stay visible separately.',
   divisions:[
    {id:'humanities',label:'Humanities',sourceIds:['unm-as-bylaws-2024','unm-as-deans']},
    {id:'social-sciences',label:'Social Sciences',sourceIds:['unm-as-bylaws-2024','unm-as-deans']},
    {id:'natural-sciences',label:'Natural Sciences',sourceIds:['unm-as-bylaws-2024','unm-as-deans']}
   ],
   assignments,
   unresolved:[
    {
     department:'Anthropology',sourceIds:[portfolioSource],sourceDate:'2024-07-25',
     note:'The roster lists Anthropology in its explicitly marked dean home-department exception row. An oversight assignment does not establish its academic division.'
    },
    {
     department:'Earth & Planetary Sciences',sourceIds:[portfolioSource],sourceDate:'2024-07-25',
     note:'The roster lists Earth & Planetary Sciences in its explicitly marked dean home-department exception row. An oversight assignment does not establish its academic division.'
    },
    {
     department:'Spanish & Portuguese',sourceIds:[portfolioSource],sourceDate:'2024-07-25',
     note:'The roster lists Spanish & Portuguese in its explicitly marked dean home-department exception row. An oversight assignment does not establish its academic division.'
    },
    {
     department:'Public Administration; Economics; Public Administration',
     note:'The catalog records a combined affiliation. It remains together until an explicit organizational mapping confirms its placement.'
    },
    {
     department:'Public Administration; Sociology & Criminology; Public Administration',
     note:'The catalog records a combined affiliation. It remains together until an explicit organizational mapping confirms its placement.'
    }
   ]
  }]
 };
});
