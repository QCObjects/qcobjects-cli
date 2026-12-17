/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable no-redeclare */
"use strict";

import path from "node:path";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import { execSync } from "node:child_process";
import esbuild, { BuildOptions } from "esbuild";
import ts from "typescript";
import { Package, InheritClass, logger } from "qcobjects";
import {
  collectTypeScriptDiagnostics,
  hasTypeScriptErrors,
  reportTypeScriptDiagnostics
} from "./typescript-diagnostics";

export class CommandHandler extends InheritClass {
  choiceOption: {
    [x: string]: any;
    build_frontend_service: (configFile: string) => void | Promise<void>;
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
          const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: (diagnostic: ts.Diagnostic) => {
              logger.warn(ts.formatDiagnostic(diagnostic, {
                getCanonicalFileName: (fileName: string) => fileName,
                getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
                getNewLine: () => ts.sys.newLine,
              }));
              process.exit(1);
            }
          });

          if (!parsedCommandLine) {
            logger.warn("Failed to parse tsconfig file");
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
          const allDiagnostics = collectTypeScriptDiagnostics(program, emitResult, parsedCommandLine.errors);
          reportTypeScriptDiagnostics(
            allDiagnostics,
            message => logger.error(message),
            message => logger.warn(message)
          );

          if (hasTypeScriptErrors(allDiagnostics, emitResult.emitSkipped)) {
            logger.error("[build:frontend-service] TypeScript compilation failed");
            process.exit(1);
          }

          logger.info("[build:frontend-service] TypeScript compilation completed");

          // Step 2: Bundle with esbuild for CJS, ESM, and browser
          logger.info("[build:frontend-service] Bundling with esbuild...");

          // Find entry point - look for src/index.ts or main entry in tsconfig
          const entryPoint = parsedCommandLine.fileNames.find((f: string) => f.endsWith("index.ts")) || parsedCommandLine.fileNames[0];
          if (!entryPoint) {
            logger.warn("No entry point found in tsconfig");
            process.exit(1);
          }

          const baseSettings: BuildOptions = {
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

          const cjsSettings: BuildOptions = { ...baseSettings,
            outdir: "public/cjs",
            platform: "node",
            outExtension: {
              ".js": ".cjs"
            },
          };

          const esmSettings: BuildOptions = { ...baseSettings,
            outdir: "public/esm",
            format: "esm" as const,
            platform: "browser",
            outExtension: {
              ".js": ".mjs"
            },
          };

          const browserSettings: BuildOptions = { ...baseSettings,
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
          const dtsDiagnostics = collectTypeScriptDiagnostics(dtsProgram, dtsResult);
          reportTypeScriptDiagnostics(
            dtsDiagnostics,
            message => logger.error(message),
            message => logger.warn(message)
          );

          if (hasTypeScriptErrors(dtsDiagnostics, dtsResult.emitSkipped)) {
            logger.error("[build:frontend-service] Type declaration generation failed");
            process.exit(1);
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
        return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });

    // Add alias
    switchCommander.program.command("build:fs <configFile>")
      .allowExcessArguments(false)
      .description("Alias for build:frontend-service - Builds a QCObjects frontend service package")
      .action(function (configFile: string) {
        return commandHandler.choiceOption.build_frontend_service.call(commandHandler, configFile);
      });

    logger.debug("Loading command build:frontend-service... DONE.");
  }
}

Package("com.qcobjects.cli.commands.build.frontend-service", [
  CommandHandler
]);
