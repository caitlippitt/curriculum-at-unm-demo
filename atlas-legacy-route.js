/* Previously shared public tool URLs enter the same application and saved project. */
(function(){'use strict';
 const u=new URL(location.href),workspace=/\/workspace\/(?:index\.html)?$/.test(u.pathname);
 // The archive editor is an explicit compatibility choice, never a public entry wrapper.
 if(u.searchParams.has('standalone')){
  if(workspace){
   const template=document.getElementById('atlas-standalone-workspace'),entry=document.getElementById('atlas-workspace-entry');
   if(template&&entry){
    entry.replaceWith(template.content.cloneNode(true));template.remove();
    for(const source of document.querySelectorAll('script[data-atlas-standalone-src]')){
     const script=document.createElement('script');script.src=source.dataset.atlasStandaloneSrc;script.async=false;
     script.onerror=()=>{const status=document.getElementById('status');if(status)status.textContent='The archive workspace could not load. Return to Curriculum Atlas or reload this page.';};
     source.replaceWith(script);
    }
   }
  }
  return;
 }
 const file=u.pathname.split('/').pop(),routes={'degree-design.html':'plan','curriculum-map.html':'mapping','rotation-feasibility.html':'rotation','design-workbench.html':'workbench','evidence-note.html':'evidence','project-review.html':'reviewers','unit-profiles.html':'profiles','landscape.html':'landscape','history.html':'history','requirements.html':'comparison','evidence-guide.html':'guide','start-here.html':'guide'};
 let view=routes[file],program='';
 if(workspace){const m=u.hash.match(/^#program=([0-9a-f]{16})$/);view=m?'program':'explore';program=m?.[1]||'';}
 if(!view)return;const target=new URL(workspace?'../':'./',u);
 if(program)target.searchParams.set('program',program);else if(!workspace&&u.hash&&u.hash!=='#')target.searchParams.set('section',u.hash.slice(1));
 target.hash='view='+view;location.replace(target.href);
})();
