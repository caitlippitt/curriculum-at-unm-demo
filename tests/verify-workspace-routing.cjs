const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const html=fs.readFileSync('workspace/index.html','utf8'),js=fs.readFileSync('workspace/workspace.js','utf8');
for(const name of ['visual-model.js','visual-guidance.js','visual-app.js','bridge.js']){
 const hash='sha256-'+crypto.createHash('sha256').update(fs.readFileSync('workspace/'+name,'utf8').replace(/\r\n?/g,'\n')).digest('base64');assert(html.includes(hash),'Parent CSP lacks the current child script hash: '+name);
}
assert(html.includes('id="selected-program"')&&html.includes('id="selected-catalog"'));
assert(js.includes("window.addEventListener('hashchange',routeProgram)")&&js.includes('selectionPanel()'));
assert(js.includes("a91e99e446768e4276e4fd9d5021bd21563c42408ce66f9267fd6a89131e3a09"));
assert(!html.match(/script-src[^;]*unsafe-inline/));
console.log('Workspace route controls, exact child script authorization and pinned archive checks passed.');
