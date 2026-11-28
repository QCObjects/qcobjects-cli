/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable no-redeclare */
"use strict";

import path from "node:path";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import { execSync } from "node:child_process";
import { Package, InheritClass, logger } from "qcobjects";

export class CommandHandler extends InheritClass {
  choiceOption: {
    [x: string]: any;
    build_frontend_service: (configFile: string) => void;
  };

  constructor({
    switchCommander
  }: { switchCommander: any }) {
    super({ switchCommander });
    this.choiceOption = {
      async build_frontend_service(configFile) {
        try {
          logger.info(`[build:frontend-service] Building frontend service with config: ${configFile}...`);

          // Resolve the path to the tsconfig file
          const configPath = path.resolve(process.cwd(), configFile);

          // Parse the tsconfig file
          const ts = require("typescript");
          const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: diagnostic => {
              logger.warn(ts.formatDiagnostic(diagnostic, {
                getCanonicalFileName: (fileName: string) => fileName,
                getCurrentDirectory: ts.sys.getCurrentDirectory,
                getNewLine: () => ts.sys.newLine,
              }));
              process.exit(1);
            }
          });

          if (!parsedCommandLine) {
            logger.warn('Failed to parse tsconfig file');
            process.exit(1);
          }

          const outDir = parsedCommandLine.options.outDir || "public/cjs";
          const rootDir = parsedCommandLine.options.rootDir || "src";

          // Step 1: Compile TypeScript to CJS
          logger.info("[build:frontend-service] Compiling TypeScript...");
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
              logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
            } else {
              logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
            }
          });

          if (emitResult.emitSkipped) {
            logger.error("[build:frontend-service] TypeScript compilation failed");
            process.exit(1);
          }

          logger.info("[build:frontend-service] TypeScript compilation completed");

          // Step 2: Bundle with esbuild for CJS, ESM, and browser
          logger.info("[build:frontend-service] Bundling with esbuild...");

          const esbuild = require("esbuild");

          // Find entry point - look for src/index.ts or main entry in tsconfig
          const entryPoint = parsedCommandLine.fileNames.find(f => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
          if (!entryPoint) {
            logger.warn("No entry point found in tsconfig");
            process.exit(1);
          }

          const baseSettings = {
            entryPoints: [entryPoint],
            bundle: true,
            format: "cjs" as const,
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
            format: "esm" as const,
            platform: "browser",
            outExtension: {
              ".js": ".mjs"
            },
          };

          const browserSettings = { ...baseSettings,
            outdir: "public/browser",
            format: "iife" as const,
            platform: "browser",
            outExtension: {
              ".js": ".js"
            },
            globalName: "QCObjectsService",
          };

          await esbuild.build(cjsSettings);
          await esbuild.build(esmSettings);
          await esbuild.build(browserSettings);

          logger.info("[build:frontend-service] Bundling completed");

          // Step 3: Generate type declarations
          logger.info("[build:frontend-service] Generating type declarations...");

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
              logger.warn(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
            } else {
              logger.warn(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
            }
          });

          if (dtsResult.emitSkipped) {
            logger.warn("[build:frontend-service] Type declaration generation had errors");
          } else {
            logger.info("[build:frontend-service] Type declarations generated");
          }

          logger.info("[build:frontend-service] Build completed successfully");
        } catch (e: any) {
          logger.error(`[build:frontend-service] Build failed: ${e.message}`);
          process.exit(1);
        }
      }
    };

    const commandHandler = this;
    logger.debug("Loading command build:frontend-service...");

    // Register commands
    switchCommander.program.command("build:frontend-service <configFile>")
      .allowExcessArguments(false)
      .description("Builds a QCObjects frontend service package (types + CJS + ESM + browser)")
      .action(function (configFile: string) {
        commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });

    // Add alias
    switchCommander.program.command("build:fs <configFile>")
      .allowExcessArguments(false)
      .description("Alias for build:frontend-service - Builds a QCObjects frontend service package")
      .action(function (configFile: string) {
        commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });

    logger.debug("Loading command build:frontend-service... DONE.");
  }
}

Package("com.qcobjects.cli.commands.build.frontend-service", [
  CommandHandler
]);
