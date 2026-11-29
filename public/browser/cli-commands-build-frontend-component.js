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
  var cli_commands_build_frontend_component_exports = {};
  __export(cli_commands_build_frontend_component_exports, {
    CommandHandler: () => CommandHandler
  });
  var import_node_path = __toESM(require("node:path"));
  var import_promises = __toESM(require("node:fs/promises"));
  var import_node_fs = __toESM(require("node:fs"));
  var import_qcobjects = require("qcobjects");
  const DEFAULT_GLOBAL_NAME = "QCObjectsComponent";
  const ALWAYS_EXTERNAL = ["qcobjects", "qcobjects-sdk"];
  const readPackageJson = /* @__PURE__ */ __name((packageRoot) => {
    const packagePath = import_node_path.default.resolve(packageRoot, "package.json");
    if (!import_node_fs.default.existsSync(packagePath)) {
      return {};
    }
    try {
      return JSON.parse(import_node_fs.default.readFileSync(packagePath, "utf8"));
    } catch (e) {
      import_qcobjects.logger.warn(`[build:frontend-component] Could not read package.json: ${e.message}`);
      return {};
    }
  }, "readPackageJson");
  const copyDirectory = /* @__PURE__ */ __name(async (source, destination) => {
    const copied = [];
    const entries = await import_promises.default.readdir(source, { withFileTypes: true });
    await import_promises.default.mkdir(destination, { recursive: true });
    for (const entry of entries) {
      const sourcePath = import_node_path.default.join(source, entry.name);
      const destinationPath = import_node_path.default.join(destination, entry.name);
      if (entry.isDirectory()) {
        const nested = await copyDirectory(sourcePath, destinationPath);
        copied.push(...nested);
      } else {
        await import_promises.default.copyFile(sourcePath, destinationPath);
        copied.push(destinationPath);
      }
    }
    return copied;
  }, "copyDirectory");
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
        async build_frontend_component(configFile, options = {}) {
          try {
            const packageRoot = process.cwd();
            import_qcobjects.logger.info(`[build:frontend-component] Building frontend component package with config: ${configFile}...`);
            const configPath = import_node_path.default.resolve(packageRoot, configFile);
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
              import_qcobjects.logger.warn("[build:frontend-component] Failed to parse tsconfig file");
              process.exit(1);
            }
            const rootDir = parsedCommandLine.options.rootDir || "src";
            const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
            if (!entryPoint) {
              import_qcobjects.logger.warn("[build:frontend-component] No entry point found in tsconfig");
              process.exit(1);
            }
            const packageJson = readPackageJson(packageRoot);
            const peerDependencies = Object.keys(packageJson.peerDependencies || {});
            const external = Array.from(/* @__PURE__ */ new Set([...ALWAYS_EXTERNAL, ...peerDependencies]));
            import_qcobjects.logger.info("[build:frontend-component] Compiling TypeScript...");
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
              import_qcobjects.logger.error("[build:frontend-component] TypeScript compilation failed");
              process.exit(1);
            }
            import_qcobjects.logger.info("[build:frontend-component] TypeScript compilation completed");
            import_qcobjects.logger.info("[build:frontend-component] Bundling with esbuild...");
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
              globalName: options.globalName || DEFAULT_GLOBAL_NAME
            };
            await esbuild.build(cjsSettings);
            await esbuild.build(esmSettings);
            await esbuild.build(browserSettings);
            import_qcobjects.logger.info(`[build:frontend-component] Bundling completed (externals: ${external.join(", ")})`);
            import_qcobjects.logger.info("[build:frontend-component] Generating type declarations...");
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
              import_qcobjects.logger.warn("[build:frontend-component] Type declaration generation had errors");
            } else {
              import_qcobjects.logger.info("[build:frontend-component] Type declarations generated");
            }
            const assetsSource = options.assets ? import_node_path.default.resolve(packageRoot, options.assets) : import_node_path.default.resolve(packageRoot, rootDir, "assets");
            const assetsDestination = import_node_path.default.resolve(packageRoot, "public/assets");
            let assetsCopied = 0;
            if (import_node_fs.default.existsSync(assetsSource)) {
              import_qcobjects.logger.info(`[build:frontend-component] Copying assets from ${assetsSource}...`);
              const copiedFiles = await copyDirectory(assetsSource, assetsDestination);
              assetsCopied = copiedFiles.length;
              import_qcobjects.logger.info(`[build:frontend-component] ${assetsCopied} asset file(s) copied to public/assets`);
            } else {
              import_qcobjects.logger.info(`[build:frontend-component] No assets directory found at ${assetsSource}, skipping asset copy`);
            }
            const packageName = packageJson.name || "your-component-package";
            if (options.writeExports) {
              import_qcobjects.logger.info("[build:frontend-component] Updating package.json exports map...");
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
                import_qcobjects.logger.warn('[build:frontend-component] Removing the "browser" field: an IIFE global is not importable by bundlers, use the "exports" map instead');
                delete packageJson.browser;
              }
              await import_promises.default.writeFile(import_node_path.default.resolve(packageRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}
`, "utf8");
              import_qcobjects.logger.info("[build:frontend-component] package.json exports map updated");
            }
            import_qcobjects.logger.info("[build:frontend-component] Build completed successfully");
            import_qcobjects.logger.info("[build:frontend-component] Import it in your app with:");
            import_qcobjects.logger.info(`  import ${packageName} from "${packageName}";`);
            import_qcobjects.logger.info(`  import { MyComponent } from "${packageName}";`);
            import_qcobjects.logger.info('[build:frontend-component] Remember: "qcobjects" stays a peer dependency, the app bundles it.');
          } catch (e) {
            import_qcobjects.logger.error(`[build:frontend-component] Build failed: ${e.message}`);
            process.exit(1);
          }
        }
      };
      const commandHandler = this;
      import_qcobjects.logger.debug("Loading command build:frontend-component...");
      switchCommander.program.command("build:frontend-component <configFile>").allowExcessArguments(false).option("-a, --assets <dir>", "Directory with static assets to copy into the package output").option("-g, --global-name <name>", "Global name of the browser (IIFE) bundle", DEFAULT_GLOBAL_NAME).option("-w, --write-exports", "Update the package.json exports map to point at the built entry points").description("Builds a QCObjects frontend component package (types + CJS + ESM + browser + assets)").action(function(configFile, commandOptions) {
        void commandHandler.choiceOption.build_frontend_component.call(commandHandler, configFile, {
          assets: commandOptions?.assets,
          globalName: commandOptions?.globalName,
          writeExports: !!commandOptions?.writeExports
        });
      });
      switchCommander.program.command("build:fc <configFile>").allowExcessArguments(false).option("-a, --assets <dir>", "Directory with static assets to copy into the package output").option("-g, --global-name <name>", "Global name of the browser (IIFE) bundle", DEFAULT_GLOBAL_NAME).option("-w, --write-exports", "Update the package.json exports map to point at the built entry points").description("Alias for build:frontend-component - Builds a QCObjects frontend component package").action(function(configFile, commandOptions) {
        void commandHandler.choiceOption.build_frontend_component.call(commandHandler, configFile, {
          assets: commandOptions?.assets,
          globalName: commandOptions?.globalName,
          writeExports: !!commandOptions?.writeExports
        });
      });
      import_qcobjects.logger.debug("Loading command build:frontend-component... DONE.");
    }
  }
  (0, import_qcobjects.Package)("com.qcobjects.cli.commands.build.frontend-component", [
    CommandHandler
  ]);
  return __toCommonJS(cli_commands_build_frontend_component_exports);
})();
//# sourceMappingURL=cli-commands-build-frontend-component.js.map
