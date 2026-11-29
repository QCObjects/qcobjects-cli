"use strict";
var global = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var cli_commands_build_frontend_service_exports = {};
  __export(cli_commands_build_frontend_service_exports, {
    CommandHandler: () => CommandHandler
  });
  var import_node_path = __toESM(require("node:path"));
  var import_qcobjects = require("qcobjects");
  class CommandHandler extends import_qcobjects.InheritClass {
    static {
      __name(this, "CommandHandler");
    }
    choiceOption;
    constructor({
      switchCommander
    }) {
      super({ switchCommander });
      this.choiceOption = {
        async build_frontend_service(configFile) {
          try {
            import_qcobjects.logger.info(`[build:frontend-service] Building frontend service with config: ${configFile}...`);
            const configPath = import_node_path.default.resolve(process.cwd(), configFile);
            const ts = require("typescript");
            const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
              ...ts.sys,
              onUnRecoverableConfigFileDiagnostic: /* @__PURE__ */ __name((diagnostic) => {
                import_qcobjects.logger.warn(ts.formatDiagnostic(diagnostic, {
                  getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
                  getCurrentDirectory: ts.sys.getCurrentDirectory,
                  getNewLine: /* @__PURE__ */ __name(() => ts.sys.newLine, "getNewLine")
                }));
                process.exit(1);
              }, "onUnRecoverableConfigFileDiagnostic")
            });
            if (!parsedCommandLine) {
              import_qcobjects.logger.warn("Failed to parse tsconfig file");
              process.exit(1);
            }
            const outDir = parsedCommandLine.options.outDir || "public/cjs";
            const rootDir = parsedCommandLine.options.rootDir || "src";
            import_qcobjects.logger.info("[build:frontend-service] Compiling TypeScript...");
            const program = ts.createProgram({
              rootNames: parsedCommandLine.fileNames,
              options: parsedCommandLine.options
            });
            const emitResult = program.emit();
            const allDiagnostics = ts.getPreEmitDiagnostics(program).concat(emitResult.diagnostics);
            allDiagnostics.forEach((diagnostic) => {
              if (diagnostic.file && diagnostic.start) {
                const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
                import_qcobjects.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
              } else {
                import_qcobjects.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
              }
            });
            if (emitResult.emitSkipped) {
              import_qcobjects.logger.error("[build:frontend-service] TypeScript compilation failed");
              process.exit(1);
            }
            import_qcobjects.logger.info("[build:frontend-service] TypeScript compilation completed");
            import_qcobjects.logger.info("[build:frontend-service] Bundling with esbuild...");
            const esbuild = require("esbuild");
            const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
            if (!entryPoint) {
              import_qcobjects.logger.warn("No entry point found in tsconfig");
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
              plugins: []
            };
            const cjsSettings = {
              ...baseSettings,
              outdir: "public/cjs",
              platform: "node",
              outExtension: {
                ".js": ".cjs"
              }
            };
            const esmSettings = {
              ...baseSettings,
              outdir: "public/esm",
              format: "esm",
              platform: "browser",
              outExtension: {
                ".js": ".mjs"
              }
            };
            const browserSettings = {
              ...baseSettings,
              outdir: "public/browser",
              format: "iife",
              platform: "browser",
              outExtension: {
                ".js": ".js"
              },
              globalName: "QCObjectsService"
            };
            await esbuild.build(cjsSettings);
            await esbuild.build(esmSettings);
            await esbuild.build(browserSettings);
            import_qcobjects.logger.info("[build:frontend-service] Bundling completed");
            import_qcobjects.logger.info("[build:frontend-service] Generating type declarations...");
            const dtsConfig = {
              ...parsedCommandLine.options,
              declaration: true,
              emitDeclarationOnly: true,
              outDir: "public/types",
              rootDir
            };
            const dtsProgram = ts.createProgram({
              rootNames: parsedCommandLine.fileNames,
              options: dtsConfig
            });
            const dtsResult = dtsProgram.emit();
            const dtsDiagnostics = ts.getPreEmitDiagnostics(dtsProgram).concat(dtsResult.diagnostics);
            dtsDiagnostics.forEach((diagnostic) => {
              if (diagnostic.file && diagnostic.start) {
                const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
                import_qcobjects.logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
              } else {
                import_qcobjects.logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
              }
            });
            if (dtsResult.emitSkipped) {
              import_qcobjects.logger.warn("[build:frontend-service] Type declaration generation had errors");
            } else {
              import_qcobjects.logger.info("[build:frontend-service] Type declarations generated");
            }
            import_qcobjects.logger.info("[build:frontend-service] Build completed successfully");
          } catch (e) {
            import_qcobjects.logger.error(`[build:frontend-service] Build failed: ${e.message}`);
            process.exit(1);
          }
        }
      };
      const commandHandler = this;
      import_qcobjects.logger.debug("Loading command build:frontend-service...");
      switchCommander.program.command("build:frontend-service <configFile>").allowExcessArguments(false).description("Builds a QCObjects frontend service package (types + CJS + ESM + browser)").action(function(configFile) {
        commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });
      switchCommander.program.command("build:fs <configFile>").allowExcessArguments(false).description("Alias for build:frontend-service - Builds a QCObjects frontend service package").action(function(configFile) {
        commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });
      import_qcobjects.logger.debug("Loading command build:frontend-service... DONE.");
    }
  }
  (0, import_qcobjects.Package)("com.qcobjects.cli.commands.build.frontend-service", [
    CommandHandler
  ]);
  return __toCommonJS(cli_commands_build_frontend_service_exports);
})();
//# sourceMappingURL=cli-commands-build-frontend-service.js.map
