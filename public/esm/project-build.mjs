// qcobjects: esm cjs compatibility
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";

const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { spawn } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { sync as globSync } from "glob";
import esbuild from "esbuild";
import alias from "esbuild-plugin-alias";
import ts from "typescript";
const LIBRARY_EXTERNALS = [
  "os",
  "path",
  "http",
  "url",
  "child_process",
  "events",
  "fs",
  "process",
  "node:process",
  "node:fs",
  "node:os",
  "node:child_process",
  "node:path",
  "readline",
  "node:net",
  "node:repl",
  "node:vm",
  "http2",
  "vm",
  "qcobjects",
  "qcobjects-sdk"
];
const PWA_EXTERNALS = [
  "fs",
  "path",
  "os",
  "util",
  "events",
  "stream",
  "http",
  "https",
  "crypto",
  "zlib",
  "buffer",
  "url",
  "querystring",
  "child_process",
  "cluster",
  "dgram",
  "dns",
  "net",
  "readline",
  "repl",
  "tls",
  "tty",
  "vm",
  "worker_threads",
  "process",
  "node:*",
  "types"
];
const formatDiagnostic = /* @__PURE__ */ __name((diagnostic) => {
  if (diagnostic.file && typeof diagnostic.start === "number") {
    const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
    return `${diagnostic.file.fileName} (${line + 1},${character + 1}): TS${diagnostic.code}: ${message}`;
  }
  return `TS${diagnostic.code}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`;
}, "formatDiagnostic");
const assertProjectFiles = /* @__PURE__ */ __name((projectRoot, requiredPaths) => {
  const missing = requiredPaths.filter((requiredPath) => !fsSync.existsSync(path.resolve(projectRoot, requiredPath)));
  if (missing.length > 0) {
    throw new Error(`Not a compatible QCObjects project at ${projectRoot}. Missing: ${missing.join(", ")}`);
  }
}, "assertProjectFiles");
const readProjectPackage = /* @__PURE__ */ __name((projectRoot) => {
  const packagePath = path.resolve(projectRoot, "package.json");
  try {
    return JSON.parse(fsSync.readFileSync(packagePath, "utf8"));
  } catch (error) {
    throw new Error(`Could not read ${packagePath}: ${error.message}`);
  }
}, "readProjectPackage");
const runBuildStages = /* @__PURE__ */ __name(async (kind, stages) => {
  for (const stage of stages) {
    console.log(`[build:${kind}] ${stage.label}`);
    await stage.run();
  }
  console.log(`[build:${kind}] Build completed successfully.`);
}, "runBuildStages");
const runProcess = /* @__PURE__ */ __name(async (command, args, projectRoot) => {
  await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      env: process.env,
      shell: false,
      stdio: "inherit"
    });
    child.once("error", (error) => {
      reject(new Error(`Could not start ${command}: ${error.message}`));
    });
    child.once("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with code ${code ?? "unknown"}.`));
      }
    });
  });
}, "runProcess");
const runNpmScript = /* @__PURE__ */ __name(async (projectRoot, scriptName) => {
  const packageJson = readProjectPackage(projectRoot);
  if (!packageJson.scripts || typeof packageJson.scripts[scriptName] !== "string") {
    throw new Error(`package.json does not declare the required "${scriptName}" script.`);
  }
  const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
  await runProcess(npmCommand, ["run", scriptName], projectRoot);
}, "runNpmScript");
const compileTypeScript = /* @__PURE__ */ __name((projectRoot, configFile, { failOnDiagnostics = true } = {}) => {
  const configPath = path.resolve(projectRoot, configFile);
  const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: /* @__PURE__ */ __name((diagnostic) => {
      throw new Error(formatDiagnostic(diagnostic));
    }, "onUnRecoverableConfigFileDiagnostic")
  });
  if (!parsedCommandLine) {
    throw new Error(`Failed to parse ${configPath}.`);
  }
  const program = ts.createProgram({
    rootNames: parsedCommandLine.fileNames,
    options: parsedCommandLine.options
  });
  const emitResult = program.emit();
  const diagnostics = [
    ...parsedCommandLine.errors,
    ...ts.getPreEmitDiagnostics(program),
    ...emitResult.diagnostics
  ];
  const formattedDiagnostics = Array.from(new Set(diagnostics.map(formatDiagnostic)));
  const errors = diagnostics.filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
  for (const diagnostic of formattedDiagnostics) {
    console.error(diagnostic);
  }
  if (failOnDiagnostics && errors.length > 0 || emitResult.emitSkipped) {
    throw new Error(`TypeScript compilation failed for ${configFile} (${errors.length} error(s)).`);
  }
}, "compileTypeScript");
const bundle = /* @__PURE__ */ __name(async (settings) => {
  await esbuild.build(settings);
}, "bundle");
const bundleLibrary = /* @__PURE__ */ __name(async (projectRoot, entries, target) => {
  const tsconfig = path.resolve(projectRoot, "tsconfig.json");
  const baseSettings = {
    absWorkingDir: projectRoot,
    bundle: true,
    target,
    tsconfig,
    globalName: "global",
    minify: false,
    keepNames: true,
    sourcemap: true,
    splitting: false,
    chunkNames: "chunks/[name]-[hash]",
    plugins: [
      alias({
        types: path.resolve(projectRoot, "src/types/global/index.d.ts")
      })
    ],
    external: LIBRARY_EXTERNALS
  };
  await Promise.all([
    bundle({
      ...baseSettings,
      entryPoints: [path.resolve(projectRoot, entries.cjs)],
      outdir: path.resolve(projectRoot, "public/cjs"),
      format: "cjs",
      platform: "node",
      outExtension: { ".js": ".cjs" }
    }),
    bundle({
      ...baseSettings,
      entryPoints: [path.resolve(projectRoot, entries.esm)],
      outdir: path.resolve(projectRoot, "public/esm"),
      format: "esm",
      platform: "browser",
      outExtension: { ".js": ".mjs" }
    }),
    bundle({
      ...baseSettings,
      entryPoints: [path.resolve(projectRoot, entries.browser)],
      outdir: path.resolve(projectRoot, "public/browser"),
      format: "iife",
      platform: "browser",
      outExtension: { ".js": ".js" }
    })
  ]);
}, "bundleLibrary");
const runExtractedBuildScript = /* @__PURE__ */ __name(async (projectRoot, scriptName) => {
  const scriptPath = path.resolve(__dirname, "templates/project-builders", scriptName);
  if (!fsSync.existsSync(scriptPath)) {
    throw new Error(`The CLI is missing its extracted build resource: ${scriptPath}`);
  }
  await runProcess(process.execPath, [scriptPath], projectRoot);
}, "runExtractedBuildScript");
const copyDirectory = /* @__PURE__ */ __name(async (source, destination, excludedNames = []) => {
  const sourcePath = path.resolve(source);
  const destinationPath = path.resolve(destination);
  const entries = await fs.readdir(sourcePath, { withFileTypes: true });
  await fs.mkdir(destinationPath, { recursive: true });
  for (const entry of entries) {
    if (excludedNames.includes(entry.name)) {
      continue;
    }
    const entrySource = path.join(sourcePath, entry.name);
    const entryDestination = path.join(destinationPath, entry.name);
    if (entry.isDirectory()) {
      await copyDirectory(entrySource, entryDestination, excludedNames);
    } else if (entry.isFile()) {
      await fs.copyFile(entrySource, entryDestination);
    }
  }
}, "copyDirectory");
const removeAppleDoubleFiles = /* @__PURE__ */ __name(async (projectRoot) => {
  const walk = /* @__PURE__ */ __name(async (directory) => {
    if (!fsSync.existsSync(directory)) {
      return;
    }
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(entryPath);
      } else if (entry.isFile() && entry.name.startsWith("._")) {
        await fs.rm(entryPath, { force: true });
      }
    }
  }, "walk");
  for (const directory of ["build", "src", "public"]) {
    await walk(path.resolve(projectRoot, directory));
  }
}, "removeAppleDoubleFiles");
const entryPoints = /* @__PURE__ */ __name((projectRoot, patterns) => {
  const files = patterns.flatMap((pattern) => globSync(pattern, { cwd: projectRoot, nodir: true }));
  return Array.from(new Set(files)).sort().map((file) => path.resolve(projectRoot, file));
}, "entryPoints");
const minifyPwaCss = /* @__PURE__ */ __name(async (projectRoot) => {
  const entries = entryPoints(projectRoot, ["build/css/*.css", "build/css/**/*.css"]);
  if (entries.length === 0) {
    throw new Error("No PWA CSS entry points found under build/css/.");
  }
  await bundle({
    absWorkingDir: projectRoot,
    entryPoints: entries,
    outdir: path.resolve(projectRoot, "public/css"),
    keepNames: true,
    minify: true,
    globalName: "global",
    sourcemap: true,
    loader: { ".svg": "file" },
    target: "es2021"
  });
}, "minifyPwaCss");
const bundlePwaJavaScript = /* @__PURE__ */ __name(async (projectRoot) => {
  const entries = entryPoints(projectRoot, ["build/js/*.js", "build/js/**/*.js"]);
  if (entries.length === 0) {
    throw new Error("No PWA JavaScript entry points found under build/js/.");
  }
  await bundle({
    absWorkingDir: projectRoot,
    entryPoints: entries,
    bundle: true,
    outdir: path.resolve(projectRoot, "public/js"),
    keepNames: true,
    minify: true,
    globalName: "global",
    sourcemap: true,
    format: "iife",
    target: "es2021",
    external: PWA_EXTERNALS
  });
}, "bundlePwaJavaScript");
const listFiles = /* @__PURE__ */ __name(async (directory) => {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFiles(entryPath));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }
  return files;
}, "listFiles");
const generatePwaServiceWorker = /* @__PURE__ */ __name(async (projectRoot, appName, appVersion = "1.0.0") => {
  const outputDirectory = path.resolve(projectRoot, "public");
  const templatePath = path.resolve(__dirname, "templates/pwa/sw.js");
  assertProjectFiles(projectRoot, ["public/index.html"]);
  if (!fsSync.existsSync(templatePath)) {
    throw new Error(`The CLI is missing its PWA service-worker template: ${templatePath}`);
  }
  const files = (await listFiles(outputDirectory)).map((file) => path.relative(outputDirectory, file).split(path.sep).join("/")).filter((file) => file !== "sw.js").filter((file) => !file.startsWith("node_modules/")).filter((file) => !file.startsWith(".")).filter((file) => !file.endsWith(".pem") && !file.endsWith(".sh")).filter((file) => !/^package(.*).json$/.test(file)).sort();
  const fileList = '\n	"' + ["/", ...files].join('",\n	"') + '"';
  const template = await fs.readFile(templatePath, "utf8");
  const rendered = template.split("{{appName}}").join(appName).split("{{appVersion}}").join(appVersion).split("{{filelist}}").join(fileList);
  const outputPath = path.join(outputDirectory, "sw.js");
  await fs.writeFile(outputPath, rendered, "utf8");
  return outputPath;
}, "generatePwaServiceWorker");
const buildCoreProject = /* @__PURE__ */ __name(async (projectRoot = process.cwd()) => {
  assertProjectFiles(projectRoot, [
    "package.json",
    "tsconfig.json",
    "tsconfig.d.json",
    "src/index.cts",
    "src/index.mts",
    "src/QCObjects.ts",
    "src/types/global/index.d.ts"
  ]);
  await runBuildStages("core", [
    { label: "Generating TypeScript declarations (tsconfig.d.json)", run: /* @__PURE__ */ __name(() => compileTypeScript(projectRoot, "tsconfig.d.json"), "run") },
    { label: "Running the canonical coverage gate", run: /* @__PURE__ */ __name(() => runNpmScript(projectRoot, "coverage"), "run") },
    { label: "Compiling TypeScript (tsconfig.json)", run: /* @__PURE__ */ __name(() => compileTypeScript(projectRoot, "tsconfig.json"), "run") },
    {
      label: "Bundling Core CJS, ESM, and browser artifacts",
      run: /* @__PURE__ */ __name(() => bundleLibrary(projectRoot, {
        cjs: "src/index.cts",
        esm: "src/index.mts",
        browser: "src/QCObjects.ts"
      }, ["esnext", "node22"]), "run")
    },
    { label: "Post-processing Core declarations and declaration maps", run: /* @__PURE__ */ __name(() => runExtractedBuildScript(projectRoot, "core/postbuild.js"), "run") }
  ]);
}, "buildCoreProject");
const buildSdkProject = /* @__PURE__ */ __name(async (projectRoot = process.cwd()) => {
  assertProjectFiles(projectRoot, [
    "package.json",
    "tsconfig.json",
    "tsconfig.d.json",
    "src/index.ts",
    "src/types/global/index.d.ts"
  ]);
  await runBuildStages("sdk", [
    { label: "Generating TypeScript declarations (tsconfig.d.json)", run: /* @__PURE__ */ __name(() => compileTypeScript(projectRoot, "tsconfig.d.json", { failOnDiagnostics: false }), "run") },
    { label: "Running the canonical test gate", run: /* @__PURE__ */ __name(() => runNpmScript(projectRoot, "test"), "run") },
    { label: "Compiling TypeScript (tsconfig.json)", run: /* @__PURE__ */ __name(() => compileTypeScript(projectRoot, "tsconfig.json", { failOnDiagnostics: false }), "run") },
    {
      label: "Bundling SDK CJS, ESM, and browser artifacts",
      run: /* @__PURE__ */ __name(() => bundleLibrary(projectRoot, {
        cjs: "src/index.ts",
        esm: "src/index.ts",
        browser: "src/index.ts"
      }, ["esnext"]), "run")
    },
    { label: "Post-processing SDK declarations", run: /* @__PURE__ */ __name(() => runExtractedBuildScript(projectRoot, "sdk/postbuild.js"), "run") }
  ]);
}, "buildSdkProject");
const buildPwaProject = /* @__PURE__ */ __name(async (projectRoot = process.cwd()) => {
  assertProjectFiles(projectRoot, ["package.json", "tsconfig.json", "src", "src/index.html"]);
  const packageJson = readProjectPackage(projectRoot);
  const appName = typeof packageJson.name === "string" && packageJson.name.length > 0 ? packageJson.name : path.basename(projectRoot);
  await runBuildStages("pwa", [
    {
      label: "Staging static source files",
      run: /* @__PURE__ */ __name(async () => {
        await removeAppleDoubleFiles(projectRoot);
        await fs.rm(path.resolve(projectRoot, "build/templates"), { recursive: true, force: true });
        await copyDirectory(path.resolve(projectRoot, "src"), path.resolve(projectRoot, "build"), ["js", ".DS_Store"]);
      }, "run")
    },
    { label: "Running the canonical test gate", run: /* @__PURE__ */ __name(() => runNpmScript(projectRoot, "test"), "run") },
    { label: "Compiling TypeScript (tsconfig.json)", run: /* @__PURE__ */ __name(() => compileTypeScript(projectRoot, "tsconfig.json", { failOnDiagnostics: false }), "run") },
    {
      label: "Publishing static application files",
      run: /* @__PURE__ */ __name(async () => {
        await removeAppleDoubleFiles(projectRoot);
        await fs.rm(path.resolve(projectRoot, "public/templates"), { recursive: true, force: true });
        await copyDirectory(path.resolve(projectRoot, "build"), path.resolve(projectRoot, "public"), ["js", ".DS_Store"]);
      }, "run")
    },
    { label: "Minifying PWA CSS", run: /* @__PURE__ */ __name(() => minifyPwaCss(projectRoot), "run") },
    { label: "Bundling PWA browser JavaScript", run: /* @__PURE__ */ __name(() => bundlePwaJavaScript(projectRoot), "run") },
    {
      label: "Generating the PWA service worker",
      run: /* @__PURE__ */ __name(async () => {
        await generatePwaServiceWorker(projectRoot, appName);
      }, "run")
    }
  ]);
}, "buildPwaProject");
const buildProject = /* @__PURE__ */ __name(async (kind, projectRoot = process.cwd()) => {
  if (kind === "core") {
    await buildCoreProject(projectRoot);
  } else if (kind === "sdk") {
    await buildSdkProject(projectRoot);
  } else {
    await buildPwaProject(projectRoot);
  }
}, "buildProject");
export {
  assertProjectFiles,
  buildCoreProject,
  buildProject,
  buildPwaProject,
  buildSdkProject,
  bundlePwaJavaScript,
  compileTypeScript,
  copyDirectory,
  generatePwaServiceWorker,
  minifyPwaCss,
  readProjectPackage,
  removeAppleDoubleFiles,
  runBuildStages,
  runExtractedBuildScript,
  runNpmScript
};
//# sourceMappingURL=project-build.mjs.map
