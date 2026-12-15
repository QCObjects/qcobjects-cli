/*
Computes the public type surface for the bundled declaration file.

public/types/index.d.ts is emitted by tsc as a single file containing one
`declare module "<source>"` block per source module. Those blocks import the
governing types by the bare specifier "types", which resolves only through the
repo-internal `paths` mapping in tsconfig.d.json and is never published. A
consumer resolving the bundle therefore reports TS2307 once per import site.

Rather than rewrite import sites, this emits the declarations the bundle
actually needs as one ambient `declare module "types"` block. Because postbuild
restores the bundle to a global script, that block is visible to every other
module block in the file, so all existing imports resolve unchanged.

"Public" is defined structurally, not by hand: a type is public if it is
reachable from a declaration the bundle exports. That is the transitive closure
of the imported names over src/types/global/index.d.ts. Types unreachable from
the public surface stay internal and are never emitted.
*/

const fs = require('node:fs');
const ts = require('typescript');

const INTERNAL_TYPES = 'src/types/global/index.d.ts';
const BUNDLE = './public/types/index.d.ts';

const NODE_BUILTIN_SOURCES = {
  ClientRequest: 'http',
  Http2SecureServer: 'http2',
  Http2Server: 'http2',
  Http2ServerRequest: 'http2',
  Http2Stream: 'http2',
  Stream: 'stream',
};

const IMPORT_RE = /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']types["']/g;

function collectSeedNames(bundleText) {
  const seed = new Set();
  let match;
  IMPORT_RE.lastIndex = 0;
  while ((match = IMPORT_RE.exec(bundleText)) !== null) {
    for (const part of match[1].split(',')) {
      const name = part.trim().replace(/^type\s+/, '');
      if (name) seed.add(name);
    }
  }
  return seed;
}

function indexDeclarations(sourceText) {
  const sourceFile = ts.createSourceFile(
    INTERNAL_TYPES,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
  );
  const declarations = new Map();
  for (const statement of sourceFile.statements) {
    const isInterface = ts.isInterfaceDeclaration(statement);
    const isTypeAlias = ts.isTypeAliasDeclaration(statement);
    if (!isInterface && !isTypeAlias) continue;
    const modifiers = ts.canHaveModifiers(statement)
      ? ts.getModifiers(statement) || []
      : [];
    const isExported = modifiers.some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    );
    if (!isExported) continue;
    declarations.set(statement.name.text, { node: statement, sourceFile });
  }
  return { sourceFile, declarations };
}

function computeClosure(declarations, seed) {
  const closure = new Set();
  const queue = [...seed];
  const unresolved = [];

  while (queue.length > 0) {
    const name = queue.shift();
    if (closure.has(name)) continue;
    const entry = declarations.get(name);
    if (!entry) {
      unresolved.push(name);
      continue;
    }
    closure.add(name);
    const visit = (node) => {
      if (
        ts.isIdentifier(node) &&
        declarations.has(node.text) &&
        !closure.has(node.text)
      ) {
        queue.push(node.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(entry.node);
  }

  if (unresolved.length > 0) {
    throw new Error(
      `Bundle references type(s) not declared in ${INTERNAL_TYPES}: ` +
        `${unresolved.join(', ')}. Refusing to emit an incomplete bundle.`,
    );
  }

  return closure;
}

function printModule(closure, declarations, sourceFile) {
  const printer = ts.createPrinter({
    newLine: ts.NewLineKind.LineFeed,
    removeComments: false,
  });

  const dropRedundantDeclare = (text) =>
    text.replace(/^export declare /, 'export ');

  const positions = [];
  let code = '';

  for (const name of [...closure].sort()) {
    const { node } = declarations.get(name);
    const text = dropRedundantDeclare(
      printer.printNode(ts.EmitHint.Unspecified, node, sourceFile),
    );

    const genLine = code === '' ? 0 : code.split('\n').length - 1;
    const genCol =
      code === '' ? 0 : code.length - code.lastIndexOf('\n') - 1;
    const { line, character } = sourceFile.getLineAndCharacterOfPosition(
      node.getStart(sourceFile),
    );
    positions.push({ name, srcLine: line, srcCol: character, genLine, genCol });

    code = code === '' ? text : `${code}\n\n${text}`;
  }

  const byModule = new Map();
  for (const [name, moduleName] of Object.entries(NODE_BUILTIN_SOURCES)) {
    if (!new RegExp(`\\b${name}\\b`).test(code)) continue;
    if (!byModule.has(moduleName)) byModule.set(moduleName, []);
    byModule.get(moduleName).push(name);
  }

  const imports = [...byModule.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([moduleName, names]) =>
        `import type { ${names.sort().join(', ')} } from "${moduleName}";`,
    );

  if (imports.length === 0) return { code, positions };

  const shift = imports.join('\n\n').split('\n').length + 1;
  for (const entry of positions) entry.genLine += shift;

  return { code: [...imports, code].join('\n\n'), positions };
}

function buildTypesModule() {
  const bundleText = fs.readFileSync(BUNDLE, 'utf8');
  const seed = collectSeedNames(bundleText);

  if (seed.size === 0) {
    return { code: '', positions: [], names: [], internalOnly: [], declared: 0 };
  }

  const sourceText = fs.readFileSync(INTERNAL_TYPES, 'utf8');
  const { sourceFile, declarations } = indexDeclarations(sourceText);
  const closure = computeClosure(declarations, seed);

  const { code, positions } = printModule(closure, declarations, sourceFile);

  return {
    code,
    positions,
    names: [...closure].sort(),
    internalOnly: [...declarations.keys()]
      .filter((name) => !closure.has(name))
      .sort(),
    declared: declarations.size,
  };
}

module.exports = { buildTypesModule, INTERNAL_TYPES, BUNDLE };

if (require.main === module) {
  const result = buildTypesModule();
  console.log(`declared in ${INTERNAL_TYPES}: ${result.declared}`);
  console.log(`public closure:               ${result.names.length}`);
  console.log(`internal only:                ${result.internalOnly.length}`);
}
