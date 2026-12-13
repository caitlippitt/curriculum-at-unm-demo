/* Rebuild the public named-course projection from the checked-in published requirement shards. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),items={};
for(const prefix of '0123456789abcdef'){const j=JSON.parse(fs.readFileSync(path.join(root,'workspace/public-requirements',prefix+'.json'),'utf8'));if(j.schema!==1||j.edition!=='2026–2027')throw Error('Unexpected requirement snapshot');Object.assign(items,j.records);}
const ids=Object.keys(items).sort(),named=id=>items[id].groups.flatMap(g=>g[1].filter(x=>x[1]==='course').map(x=>x[2]));
const codes=[...new Set(ids.flatMap(named))].sort(),index=new Map(codes.map((c,i)=>[c,i]));
const records=ids.map(id=>[id,[...new Set(named(id).map(c=>index.get(c)))].sort((a,b)=>a-b)]);
const output='/* Derived exclusively from published structured named-course references. Regenerate with scripts/build-visual-connections.cjs. */\nwindow.AtlasVisualCourseReferences='+JSON.stringify({edition:'2026–2027',source:'workspace/public-requirements',codes,records})+';\n';
if(process.argv.includes('--check')){if(fs.readFileSync(path.join(root,'atlas-connections-data.js'),'utf8')!==output)throw Error('Published named-course projection is out of date');console.log('Named-course projection matches all '+ids.length+' published requirement records.');}
else fs.writeFileSync(path.join(root,'atlas-connections-data.js'),output);
