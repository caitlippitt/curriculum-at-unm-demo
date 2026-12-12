/* Transparent exact-code connections. Never mix years or evidence definitions. */
(function(root){'use strict';
const unique=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y));
const yearLabel=y=>y+'–'+(Number(y)+1);
const editions=[2026,2025,2024,2023,2022,2021];
const sources={2026:'https://catalog.unm.edu/',2025:'https://catalog.unm.edu/25-26/',2024:'https://catalog.unm.edu/24-25/',2023:'https://catalog.unm.edu/23-24/',2022:'https://catalog.unm.edu/catalogs/2022-2023/',2021:'https://catalog.unm.edu/catalogs/2021-2022/'};
function current(excerpts,drafts){const latest=new Map();for(const p of excerpts?.programs||[])latest.set(p.id,p);for(const p of drafts?.programs||[])latest.set(p.id,p);return [...latest.values()].map(p=>({...p,codes:unique(p.refs.map(r=>r.code)),kind:p.coverage}));}
function records(year,history,excerpts,drafts){year=Number(year);return year===2026?current(excerpts,drafts).filter(p=>Number(p.year)===year):(history?.records||[]).filter(p=>Number(p.year)===year).map(p=>({...p,label:p.title+' · '+p.award,codes:unique(p.required||[]),kind:'historical compulsory codes'}));}
function connections(rows,unit){const own=rows.filter(p=>p.department===unit), ownCodes=new Set(own.flatMap(p=>p.codes));const peers=new Map();for(const p of rows){if(!p.department||p.department===unit)continue;if(!peers.has(p.department))peers.set(p.department,[]);peers.get(p.department).push(p);}
const links=[];for(const [department,programs] of peers){const shared=unique(programs.flatMap(p=>p.codes).filter(c=>ownCodes.has(c)));if(shared.length)links.push({department,shared,programs:programs.filter(p=>p.codes.some(c=>shared.includes(c))),own:own.filter(p=>p.codes.some(c=>shared.includes(c)))});}
return {own,ownCodes:[...ownCodes].sort(),links:links.sort((a,b)=>b.shared.length-a.shared.length||a.department.localeCompare(b.department)),mappedUnits:peers.size+(own.length?1:0),programs:new Set(rows.map(p=>p.id)).size,unmapped:new Set(rows.filter(p=>!p.department).map(p=>p.id)).size};}
function coverage(year,rows){return !rows.length?'not captured':Number(year)===2026?'partial · examples and unreviewed readings':'partial · historical compulsory requirements';}
const api={editions,sources,yearLabel,current,records,connections,coverage};if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasConnections=api;
})(typeof window==='object'?window:globalThis);
