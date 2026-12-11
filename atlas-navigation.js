/* Stable, shareable Atlas view routes. No filter or note data in URLs. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasNavigation=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const views=['home','explore','plan','collaboration','reviewers','resources','sources','workspace','navigator','examples','calendar','gened','restricted'];
const parents={workspace:'explore',navigator:'reviewers',examples:'reviewers',calendar:'reviewers',gened:'resources',restricted:'resources'};
const labels={home:'Home',explore:'Curricular Landscape',plan:'Curricular Design',collaboration:'Collaboration & Consultation',reviewers:'Curricular Review',resources:'Resources & Evidence',sources:'About & Acknowledgments',workspace:'Academic offering directory',navigator:'Identify the Appropriate Curricular Approval Process',examples:'Develop Effective Curricular Proposals in Kuali',calendar:'Dates & deadlines',gened:'General Education & course numbering',restricted:'Institutional systems'};
const valid=v=>typeof v==='string'&&views.includes(v);
const normalize=v=>valid(v)?v:'home';
function fromHash(hash){if(hash===''||hash==='#')return 'home';const m=/^#view=([a-z]+)$/.exec(String(hash??''));return m&&valid(m[1])?m[1]:null;}
const hash=v=>'#view='+normalize(v);
const parent=v=>parents[normalize(v)]||normalize(v);
const label=v=>labels[normalize(v)];
return {views,valid,normalize,fromHash,hash,parent,label};
});
