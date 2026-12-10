(function(root){'use strict';
function compare(a,b){const A=new Set(a.required),B=new Set(b.required),shared=[...A].filter(x=>B.has(x)).sort(),onlyA=[...A].filter(x=>!B.has(x)).sort(),onlyB=[...B].filter(x=>!A.has(x)).sort(),union=new Set([...A,...B]).size;return {shared,onlyA,onlyB,a:A.size,b:B.size,aShare:A.size?shared.length/A.size:null,bShare:B.size?shared.length/B.size:null,jaccard:union?shared.length/union:null};}
function byYear(records,y){return records.filter(r=>r.year===Number(y));}
function crossDepartment(records){const result=[];for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++)if(records[i].department!==records[j].department){const c=compare(records[i],records[j]);result.push({a:records[i].id,b:records[j].id,shared:c.shared.length});}return result;}
const api={compare,byYear,crossDepartment};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RequirementsModel=api;
})(typeof window==='undefined'?globalThis:window);
