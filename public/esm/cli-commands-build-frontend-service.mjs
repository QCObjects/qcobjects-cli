var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "node:path";
import esbuild from "esbuild";
import ts from "typescript";
import { Package, InheritClass, logger } from "qcobjects";
import {
  collectTypeScriptDiagnostics,
  hasTypeScriptErrors,
  reportTypeScriptDiagnostics
} from "./typescript-diagnostics.mjs";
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
          const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: /* @__PURE__ */ __name((diagnostic) => {
              logger.warn(ts.formatDiagnostic(diagnostic, {
                getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
                getCurrentDirectory: /* @__PURE__ */ __name(() => ts.sys.getCurrentDirectory(), "getCurrentDirectory"),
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
          const allDiagnostics = collectTypeScriptDiagnostics(program, emitResult, parsedCommandLine.errors);
          reportTypeScriptDiagnostics(
            allDiagnostics,
            (message) => logger.error(message),
            (message) => logger.warn(message)
          );
          if (hasTypeScriptErrors(allDiagnostics, emitResult.emitSkipped)) {
            logger.error("[build:frontend-service] TypeScript compilation failed");
            process.exit(1);
          }
          logger.info("[build:frontend-service] TypeScript compilation completed");
          logger.info("[build:frontend-service] Bundling with esbuild...");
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
          const dtsDiagnostics = collectTypeScriptDiagnostics(dtsProgram, dtsResult);
          reportTypeScriptDiagnostics(
            dtsDiagnostics,
            (message) => logger.error(message),
            (message) => logger.warn(message)
          );
          if (hasTypeScriptErrors(dtsDiagnostics, dtsResult.emitSkipped)) {
            logger.error("[build:frontend-service] Type declaration generation failed");
            process.exit(1);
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
      return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
    });
    switchCommander.program.command("build:fs <configFile>").allowExcessArguments(false).description("Alias for build:frontend-service - Builds a QCObjects frontend service package").action(function(configFile) {
      return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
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
