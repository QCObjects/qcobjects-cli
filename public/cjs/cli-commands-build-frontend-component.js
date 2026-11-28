/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-require-imports */
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const node_path_1 = __importDefault(require("node:path"));
const promises_1 = __importDefault(require("node:fs/promises"));
const node_fs_1 = __importDefault(require("node:fs"));
const qcobjects_1 = require("qcobjects");
const DEFAULT_GLOBAL_NAME = "QCObjectsComponent";
const ALWAYS_EXTERNAL = ["qcobjects", "qcobjects-sdk"];
const readPackageJson = (packageRoot) => {
    const packagePath = node_path_1.default.resolve(packageRoot, "package.json");
    if (!node_fs_1.default.existsSync(packagePath)) {
        return {};
    }
    try {
        return JSON.parse(node_fs_1.default.readFileSync(packagePath, "utf8"));
    }
    catch (e) {
        qcobjects_1.logger.warn(`[build:frontend-component] Could not read package.json: ${e.message}`);
        return {};
    }
};
const copyDirectory = async (source, destination) => {
    const copied = [];
    const entries = await promises_1.default.readdir(source, { withFileTypes: true });
    await promises_1.default.mkdir(destination, { recursive: true });
    for (const entry of entries) {
        const sourcePath = node_path_1.default.join(source, entry.name);
        const destinationPath = node_path_1.default.join(destination, entry.name);
        if (entry.isDirectory()) {
            const nested = await copyDirectory(sourcePath, destinationPath);
            copied.push(...nested);
        }
        else {
            await promises_1.default.copyFile(sourcePath, destinationPath);
            copied.push(destinationPath);
        }
    }
    return copied;
};
class CommandHandler extends qcobjects_1.InheritClass {
    choiceOption;
    constructor({ switchCommander }) {
        super({ switchCommander });
        this.choiceOption = {
            async build_frontend_component(configFile, options = {}) {
                try {
                    const packageRoot = process.cwd();
                    qcobjects_1.logger.info(`[build:frontend-component] Building frontend component package with config: ${configFile}...`);
                    // Resolve the path to the tsconfig file
                    const configPath = node_path_1.default.resolve(packageRoot, configFile);
                    // Parse the tsconfig file
                    const ts = require("typescript");
                    const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
                        ...ts.sys,
                        onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
                            qcobjects_1.logger.warn(ts.formatDiagnostic(diagnostic, {
                                getCanonicalFileName: (fileName) => fileName,
                                getCurrentDirectory: ts.sys.getCurrentDirectory,
                                getNewLine: () => ts.sys.newLine,
                            }));
                            process.exit(1);
                        }
                    });
                    if (!parsedCommandLine) {
                        qcobjects_1.logger.warn("[build:frontend-component] Failed to parse tsconfig file");
                        process.exit(1);
                    }
                    const rootDir = parsedCommandLine.options.rootDir || "src";
                    // Find entry point - look for src/index.ts or main entry in tsconfig
                    const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
                    if (!entryPoint) {
                        qcobjects_1.logger.warn("[build:frontend-component] No entry point found in tsconfig");
                        process.exit(1);
                    }
                    // Peer dependencies are never bundled: the consuming app provides them
                    const packageJson = readPackageJson(packageRoot);
                    const peerDependencies = Object.keys(packageJson.peerDependencies || {});
                    const external = Array.from(new Set([...ALWAYS_EXTERNAL, ...peerDependencies]));
                    // Step 1: Compile TypeScript to CJS
                    qcobjects_1.logger.info("[build:frontend-component] Compiling TypeScript...");
                    const program = ts.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: parsedCommandLine.options,
                    });
                    const emitResult = program.emit();
                    const allDiagnostics = ts.getPreEmitDiagnostics(program).concat(emitResult.diagnostics);
                    allDiagnostics.forEach((diagnostic) => {
                        if (diagnostic.file && diagnostic.start) {
                            const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
                            qcobjects_1.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
                        }
                        else {
                            qcobjects_1.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
                        }
                    });
                    if (emitResult.emitSkipped) {
                        qcobjects_1.logger.error("[build:frontend-component] TypeScript compilation failed");
                        process.exit(1);
                    }
                    qcobjects_1.logger.info("[build:frontend-component] TypeScript compilation completed");
                    // Step 2: Bundle with esbuild for CJS, ESM, and browser
                    qcobjects_1.logger.info("[build:frontend-component] Bundling with esbuild...");
                    const esbuild = require("esbuild");
                    const baseSettings = {
                        entryPoints: [entryPoint],
                        bundle: true,
                        format: "cjs",
                        target: ["esnext", "node22"],
                        tsconfig: configPath,
                        globalName: "global",
                        minify: false,
                        keepNames: true,
                        sourcemap: true,
                        splitting: false,
                        external,
                        plugins: [],
                    };
                    const cjsSettings = { ...baseSettings,
                        outdir: "public/cjs",
                        platform: "node",
                        outExtension: {
                            ".js": ".cjs"
                        },
                    };
                    const esmSettings = { ...baseSettings,
                        outdir: "public/esm",
                        format: "esm",
                        platform: "browser",
                        outExtension: {
                            ".js": ".mjs"
                        }, };
                    const browserSettings = { ...baseSettings,
                        outdir: "public/browser",
                        format: "iife",
                        platform: "browser",
                        outExtension: {
                            ".js": ".js"
                        },
                        globalName: options.globalName || DEFAULT_GLOBAL_NAME, };
                    await esbuild.build(cjsSettings);
                    await esbuild.build(esmSettings);
                    await esbuild.build(browserSettings);
                    qcobjects_1.logger.info(`[build:frontend-component] Bundling completed (externals: ${external.join(", ")})`);
                    // Step 3: Generate type declarations
                    qcobjects_1.logger.info("[build:frontend-component] Generating type declarations...");
                    const dtsConfig = {
                        ...parsedCommandLine.options,
                        declaration: true,
                        emitDeclarationOnly: true,
                        outDir: "public/types",
                        rootDir,
                    };
                    const dtsProgram = ts.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: dtsConfig,
                    });
                    const dtsResult = dtsProgram.emit();
                    const dtsDiagnostics = ts.getPreEmitDiagnostics(dtsProgram).concat(dtsResult.diagnostics);
                    dtsDiagnostics.forEach((diagnostic) => {
                        if (diagnostic.file && diagnostic.start) {
                            const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
                            qcobjects_1.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
                        }
                        else {
                            qcobjects_1.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
                        }
                    });
                    if (dtsResult.emitSkipped) {
                        qcobjects_1.logger.warn("[build:frontend-component] Type declaration generation had errors");
                    }
                    else {
                        qcobjects_1.logger.info("[build:frontend-component] Type declarations generated");
                    }
                    // Step 4: Copy static assets (css, images, templates) shipped with the component
                    const assetsSource = options.assets
                        ? node_path_1.default.resolve(packageRoot, options.assets)
                        : node_path_1.default.resolve(packageRoot, rootDir, "assets");
                    const assetsDestination = node_path_1.default.resolve(packageRoot, "public/assets");
                    let assetsCopied = 0;
                    if (node_fs_1.default.existsSync(assetsSource)) {
                        qcobjects_1.logger.info(`[build:frontend-component] Copying assets from ${assetsSource}...`);
                        const copiedFiles = await copyDirectory(assetsSource, assetsDestination);
                        assetsCopied = copiedFiles.length;
                        qcobjects_1.logger.info(`[build:frontend-component] ${assetsCopied} asset file(s) copied to public/assets`);
                    }
                    else {
                        qcobjects_1.logger.info(`[build:frontend-component] No assets directory found at ${assetsSource}, skipping asset copy`);
                    }
                    // Step 5: Optionally align package.json with the built entry points
                    const packageName = packageJson.name || "your-component-package";
                    if (options.writeExports) {
                        qcobjects_1.logger.info("[build:frontend-component] Updating package.json exports map...");
                        const existingExports = packageJson.exports || {};
                        const updatedExports = {
                            ...existingExports,
                            ".": {
                                types: "./public/types/index.d.ts",
                                import: "./public/esm/index.mjs",
                                require: "./public/cjs/index.cjs"
                            },
                            "./package.json": "./package.json"
                        };
                        if (assetsCopied > 0) {
                            updatedExports["./assets/*"] = "./public/assets/*";
                        }
                        packageJson.exports = updatedExports;
                        packageJson.main = "public/cjs/index.cjs";
                        packageJson.module = "public/esm/index.mjs";
                        packageJson.types = "public/types/index.d.ts";
                        if (packageJson.browser) {
                            qcobjects_1.logger.warn("[build:frontend-component] Removing the \"browser\" field: an IIFE global is not importable by bundlers, use the \"exports\" map instead");
                            delete packageJson.browser;
                        }
                        await promises_1.default.writeFile(node_path_1.default.resolve(packageRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
                        qcobjects_1.logger.info("[build:frontend-component] package.json exports map updated");
                    }
                    qcobjects_1.logger.info("[build:frontend-component] Build completed successfully");
                    qcobjects_1.logger.info("[build:frontend-component] Import it in your app with:");
                    qcobjects_1.logger.info(`  import ${packageName} from "${packageName}";`);
                    qcobjects_1.logger.info(`  import { MyComponent } from "${packageName}";`);
                    qcobjects_1.logger.info("[build:frontend-component] Remember: \"qcobjects\" stays a peer dependency, the app bundles it.");
                }
                catch (e) {
                    qcobjects_1.logger.error(`[build:frontend-component] Build failed: ${e.message}`);
                    process.exit(1);
                }
            }
        };
        const commandHandler = this;
        qcobjects_1.logger.debug("Loading command build:frontend-component...");
        // Register commands
        switchCommander.program.command("build:frontend-component <configFile>")
            .allowExcessArguments(false)
            .option("-a, --assets <dir>", "Directory with static assets to copy into the package output")
            .option("-g, --global-name <name>", "Global name of the browser (IIFE) bundle", DEFAULT_GLOBAL_NAME)
            .option("-w, --write-exports", "Update the package.json exports map to point at the built entry points")
            .description("Builds a QCObjects frontend component package (types + CJS + ESM + browser + assets)")
            .action(function (configFile, commandOptions) {
            void commandHandler.choiceOption.build_frontend_component.call(commandHandler, configFile, {
                assets: commandOptions?.assets,
                globalName: commandOptions?.globalName,
                writeExports: !!commandOptions?.writeExports
            });
        });
        // Add alias
        switchCommander.program.command("build:fc <configFile>")
            .allowExcessArguments(false)
            .option("-a, --assets <dir>", "Directory with static assets to copy into the package output")
            .option("-g, --global-name <name>", "Global name of the browser (IIFE) bundle", DEFAULT_GLOBAL_NAME)
            .option("-w, --write-exports", "Update the package.json exports map to point at the built entry points")
            .description("Alias for build:frontend-component - Builds a QCObjects frontend component package")
            .action(function (configFile, commandOptions) {
            void commandHandler.choiceOption.build_frontend_component.call(commandHandler, configFile, {
                assets: commandOptions?.assets,
                globalName: commandOptions?.globalName,
                writeExports: !!commandOptions?.writeExports
            });
        });
        qcobjects_1.logger.debug("Loading command build:frontend-component... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.build.frontend-component", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-build-frontend-component.js.map