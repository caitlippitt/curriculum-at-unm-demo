/* Previously shared public tool URLs enter the same application and saved project. */
(function(){'use strict';
 const u=new URL(location.href);if(u.searchParams.has('standalone'))return;
 const file=u.pathname.split('/').pop(),routes={'degree-design.html':'plan','curriculum-map.html':'mapping','rotation-feasibility.html':'rotation','design-workbench.html':'workbench','evidence-note.html':'evidence','project-review.html':'reviewers','unit-profiles.html':'profiles','landscape.html':'landscape','history.html':'history','requirements.html':'comparison','evidence-guide.html':'guide','start-here.html':'guide'};
 let view=routes[file],program='';
 if(/\/workspace\/(?:index.html)?$/.test(u.pathname)){const m=u.hash.match(/^#program=([0-9a-f]{16})$/);if(!m)return;view='program';program=m[1];}
 if(!view)return;const target=new URL(view==='program'?'../index.html':'index.html',u);
 if(program)target.searchParams.set('program',program);else if(u.hash&&u.hash!=='#')target.searchParams.set('section',u.hash.slice(1));
 target.hash='view='+view;location.replace(target.href);
})();
