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
  var import_esbuild = __toESM(require("esbuild"));
  var import_typescript = __toESM(require("typescript"));
  var import_qcobjects = require("qcobjects");
  var import_typescript_diagnostics = require("./typescript-diagnostics");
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
            const parsedCommandLine = import_typescript.default.getParsedCommandLineOfConfigFile(configPath, {}, {
              ...import_typescript.default.sys,
              onUnRecoverableConfigFileDiagnostic: /* @__PURE__ */ __name((diagnostic) => {
                import_qcobjects.logger.warn(import_typescript.default.formatDiagnostic(diagnostic, {
                  getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
                  getCurrentDirectory: /* @__PURE__ */ __name(() => import_typescript.default.sys.getCurrentDirectory(), "getCurrentDirectory"),
                  getNewLine: /* @__PURE__ */ __name(() => import_typescript.default.sys.newLine, "getNewLine")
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
            const program = import_typescript.default.createProgram({
              rootNames: parsedCommandLine.fileNames,
              options: parsedCommandLine.options
            });
            const emitResult = program.emit();
            const allDiagnostics = (0, import_typescript_diagnostics.collectTypeScriptDiagnostics)(program, emitResult, parsedCommandLine.errors);
            (0, import_typescript_diagnostics.reportTypeScriptDiagnostics)(
              allDiagnostics,
              (message) => import_qcobjects.logger.error(message),
              (message) => import_qcobjects.logger.warn(message)
            );
            if ((0, import_typescript_diagnostics.hasTypeScriptErrors)(allDiagnostics, emitResult.emitSkipped)) {
              import_qcobjects.logger.error("[build:frontend-service] TypeScript compilation failed");
              process.exit(1);
            }
            import_qcobjects.logger.info("[build:frontend-service] TypeScript compilation completed");
            import_qcobjects.logger.info("[build:frontend-service] Bundling with esbuild...");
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
            await import_esbuild.default.build(cjsSettings);
            await import_esbuild.default.build(esmSettings);
            await import_esbuild.default.build(browserSettings);
            import_qcobjects.logger.info("[build:frontend-service] Bundling completed");
            import_qcobjects.logger.info("[build:frontend-service] Generating type declarations...");
            const dtsConfig = {
              ...parsedCommandLine.options,
              declaration: true,
              emitDeclarationOnly: true,
              outDir: "public/types",
              rootDir
            };
            const dtsProgram = import_typescript.default.createProgram({
              rootNames: parsedCommandLine.fileNames,
              options: dtsConfig
            });
            const dtsResult = dtsProgram.emit();
            const dtsDiagnostics = (0, import_typescript_diagnostics.collectTypeScriptDiagnostics)(dtsProgram, dtsResult);
            (0, import_typescript_diagnostics.reportTypeScriptDiagnostics)(
              dtsDiagnostics,
              (message) => import_qcobjects.logger.error(message),
              (message) => import_qcobjects.logger.warn(message)
            );
            if ((0, import_typescript_diagnostics.hasTypeScriptErrors)(dtsDiagnostics, dtsResult.emitSkipped)) {
              import_qcobjects.logger.error("[build:frontend-service] Type declaration generation failed");
              process.exit(1);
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
        return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });
      switchCommander.program.command("build:fs <configFile>").allowExcessArguments(false).description("Alias for build:frontend-service - Builds a QCObjects frontend service package").action(function(configFile) {
        return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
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
