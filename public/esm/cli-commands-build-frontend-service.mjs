// qcobjects: esm cjs compatibility
import { createRequire as __createRequire } from "node:module";

const require = __createRequire(import.meta.url);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "node:path";
import { Package, InheritClass, logger } from "qcobjects";
class CommandHandler extends InheritClass {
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
          logger.info(`[build:frontend-service] Building frontend service with config: ${configFile}...`);
          const configPath = path.resolve(process.cwd(), configFile);
          const ts = require("typescript");
          const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: /* @__PURE__ */ __name((diagnostic) => {
              logger.warn(ts.formatDiagnostic(diagnostic, {
                getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
                getCurrentDirectory: ts.sys.getCurrentDirectory,
                getNewLine: /* @__PURE__ */ __name(() => ts.sys.newLine, "getNewLine")
              }));
              process.exit(1);
            }, "onUnRecoverableConfigFileDiagnostic")
          });
          if (!parsedCommandLine) {
            logger.warn("Failed to parse tsconfig file");
            process.exit(1);
          }
          const outDir = parsedCommandLine.options.outDir || "public/cjs";
          const rootDir = parsedCommandLine.options.rootDir || "src";
          logger.info("[build:frontend-service] Compiling TypeScript...");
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
              logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
            } else {
              logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
            }
          });
          if (emitResult.emitSkipped) {
            logger.error("[build:frontend-service] TypeScript compilation failed");
            process.exit(1);
          }
          logger.info("[build:frontend-service] TypeScript compilation completed");
          logger.info("[build:frontend-service] Bundling with esbuild...");
          const esbuild = require("esbuild");
          const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
          if (!entryPoint) {
            logger.warn("No entry point found in tsconfig");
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
          logger.info("[build:frontend-service] Bundling completed");
          logger.info("[build:frontend-service] Generating type declarations...");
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
              logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
            } else {
              logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
            }
          });
          if (dtsResult.emitSkipped) {
            logger.warn("[build:frontend-service] Type declaration generation had errors");
          } else {
            logger.info("[build:frontend-service] Type declarations generated");
          }
          logger.info("[build:frontend-service] Build completed successfully");
        } catch (e) {
          logger.error(`[build:frontend-service] Build failed: ${e.message}`);
          process.exit(1);
        }
      }
    };
    const commandHandler = this;
    logger.debug("Loading command build:frontend-service...");
    switchCommander.program.command("build:frontend-service <configFile>").allowExcessArguments(false).description("Builds a QCObjects frontend service package (types + CJS + ESM + browser)").action(function(configFile) {
      commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
    });
    switchCommander.program.command("build:fs <configFile>").allowExcessArguments(false).description("Alias for build:frontend-service - Builds a QCObjects frontend service package").action(function(configFile) {
      commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
    });
    logger.debug("Loading command build:frontend-service... DONE.");
  }
}
Package("com.qcobjects.cli.commands.build.frontend-service", [
  CommandHandler
]);
export {
  CommandHandler
};
//# sourceMappingURL=cli-commands-build-frontend-service.mjs.map
