/* Deterministic public-catalog projection. --check never modifies files. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const model = require('../connection-evidence-model.js');
const root = path.resolve(__dirname, '..');
const edition = '2026–2027', snapshot = '2026-12-09', records = {};

for (const prefix of '0123456789abcdef') {
  const structured = JSON.parse(fs.readFileSync(path.join(root, 'workspace/public-requirements', prefix + '.json'), 'utf8'));
  const full = JSON.parse(fs.readFileSync(path.join(root, 'workspace/public-requirements-full', prefix + '.json'), 'utf8'));
  if (structured.schema !== 1 || full.schema !== 2 || structured.edition !== edition || full.edition !== edition || structured.snapshot !== snapshot || full.snapshot !== snapshot) throw Error('Unexpected published source snapshot: ' + prefix + '.');
  const ids = Object.keys(structured.records).sort();
  if (JSON.stringify(ids) !== JSON.stringify(Object.keys(full.records).sort())) throw Error('Published source identities differ: ' + prefix + '.');
  for (const id of ids) records[id] = model.buildRecord({id, structured: structured.records[id], full: full.records[id], fieldNames: full.fieldNames, lines: full.lines});
}
const data = {schema: 1, edition, snapshot, methodVersion: model.METHOD_VERSION, records};
const output = '/* Derived from the dated public catalog. Regenerate with scripts/build-connection-evidence.cjs. */\nwindow.AtlasConnectionEvidence=' + JSON.stringify(data) + ';\n';
const target = path.join(root, 'connection-evidence-data.js');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== output) throw Error('Connection evidence does not match its source and method version.');
  console.log('Connection evidence matches ' + Object.keys(records).length + ' dated public catalog records.');
} else {
  fs.writeFileSync(target, output);
  console.log('Built connection evidence for ' + Object.keys(records).length + ' dated public catalog records.');
}
