/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable no-redeclare */
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const node_path_1 = __importDefault(require("node:path"));
const qcobjects_1 = require("qcobjects");
class CommandHandler extends qcobjects_1.InheritClass {
    choiceOption;
    constructor({ switchCommander }) {
        super({ switchCommander });
        this.choiceOption = {
            async build_frontend_service(configFile) {
                try {
                    qcobjects_1.logger.info(`[build:frontend-service] Building frontend service with config: ${configFile}...`);
                    // Resolve the path to the tsconfig file
                    const configPath = node_path_1.default.resolve(process.cwd(), configFile);
                    // Parse the tsconfig file
                    const ts = require("typescript");
                    const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
                        ...ts.sys,
                        onUnRecoverableConfigFileDiagnostic: diagnostic => {
                            qcobjects_1.logger.warn(ts.formatDiagnostic(diagnostic, {
                                getCanonicalFileName: (fileName) => fileName,
                                getCurrentDirectory: ts.sys.getCurrentDirectory,
                                getNewLine: () => ts.sys.newLine,
                            }));
                            process.exit(1);
                        }
                    });
                    if (!parsedCommandLine) {
                        qcobjects_1.logger.warn('Failed to parse tsconfig file');
                        process.exit(1);
                    }
                    const outDir = parsedCommandLine.options.outDir || "public/cjs";
                    const rootDir = parsedCommandLine.options.rootDir || "src";
                    // Step 1: Compile TypeScript to CJS
                    qcobjects_1.logger.info("[build:frontend-service] Compiling TypeScript...");
                    const program = ts.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: parsedCommandLine.options,
                    });
                    const emitResult = program.emit();
                    const allDiagnostics = ts.getPreEmitDiagnostics(program).concat(emitResult.diagnostics);
                    allDiagnostics.forEach(diagnostic => {
                        if (diagnostic.file && diagnostic.start) {
                            const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
                            qcobjects_1.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
                        }
                        else {
                            qcobjects_1.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
                        }
                    });
                    if (emitResult.emitSkipped) {
                        qcobjects_1.logger.error("[build:frontend-service] TypeScript compilation failed");
                        process.exit(1);
                    }
                    qcobjects_1.logger.info("[build:frontend-service] TypeScript compilation completed");
                    // Step 2: Bundle with esbuild for CJS, ESM, and browser
                    qcobjects_1.logger.info("[build:frontend-service] Bundling with esbuild...");
                    const esbuild = require("esbuild");
                    // Find entry point - look for src/index.ts or main entry in tsconfig
                    const entryPoint = parsedCommandLine.fileNames.find(f => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
                    if (!entryPoint) {
                        qcobjects_1.logger.warn("No entry point found in tsconfig");
                        process.exit(1);
                    }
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
                        external: ["qcobjects"],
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
                        globalName: "QCObjectsService", };
                    await esbuild.build(cjsSettings);
                    await esbuild.build(esmSettings);
                    await esbuild.build(browserSettings);
                    qcobjects_1.logger.info("[build:frontend-service] Bundling completed");
                    // Step 3: Generate type declarations
                    qcobjects_1.logger.info("[build:frontend-service] Generating type declarations...");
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
                    dtsDiagnostics.forEach(diagnostic => {
                        if (diagnostic.file && diagnostic.start) {
                            const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
                            qcobjects_1.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
                        }
                        else {
                            qcobjects_1.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
                        }
                    });
                    if (dtsResult.emitSkipped) {
                        qcobjects_1.logger.warn("[build:frontend-service] Type declaration generation had errors");
                    }
                    else {
                        qcobjects_1.logger.info("[build:frontend-service] Type declarations generated");
                    }
                    qcobjects_1.logger.info("[build:frontend-service] Build completed successfully");
                }
                catch (e) {
                    qcobjects_1.logger.error(`[build:frontend-service] Build failed: ${e.message}`);
                    process.exit(1);
                }
            }
        };
        const commandHandler = this;
        qcobjects_1.logger.debug("Loading command build:frontend-service...");
        // Register commands
        switchCommander.program.command("build:frontend-service <configFile>")
            .allowExcessArguments(false)
            .description("Builds a QCObjects frontend service package (types + CJS + ESM + browser)")
            .action(function (configFile) {
            commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
        });
        // Add alias
        switchCommander.program.command("build:fs <configFile>")
            .allowExcessArguments(false)
            .description("Alias for build:frontend-service - Builds a QCObjects frontend service package")
            .action(function (configFile) {
            commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
        });
        qcobjects_1.logger.debug("Loading command build:frontend-service... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.build.frontend-service", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-build-frontend-service.js.map