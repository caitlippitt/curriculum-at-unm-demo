/* Curriculum Atlas: exact-code evidence lookup. No student data or inference of current approval. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.AtlasImpactModel=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const normalize=code=>String(code??'').trim().toUpperCase().replace(/\s+/g,' ');
  const validCode=code=>/^[A-Z][A-Z0-9]{1,7} \d{3,4}[A-Z]{0,2}$/.test(code);
  const editionLabel=year=>year+'–'+(Number(year)+1);
  const ruleText=r=>r.groups.map(g=>g.length>1?'('+g.join(' OR ')+')':g[0]).join(' AND ')+(r.note?' · '+r.note:'');
  function lookup(requirements,dependencies,query,year){
    const code=normalize(query), edition=Number(year), available=edition===Number(dependencies.ruleYear);
    const programs=requirements.records.filter(r=>Number(r.year)===edition&&Array.isArray(r.required)&&r.required.includes(code));
    const rules=available?dependencies.rules:[];
    const upstream=rules.filter(r=>r.course===code);
    const downstream=rules.filter(r=>r.groups.some(g=>g.includes(code))).map(rule=>{
      // A singleton AND group contains an unconditional named reference in the encoded rule.
      // A multi-option OR group is an alternative, not a mandatory dependency.
      const relation=rule.groups.some(g=>g.length===1&&g[0]===code)?'Required named reference':'Alternative / permission option';
      return {rule,relation};
    });
    const genEd=dependencies.genEd.filter(r=>r.course===code);
    return {code,valid:validCode(code),edition,ruleCoverageAvailable:available,programs,upstream,downstream,genEd};
  }
  return {normalize,validCode,editionLabel,ruleText,lookup};
});
