// qcobjects: esm cjs compatibility
import { createRequire as __createRequire } from "node:module";

const require = __createRequire(import.meta.url);
let exports = {};
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "node:path";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import { Package, InheritClass, logger } from "qcobjects";
const DEFAULT_GLOBAL_NAME = "QCObjectsComponent";
const ALWAYS_EXTERNAL = ["qcobjects", "qcobjects-sdk"];
const readPackageJson = /* @__PURE__ */ __name((packageRoot) => {
  const packagePath = path.resolve(packageRoot, "package.json");
  if (!fsSync.existsSync(packagePath)) {
    return {};
  }
  try {
    return JSON.parse(fsSync.readFileSync(packagePath, "utf8"));
  } catch (e) {
    logger.warn(`[build:frontend-component] Could not read package.json: ${e.message}`);
    return {};
  }
}, "readPackageJson");
const copyDirectory = /* @__PURE__ */ __name(async (source, destination) => {
  const copied = [];
  const entries = await fs.readdir(source, { withFileTypes: true });
  await fs.mkdir(destination, { recursive: true });
  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      const nested = await copyDirectory(sourcePath, destinationPath);
      copied.push(...nested);
    } else {
      await fs.copyFile(sourcePath, destinationPath);
      copied.push(destinationPath);
    }
  }
  return copied;
}, "copyDirectory");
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
      async build_frontend_component(configFile, options = {}) {
        try {
          const packageRoot = process.cwd();
          logger.info(`[build:frontend-component] Building frontend component package with config: ${configFile}...`);
          const configPath = path.resolve(packageRoot, configFile);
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
            logger.warn("[build:frontend-component] Failed to parse tsconfig file");
            process.exit(1);
          }
          const rootDir = parsedCommandLine.options.rootDir || "src";
          const entryPoint = parsedCommandLine.fileNames.find((f) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
          if (!entryPoint) {
            logger.warn("[build:frontend-component] No entry point found in tsconfig");
            process.exit(1);
          }
          const packageJson = readPackageJson(packageRoot);
          const peerDependencies = Object.keys(packageJson.peerDependencies || {});
          const external = Array.from(/* @__PURE__ */ new Set([...ALWAYS_EXTERNAL, ...peerDependencies]));
          logger.info("[build:frontend-component] Compiling TypeScript...");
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
            logger.error("[build:frontend-component] TypeScript compilation failed");
            process.exit(1);
          }
          logger.info("[build:frontend-component] TypeScript compilation completed");
          logger.info("[build:frontend-component] Bundling with esbuild...");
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
          logger.info(`[build:frontend-component] Bundling completed (externals: ${external.join(", ")})`);
          logger.info("[build:frontend-component] Generating type declarations...");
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
            logger.warn("[build:frontend-component] Type declaration generation had errors");
          } else {
            logger.info("[build:frontend-component] Type declarations generated");
          }
          const assetsSource = options.assets ? path.resolve(packageRoot, options.assets) : path.resolve(packageRoot, rootDir, "assets");
          const assetsDestination = path.resolve(packageRoot, "public/assets");
          let assetsCopied = 0;
          if (fsSync.existsSync(assetsSource)) {
            logger.info(`[build:frontend-component] Copying assets from ${assetsSource}...`);
            const copiedFiles = await copyDirectory(assetsSource, assetsDestination);
            assetsCopied = copiedFiles.length;
            logger.info(`[build:frontend-component] ${assetsCopied} asset file(s) copied to public/assets`);
          } else {
            logger.info(`[build:frontend-component] No assets directory found at ${assetsSource}, skipping asset copy`);
          }
          const packageName = packageJson.name || "your-component-package";
          if (options.writeExports) {
            logger.info("[build:frontend-component] Updating package.json exports map...");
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
              logger.warn('[build:frontend-component] Removing the "browser" field: an IIFE global is not importable by bundlers, use the "exports" map instead');
              delete packageJson.browser;
            }
            await fs.writeFile(path.resolve(packageRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}
`, "utf8");
            logger.info("[build:frontend-component] package.json exports map updated");
          }
          logger.info("[build:frontend-component] Build completed successfully");
          logger.info("[build:frontend-component] Import it in your app with:");
          logger.info(`  import ${packageName} from "${packageName}";`);
          logger.info(`  import { MyComponent } from "${packageName}";`);
          logger.info('[build:frontend-component] Remember: "qcobjects" stays a peer dependency, the app bundles it.');
        } catch (e) {
          logger.error(`[build:frontend-component] Build failed: ${e.message}`);
          process.exit(1);
        }
      }
    };
    const commandHandler = this;
    logger.debug("Loading command build:frontend-component...");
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
    logger.debug("Loading command build:frontend-component... DONE.");
  }
}
Package("com.qcobjects.cli.commands.build.frontend-component", [
  CommandHandler
]);
export {
  CommandHandler
};
//# sourceMappingURL=cli-commands-build-frontend-component.mjs.map
