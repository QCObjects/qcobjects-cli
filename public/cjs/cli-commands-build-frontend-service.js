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
const esbuild_1 = __importDefault(require("esbuild"));
const typescript_1 = __importDefault(require("typescript"));
const qcobjects_1 = require("qcobjects");
const typescript_diagnostics_1 = require("./typescript-diagnostics");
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
                    const parsedCommandLine = typescript_1.default.getParsedCommandLineOfConfigFile(configPath, {}, {
                        ...typescript_1.default.sys,
                        onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
                            qcobjects_1.logger.warn(typescript_1.default.formatDiagnostic(diagnostic, {
                                getCanonicalFileName: (fileName) => fileName,
                                getCurrentDirectory: () => typescript_1.default.sys.getCurrentDirectory(),
                                getNewLine: () => typescript_1.default.sys.newLine,
                            }));
                            process.exit(1);
                        }
                    });
                    if (!parsedCommandLine) {
                        qcobjects_1.logger.warn("Failed to parse tsconfig file");
                        process.exit(1);
                    }
                    const outDir = parsedCommandLine.options.outDir || "public/cjs";
                    const rootDir = parsedCommandLine.options.rootDir || "src";
                    // Step 1: Compile TypeScript to CJS
                    qcobjects_1.logger.info("[build:frontend-service] Compiling TypeScript...");
                    const program = typescript_1.default.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: parsedCommandLine.options,
                    });
                    const emitResult = program.emit();
                    const allDiagnostics = (0, typescript_diagnostics_1.collectTypeScriptDiagnostics)(program, emitResult, parsedCommandLine.errors);
                    (0, typescript_diagnostics_1.reportTypeScriptDiagnostics)(allDiagnostics, message => qcobjects_1.logger.error(message), message => qcobjects_1.logger.warn(message));
                    if ((0, typescript_diagnostics_1.hasTypeScriptErrors)(allDiagnostics, emitResult.emitSkipped)) {
                        qcobjects_1.logger.error("[build:frontend-service] TypeScript compilation failed");
                        process.exit(1);
                    }
                    qcobjects_1.logger.info("[build:frontend-service] TypeScript compilation completed");
                    // Step 2: Bundle with esbuild for CJS, ESM, and browser
                    qcobjects_1.logger.info("[build:frontend-service] Bundling with esbuild...");
                    // Find entry point - look for src/index.ts or main entry in tsconfig
                    const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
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
                    await esbuild_1.default.build(cjsSettings);
                    await esbuild_1.default.build(esmSettings);
                    await esbuild_1.default.build(browserSettings);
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
                    const dtsProgram = typescript_1.default.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: dtsConfig,
                    });
                    const dtsResult = dtsProgram.emit();
                    const dtsDiagnostics = (0, typescript_diagnostics_1.collectTypeScriptDiagnostics)(dtsProgram, dtsResult);
                    (0, typescript_diagnostics_1.reportTypeScriptDiagnostics)(dtsDiagnostics, message => qcobjects_1.logger.error(message), message => qcobjects_1.logger.warn(message));
                    if ((0, typescript_diagnostics_1.hasTypeScriptErrors)(dtsDiagnostics, dtsResult.emitSkipped)) {
                        qcobjects_1.logger.error("[build:frontend-service] Type declaration generation failed");
                        process.exit(1);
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
            return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
        });
        // Add alias
        switchCommander.program.command("build:fs <configFile>")
            .allowExcessArguments(false)
            .description("Alias for build:frontend-service - Builds a QCObjects frontend service package")
            .action(function (configFile) {
            return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
        });
        qcobjects_1.logger.debug("Loading command build:frontend-service... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.build.frontend-service", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-build-frontend-service.js.map