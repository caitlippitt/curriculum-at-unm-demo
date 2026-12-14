/* Stable, shareable Atlas view routes. No filter or note data in URLs. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasNavigation=api;})(typeof window==='object'?window:globalThis,function(){
'use strict';
const views=['home','explore','plan','collaboration','reviewers','resources','sources','workspace','examples','calendar','gened','restricted','program','comparison','landscape','profiles','history','mapping','rotation','workbench','evidence','guide'];
const aliases={navigator:'reviewers',workspace:'explore'};
const parents={program:'explore',comparison:'collaboration',landscape:'explore',profiles:'explore',history:'explore',mapping:'plan',rotation:'plan',workbench:'plan',evidence:'reviewers',guide:'resources',workspace:'explore',examples:'reviewers',calendar:'reviewers',gened:'resources',restricted:'resources'};
const labels={program:'Published curriculum',comparison:'Current course references',landscape:'Curricular landscape',profiles:'Academic-unit profiles',history:'Curriculum over time',mapping:'Learning alignment',rotation:'Rotation & resources',workbench:'Redesign decisions',evidence:'Evidence & decisions',guide:'Evidence guide',home:'Home',explore:'Explore',plan:'Design',collaboration:'Collaborate',reviewers:'Review',resources:'Resources',sources:'About',workspace:'Program directory',navigator:'Approval process',examples:'Proposal examples',calendar:'Dates & deadlines',gened:'General Education & course numbering',restricted:'Institutional systems'};
const valid=v=>typeof v==='string'&&(views.includes(v)||Object.hasOwn(aliases,v));
const normalize=v=>valid(v)?aliases[v]||v:'home';
function fromHash(hash){if(hash===''||hash==='#')return 'home';const m=/^#view=([a-z]+)$/.exec(String(hash??''));return m&&valid(m[1])?normalize(m[1]):null;}
const hash=v=>'#view='+normalize(v);
const parent=v=>parents[normalize(v)]||normalize(v);
const label=v=>labels[normalize(v)];
return {views,valid,normalize,fromHash,hash,parent,label};
});
