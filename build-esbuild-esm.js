const esbuild = require("esbuild");
const alias = require("esbuild-plugin-alias");
const path = require("node:path");
const { readFileSync, writeFileSync, existsSync, statSync } = require("node:fs");
const fs = require("node:fs/promises");
const glob = require("glob");

// Organized external packages into categories
const externalPackages = {
  node: [
    "fs", "path", "os", "util", "events", "stream", "http", "https",
    "crypto", "zlib", "buffer", "url", "querystring", "child_process",
    "cluster", "dgram", "dns", "net", "readline", "repl", "tls", "tty",
    "vm", "worker_threads"
  ],
  qcobjects: ["qcobjects", "qcobjects-sdk"]
};

// Flatten external packages for quick lookup
const allExternalPackages = [
  ...externalPackages.node.map(pkg => `node:${pkg}`),
  ...externalPackages.qcobjects
];

// Function to detect and add the extension
const nameToExtension = (name, ext, settings) => {
  const isPackage = name => !name.startsWith(".") && !name.startsWith("/") && !name.includes("/");
  const hasExtension = /\.[^/\\]+$/.test(name);
  const isExternalPackage = allExternalPackages.includes(name);

  if (!hasExtension && !isPackage(name) && !isExternalPackage) {
    name += ext;
  }

  return name;
};

// Function to add extensions to import/export/require statements
const addExtensions = (filePath, toExt, settings) => {
  const content = readFileSync(filePath, 'utf8');
  const patterns = [
    [/(from\s+['"])(.*?)(['"])/g, '$1$2$3'],
    [/(import\s+['"])(.*?)(['"])/g, '$1$2$3'],
    [/(export\s+['"])(.*?)(['"])/g, '$1$2$3'],
    [/(require\s*\(\s*['"])(.*?)(['"]\s*\))/g, '$1$2$3']
  ];

  const updatedContent = patterns.reduce((content, [pattern, replacement]) => {
    return content.replace(pattern, (match, p1, p2, p3) => {
      return `${p1}${nameToExtension(p2, toExt, settings)}${p3}`;
    });
  }, content);

  writeFileSync(filePath, updatedContent, 'utf8');
};

// Node ESM has no CommonJS globals. The TypeScript sources are written against
// the CommonJS runtime, so the emitted ESM needs a small compatibility layer:
//   - `__dirname` / `__filename` are derived from import.meta.url,
//   - `require` is backed by createRequire,
//   - `module` is a minimal { exports } stub for the sandboxed shell.
// A global is only shimmed when it is referenced as a free identifier. Object
// literal keys (`__dirname: "./"`), property accesses (`sandbox.__filename`)
// and member assignments (`global.module = ...`) are left alone.
const ESM_CJS_GLOBALS = ["__dirname", "__filename", "require", "module", "exports"];

const ESM_CJS_MARKER = "// qcobjects: esm cjs compatibility";

const usesCjsGlobal = (content, name) =>
  new RegExp(`(?<![.\\w$])${name}\\b(?!\\s*:)`).test(content);

const addEsmCjsCompatibility = (content) => {
  if (content.includes(ESM_CJS_MARKER)) return content;

  const needed = ESM_CJS_GLOBALS.filter(name => usesCjsGlobal(content, name));
  if (needed.length === 0) return content;

  const needsPaths = needed.includes("__dirname") || needed.includes("__filename");
  const preamble = [ESM_CJS_MARKER];

  if (needsPaths) {
    preamble.push('import { fileURLToPath as __fileURLToPath } from "node:url";');
    preamble.push('import { dirname as __pathDirname } from "node:path";');
  }
  if (needed.includes("require")) {
    preamble.push('import { createRequire as __createRequire } from "node:module";');
  }
  preamble.push("");
  if (needsPaths) {
    preamble.push("const __filename = __fileURLToPath(import.meta.url);");
    preamble.push("const __dirname = __pathDirname(__filename);");
  }
  if (needed.includes("require")) {
    preamble.push("const require = __createRequire(import.meta.url);");
  }
  if (needed.includes("module")) {
    preamble.push("const module = { exports: {} };");
  }
  if (needed.includes("exports")) {
    // The sources assign to `exports` (the CommonJS export object). In ESM the
    // named exports are emitted separately, so a local binding is enough.
    preamble.push("let exports = {};");
  }
  preamble.push("");

  const preambleBlock = preamble.join("\n");
  // A shebang is only valid on the very first line, keep it there.
  const shebang = content.match(/^#![^\n]*\n/);
  if (shebang) {
    return shebang[0] + preambleBlock + content.slice(shebang[0].length);
  }
  return preambleBlock + content;
};

// Native Node ESM requires an explicit file extension on relative imports.
// esbuild renames every emitted chunk to .mjs but leaves the import specifiers
// untouched, so "./foo" would dangle at runtime. Rewrite relative specifiers to
// the emitted ".mjs" file, resolving directory imports to their index.
// Bare specifiers are left untouched: they are resolved by the package
// resolver, and scoped packages such as "@scope/name" must not be rewritten.
const addEsmRelativeExtensions = (filePath, content) => {
  return content.replace(
    /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.\.?\/[^'"]*)\2/g,
    (match, prefix, quote, specifier) => {
      if (/\.[a-zA-Z0-9]+$/.test(specifier)) return match;

      const target = path.resolve(path.dirname(filePath), specifier);
      if (existsSync(target) && statSync(target).isDirectory()) {
        return `${prefix}${quote}${specifier.replace(/\/$/, '')}/index.mjs${quote}`;
      }
      if (existsSync(`${target}.mjs`)) {
        return `${prefix}${quote}${specifier}.mjs${quote}`;
      }
      return match;
    }
  );
};

// Common build settings
const baseSettings = {
  entryPoints: glob.sync('src/**/*.ts').map(file => path.resolve(file)),
  bundle: false,
  target: ["node22"],
  tsconfig: "tsconfig.json",
  globalName: "global",
  minify: false,
  keepNames: true,
  sourcemap: true,
  splitting: false,
  chunkNames: "chunks/[name]-[hash]",
  plugins: [
    {
      name: 'transform-qcobjects-imports',
      setup(build) {
        build.onResolve({ filter: /^(qcobjects|qcobjects-sdk)$/ }, args => ({
          path: path.resolve(args.path),
          namespace: args.kind === 'dynamic-import' ? 'qcobjects-transform' : undefined,
          external: args.kind !== 'dynamic-import'
        }));

        build.onResolve({ filter: /.*/, namespace: 'file' }, args => ({
          external: args.kind === 'dynamic-import',
          path: path.resolve(args.path)
        }));

        build.onLoad({ filter: /.*/, namespace: 'qcobjects-transform' }, args => ({
          contents: `module.exports = __toESM(require("${path.resolve(args.path)}"), true);`,
          loader: 'js'
        }));
      }
    },
    alias({
      "types": path.resolve(__dirname, "src/types/global/index.d.ts")
    })
  ]
};

// Build settings for different formats
const buildConfigs = {
  esm: {
    ...baseSettings,
    outdir: "public/esm",
    format: "esm",
    platform: "browser",
    outExtension: { ".js": ".mjs" },
    plugins: [
      ...baseSettings.plugins,
      {
        name: 'transform-requires',
        setup(build) {
          build.onEnd(() => {
            glob.sync('public/esm/**/*.mjs').forEach(file => {
              let content = readFileSync(file, 'utf8');

              // Convert await import(var) → JSON.parse(fs.readFileSync(var, "utf8"))
              // for variables referencing paths ending in .json/.jsonp/.md/.mdc/.text/.txt
              const extensionsToConvert = ['json', 'jsonp', 'md', 'mdc', 'text', 'txt'];
              const extPattern = extensionsToConvert.join('|');
              const varDeclRegex = new RegExp(
                `(?:const|let|var)\\s+(\\w+)\\s*=[^;]*?\\.(?:${extPattern})["'\`][^;]*;`,
                'g'
              );
              const jsonVars = new Set();
              let match;
              while ((match = varDeclRegex.exec(content)) !== null) {
                jsonVars.add(match[1]);
              }
              if (jsonVars.size > 0) {
                const importRegex = new RegExp(
                  `await import\\((${[...jsonVars].join('|')})\\)`,
                  'g'
                );
                content = content.replace(importRegex, 'JSON.parse(fs.readFileSync($1, "utf8"))');
              }

              writeFileSync(file, addEsmRelativeExtensions(file, addEsmCjsCompatibility(content)), 'utf8');
            });
          });
        }
      }
    ]
  },
  browser: {
    ...baseSettings,
    outdir: "public/browser",
    format: "iife",
    platform: "browser",
    outExtension: { ".js": ".js" }
  }
};

// Utility functions
const logError = (e) => { console.error(e); process.exit(1); };
const logDebug = (e) => { console.debug(e); };

const copyDir = async (source, dest, exclude = []) => {
  source = path.resolve(source);
  dest = path.resolve(dest);
  const dname = path.basename(source);
  
  if (exclude.includes(dname)) return;

  try {
    const stat = await fs.stat(source);
    if (!stat.isDirectory()) return;

    await fs.mkdir(dest, { recursive: true });
    const paths = await fs.readdir(source, { withFileTypes: true });

    await Promise.all(paths.map(async item => {
      const sourcePath = path.resolve(source, item.name);
      const destPath = path.resolve(dest, item.name);

      if (item.isFile() && !exclude.includes(item.name)) {
        logDebug(`[publish:static] Copying ${sourcePath} to ${destPath}`);
        await fs.copyFile(sourcePath, destPath);
      } else if (item.isDirectory()) {
        await copyDir(sourcePath, destPath, exclude);
      }
    }));
  } catch (error) {
    logError(error);
  }
};

// Remove the artifacts of a previous browser build so the output can never
// drift away from the sources. The templates directory is left alone because
// it is refilled by the copy step that runs right before the build.
const cleanBrowserOutput = async () => {
  const browserDir = path.resolve("public/browser");
  const walk = async dir => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "templates") {
          await walk(entryPath);
        }
        continue;
      }
      if (entry.name.endsWith(".js") || entry.name.endsWith(".js.map")) {
        await fs.rm(entryPath, { force: true });
      }
    }
  };
  await walk(browserDir);
};

// Main execution
(async () => {
  try {
    await cleanBrowserOutput();

    // Copy templates
    const templateDirs = [
      "./build/templates",
      "./public/cjs/templates",
      "./public/esm/templates",
      "./public/browser/templates"
    ];
    
    await Promise.all(templateDirs.map(dir => 
      copyDir("./src/templates", dir, [])
    ));

    // Run builds in parallel
    await Promise.all([
      esbuild.build(buildConfigs.esm),
      esbuild.build(buildConfigs.browser)
    ]);
  } catch (error) {
    logError(error);
  }
})();