/* eslint-disable @typescript-eslint/no-explicit-any */
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildProject = exports.buildPwaProject = exports.buildSdkProject = exports.buildCoreProject = exports.generatePwaServiceWorker = exports.bundlePwaJavaScript = exports.minifyPwaCss = exports.removeAppleDoubleFiles = exports.copyDirectory = exports.runExtractedBuildScript = exports.compileTypeScript = exports.runNpmScript = exports.runBuildStages = exports.readProjectPackage = exports.assertProjectFiles = void 0;
const node_child_process_1 = require("node:child_process");
const node_fs_1 = __importDefault(require("node:fs"));
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const glob_1 = require("glob");
const esbuild_1 = __importDefault(require("esbuild"));
const esbuild_plugin_alias_1 = __importDefault(require("esbuild-plugin-alias"));
const typescript_1 = __importDefault(require("typescript"));
const LIBRARY_EXTERNALS = [
    "os", "path", "http", "url", "child_process", "events", "fs", "process",
    "node:process", "node:fs", "node:os", "node:child_process", "node:path",
    "readline", "node:net", "node:repl", "node:vm", "http2", "vm",
    "qcobjects", "qcobjects-sdk"
];
const PWA_EXTERNALS = [
    "fs", "path", "os", "util", "events", "stream", "http", "https", "crypto",
    "zlib", "buffer", "url", "querystring", "child_process", "cluster", "dgram",
    "dns", "net", "readline", "repl", "tls", "tty", "vm", "worker_threads",
    "process", "node:*", "types"
];
const formatDiagnostic = (diagnostic) => {
    if (diagnostic.file && typeof diagnostic.start === "number") {
        const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
        const message = typescript_1.default.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
        return `${diagnostic.file.fileName} (${line + 1},${character + 1}): TS${diagnostic.code}: ${message}`;
    }
    return `TS${diagnostic.code}: ${typescript_1.default.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`;
};
const assertProjectFiles = (projectRoot, requiredPaths) => {
    const missing = requiredPaths.filter(requiredPath => !node_fs_1.default.existsSync(node_path_1.default.resolve(projectRoot, requiredPath)));
    if (missing.length > 0) {
        throw new Error(`Not a compatible QCObjects project at ${projectRoot}. Missing: ${missing.join(", ")}`);
    }
};
exports.assertProjectFiles = assertProjectFiles;
const readProjectPackage = (projectRoot) => {
    const packagePath = node_path_1.default.resolve(projectRoot, "package.json");
    try {
        return JSON.parse(node_fs_1.default.readFileSync(packagePath, "utf8"));
    }
    catch (error) {
        throw new Error(`Could not read ${packagePath}: ${error.message}`);
    }
};
exports.readProjectPackage = readProjectPackage;
const runBuildStages = async (kind, stages) => {
    for (const stage of stages) {
        console.log(`[build:${kind}] ${stage.label}`);
        await stage.run();
    }
    console.log(`[build:${kind}] Build completed successfully.`);
};
exports.runBuildStages = runBuildStages;
const runProcess = async (command, args, projectRoot) => {
    await new Promise((resolve, reject) => {
        const child = (0, node_child_process_1.spawn)(command, args, {
            cwd: projectRoot,
            env: process.env,
            shell: false,
            stdio: "inherit"
        });
        child.once("error", error => {
            reject(new Error(`Could not start ${command}: ${error.message}`));
        });
        child.once("close", code => {
            if (code === 0) {
                resolve();
            }
            else {
                reject(new Error(`${command} ${args.join(" ")} exited with code ${code ?? "unknown"}.`));
            }
        });
    });
};
const runNpmScript = async (projectRoot, scriptName) => {
    const packageJson = (0, exports.readProjectPackage)(projectRoot);
    if (!packageJson.scripts || typeof packageJson.scripts[scriptName] !== "string") {
        throw new Error(`package.json does not declare the required "${scriptName}" script.`);
    }
    const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
    await runProcess(npmCommand, ["run", scriptName], projectRoot);
};
exports.runNpmScript = runNpmScript;
const compileTypeScript = (projectRoot, configFile, { failOnDiagnostics = true } = {}) => {
    const configPath = node_path_1.default.resolve(projectRoot, configFile);
    const parsedCommandLine = typescript_1.default.getParsedCommandLineOfConfigFile(configPath, {}, {
        ...typescript_1.default.sys,
        onUnRecoverableConfigFileDiagnostic: diagnostic => {
            throw new Error(formatDiagnostic(diagnostic));
        }
    });
    if (!parsedCommandLine) {
        throw new Error(`Failed to parse ${configPath}.`);
    }
    const program = typescript_1.default.createProgram({
        rootNames: parsedCommandLine.fileNames,
        options: parsedCommandLine.options
    });
    const emitResult = program.emit();
    const diagnostics = [
        ...parsedCommandLine.errors,
        ...typescript_1.default.getPreEmitDiagnostics(program),
        ...emitResult.diagnostics
    ];
    const formattedDiagnostics = Array.from(new Set(diagnostics.map(formatDiagnostic)));
    const errors = diagnostics.filter(diagnostic => diagnostic.category === typescript_1.default.DiagnosticCategory.Error);
    for (const diagnostic of formattedDiagnostics) {
        console.error(diagnostic);
    }
    if ((failOnDiagnostics && errors.length > 0) || emitResult.emitSkipped) {
        throw new Error(`TypeScript compilation failed for ${configFile} (${errors.length} error(s)).`);
    }
};
exports.compileTypeScript = compileTypeScript;
const bundle = async (settings) => {
    await esbuild_1.default.build(settings);
};
const bundleLibrary = async (projectRoot, entries, target) => {
    const tsconfig = node_path_1.default.resolve(projectRoot, "tsconfig.json");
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
            (0, esbuild_plugin_alias_1.default)({
                types: node_path_1.default.resolve(projectRoot, "src/types/global/index.d.ts")
            })
        ],
        external: LIBRARY_EXTERNALS
    };
    await Promise.all([
        bundle({
            ...baseSettings,
            entryPoints: [node_path_1.default.resolve(projectRoot, entries.cjs)],
            outdir: node_path_1.default.resolve(projectRoot, "public/cjs"),
            format: "cjs",
            platform: "node",
            outExtension: { ".js": ".cjs" }
        }),
        bundle({
            ...baseSettings,
            entryPoints: [node_path_1.default.resolve(projectRoot, entries.esm)],
            outdir: node_path_1.default.resolve(projectRoot, "public/esm"),
            format: "esm",
            platform: "browser",
            outExtension: { ".js": ".mjs" }
        }),
        bundle({
            ...baseSettings,
            entryPoints: [node_path_1.default.resolve(projectRoot, entries.browser)],
            outdir: node_path_1.default.resolve(projectRoot, "public/browser"),
            format: "iife",
            platform: "browser",
            outExtension: { ".js": ".js" }
        })
    ]);
};
const runExtractedBuildScript = async (projectRoot, scriptName) => {
    const scriptPath = node_path_1.default.resolve(__dirname, "templates/project-builders", scriptName);
    if (!node_fs_1.default.existsSync(scriptPath)) {
        throw new Error(`The CLI is missing its extracted build resource: ${scriptPath}`);
    }
    await runProcess(process.execPath, [scriptPath], projectRoot);
};
exports.runExtractedBuildScript = runExtractedBuildScript;
const copyDirectory = async (source, destination, excludedNames = []) => {
    const sourcePath = node_path_1.default.resolve(source);
    const destinationPath = node_path_1.default.resolve(destination);
    const entries = await promises_1.default.readdir(sourcePath, { withFileTypes: true });
    await promises_1.default.mkdir(destinationPath, { recursive: true });
    for (const entry of entries) {
        if (excludedNames.includes(entry.name)) {
            continue;
        }
        const entrySource = node_path_1.default.join(sourcePath, entry.name);
        const entryDestination = node_path_1.default.join(destinationPath, entry.name);
        if (entry.isDirectory()) {
            await (0, exports.copyDirectory)(entrySource, entryDestination, excludedNames);
        }
        else if (entry.isFile()) {
            await promises_1.default.copyFile(entrySource, entryDestination);
        }
    }
};
exports.copyDirectory = copyDirectory;
const removeAppleDoubleFiles = async (projectRoot) => {
    const walk = async (directory) => {
        if (!node_fs_1.default.existsSync(directory)) {
            return;
        }
        const entries = await promises_1.default.readdir(directory, { withFileTypes: true });
        for (const entry of entries) {
            const entryPath = node_path_1.default.join(directory, entry.name);
            if (entry.isDirectory()) {
                await walk(entryPath);
            }
            else if (entry.isFile() && entry.name.startsWith("._")) {
                await promises_1.default.rm(entryPath, { force: true });
            }
        }
    };
    for (const directory of ["build", "src", "public"]) {
        await walk(node_path_1.default.resolve(projectRoot, directory));
    }
};
exports.removeAppleDoubleFiles = removeAppleDoubleFiles;
const entryPoints = (projectRoot, patterns) => {
    const files = patterns.flatMap(pattern => (0, glob_1.sync)(pattern, { cwd: projectRoot, nodir: true }));
    return Array.from(new Set(files)).sort().map(file => node_path_1.default.resolve(projectRoot, file));
};
const minifyPwaCss = async (projectRoot) => {
    const entries = entryPoints(projectRoot, ["build/css/*.css", "build/css/**/*.css"]);
    if (entries.length === 0) {
        throw new Error("No PWA CSS entry points found under build/css/.");
    }
    await bundle({
        absWorkingDir: projectRoot,
        entryPoints: entries,
        outdir: node_path_1.default.resolve(projectRoot, "public/css"),
        keepNames: true,
        minify: true,
        globalName: "global",
        sourcemap: true,
        loader: { ".svg": "file" },
        target: "es2021"
    });
};
exports.minifyPwaCss = minifyPwaCss;
const bundlePwaJavaScript = async (projectRoot) => {
    const entries = entryPoints(projectRoot, ["build/js/*.js", "build/js/**/*.js"]);
    if (entries.length === 0) {
        throw new Error("No PWA JavaScript entry points found under build/js/.");
    }
    await bundle({
        absWorkingDir: projectRoot,
        entryPoints: entries,
        bundle: true,
        outdir: node_path_1.default.resolve(projectRoot, "public/js"),
        keepNames: true,
        minify: true,
        globalName: "global",
        sourcemap: true,
        format: "iife",
        target: "es2021",
        external: PWA_EXTERNALS
    });
};
exports.bundlePwaJavaScript = bundlePwaJavaScript;
const listFiles = async (directory) => {
    const entries = await promises_1.default.readdir(directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const entryPath = node_path_1.default.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...await listFiles(entryPath));
        }
        else if (entry.isFile()) {
            files.push(entryPath);
        }
    }
    return files;
};
const generatePwaServiceWorker = async (projectRoot, appName, appVersion = "1.0.0") => {
    const outputDirectory = node_path_1.default.resolve(projectRoot, "public");
    const templatePath = node_path_1.default.resolve(__dirname, "templates/pwa/sw.js");
    (0, exports.assertProjectFiles)(projectRoot, ["public/index.html"]);
    if (!node_fs_1.default.existsSync(templatePath)) {
        throw new Error(`The CLI is missing its PWA service-worker template: ${templatePath}`);
    }
    const files = (await listFiles(outputDirectory))
        .map(file => node_path_1.default.relative(outputDirectory, file).split(node_path_1.default.sep).join("/"))
        .filter(file => file !== "sw.js")
        .filter(file => !file.startsWith("node_modules/"))
        .filter(file => !file.startsWith("."))
        .filter(file => !file.endsWith(".pem") && !file.endsWith(".sh"))
        .filter(file => !/^package(.*).json$/.test(file))
        .sort();
    const fileList = "\n\t\"" + ["/", ...files].join("\",\n\t\"") + "\"";
    const template = await promises_1.default.readFile(templatePath, "utf8");
    const rendered = template
        .split("{{appName}}").join(appName)
        .split("{{appVersion}}").join(appVersion)
        .split("{{filelist}}").join(fileList);
    const outputPath = node_path_1.default.join(outputDirectory, "sw.js");
    await promises_1.default.writeFile(outputPath, rendered, "utf8");
    return outputPath;
};
exports.generatePwaServiceWorker = generatePwaServiceWorker;
const buildCoreProject = async (projectRoot = process.cwd()) => {
    (0, exports.assertProjectFiles)(projectRoot, [
        "package.json", "tsconfig.json", "tsconfig.d.json", "src/index.cts",
        "src/index.mts", "src/QCObjects.ts", "src/types/global/index.d.ts"
    ]);
    await (0, exports.runBuildStages)("core", [
        { label: "Generating TypeScript declarations (tsconfig.d.json)", run: () => (0, exports.compileTypeScript)(projectRoot, "tsconfig.d.json") },
        { label: "Running the canonical coverage gate", run: () => (0, exports.runNpmScript)(projectRoot, "coverage") },
        { label: "Compiling TypeScript (tsconfig.json)", run: () => (0, exports.compileTypeScript)(projectRoot, "tsconfig.json") },
        {
            label: "Bundling Core CJS, ESM, and browser artifacts",
            run: () => bundleLibrary(projectRoot, {
                cjs: "src/index.cts",
                esm: "src/index.mts",
                browser: "src/QCObjects.ts"
            }, ["esnext", "node22"])
        },
        { label: "Post-processing Core declarations and declaration maps", run: () => (0, exports.runExtractedBuildScript)(projectRoot, "core/postbuild.js") }
    ]);
};
exports.buildCoreProject = buildCoreProject;
const buildSdkProject = async (projectRoot = process.cwd()) => {
    (0, exports.assertProjectFiles)(projectRoot, [
        "package.json", "tsconfig.json", "tsconfig.d.json", "src/index.ts",
        "src/types/global/index.d.ts"
    ]);
    await (0, exports.runBuildStages)("sdk", [
        { label: "Generating TypeScript declarations (tsconfig.d.json)", run: () => (0, exports.compileTypeScript)(projectRoot, "tsconfig.d.json", { failOnDiagnostics: false }) },
        { label: "Running the canonical test gate", run: () => (0, exports.runNpmScript)(projectRoot, "test") },
        { label: "Compiling TypeScript (tsconfig.json)", run: () => (0, exports.compileTypeScript)(projectRoot, "tsconfig.json", { failOnDiagnostics: false }) },
        {
            label: "Bundling SDK CJS, ESM, and browser artifacts",
            run: () => bundleLibrary(projectRoot, {
                cjs: "src/index.ts",
                esm: "src/index.ts",
                browser: "src/index.ts"
            }, ["esnext"])
        },
        { label: "Post-processing SDK declarations", run: () => (0, exports.runExtractedBuildScript)(projectRoot, "sdk/postbuild.js") }
    ]);
};
exports.buildSdkProject = buildSdkProject;
const buildPwaProject = async (projectRoot = process.cwd()) => {
    (0, exports.assertProjectFiles)(projectRoot, ["package.json", "tsconfig.json", "src", "src/index.html"]);
    const packageJson = (0, exports.readProjectPackage)(projectRoot);
    const appName = typeof packageJson.name === "string" && packageJson.name.length > 0
        ? packageJson.name
        : node_path_1.default.basename(projectRoot);
    await (0, exports.runBuildStages)("pwa", [
        {
            label: "Staging static source files",
            run: async () => {
                await (0, exports.removeAppleDoubleFiles)(projectRoot);
                await promises_1.default.rm(node_path_1.default.resolve(projectRoot, "build/templates"), { recursive: true, force: true });
                await (0, exports.copyDirectory)(node_path_1.default.resolve(projectRoot, "src"), node_path_1.default.resolve(projectRoot, "build"), ["js", ".DS_Store"]);
            }
        },
        { label: "Running the canonical test gate", run: () => (0, exports.runNpmScript)(projectRoot, "test") },
        { label: "Compiling TypeScript (tsconfig.json)", run: () => (0, exports.compileTypeScript)(projectRoot, "tsconfig.json", { failOnDiagnostics: false }) },
        {
            label: "Publishing static application files",
            run: async () => {
                await (0, exports.removeAppleDoubleFiles)(projectRoot);
                await promises_1.default.rm(node_path_1.default.resolve(projectRoot, "public/templates"), { recursive: true, force: true });
                await (0, exports.copyDirectory)(node_path_1.default.resolve(projectRoot, "build"), node_path_1.default.resolve(projectRoot, "public"), ["js", ".DS_Store"]);
            }
        },
        { label: "Minifying PWA CSS", run: () => (0, exports.minifyPwaCss)(projectRoot) },
        { label: "Bundling PWA browser JavaScript", run: () => (0, exports.bundlePwaJavaScript)(projectRoot) },
        {
            label: "Generating the PWA service worker",
            run: async () => {
                await (0, exports.generatePwaServiceWorker)(projectRoot, appName);
            }
        }
    ]);
};
exports.buildPwaProject = buildPwaProject;
const buildProject = async (kind, projectRoot = process.cwd()) => {
    if (kind === "core") {
        await (0, exports.buildCoreProject)(projectRoot);
    }
    else if (kind === "sdk") {
        await (0, exports.buildSdkProject)(projectRoot);
    }
    else {
        await (0, exports.buildPwaProject)(projectRoot);
    }
};
exports.buildProject = buildProject;
//# sourceMappingURL=project-build.js.map