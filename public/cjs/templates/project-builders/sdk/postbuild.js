const fs = require('node:fs');
const declarationPath = './public/types/index.d.ts';

const ALIAS = [
  'declare module "qcobjects-sdk" {',
  '    export * from "index";',
  '}',
].join('\n');

let current = '';
try {
  current = fs.readFileSync(declarationPath, 'utf8');
} catch (err) {
  console.error('Failed to read', declarationPath, err);
  process.exit(1);
}

/* Keep the declaration a global script and replace, rather than append, the
package-named alias so repeated builds are byte-identical. */
const withoutModuleMarker = current
  .replace(new RegExp(`\\n*${escapeForRegExp(ALIAS)}\\n*`, 'g'), '\n')
  .replace(/^export \{\};?\s*$/gm, '')
  .replace(/\s+$/, '\n');

try {
  fs.writeFileSync(declarationPath, `${withoutModuleMarker}\n${ALIAS}\n`, 'utf8');
  console.log('postbuild: qcobjects-sdk is now a global script with a qcobjects-sdk alias (idempotent)');
} catch (err) {
  console.error('Failed to write module declaration:', err);
  process.exit(1);
}

function escapeForRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}
