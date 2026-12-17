/**
 * QCObjects Framework CLI
 * ________________
 *
 * Author: Jean Machuca <correojean@gmail.com>
 *
 * Cross Browser Javascript Framework for MVC Patterns
 * QCObjects is licensed under the MIT License
 * [LICENSE] (https://github.com/QCObjects/qcobjects-cli/blob/main/LICENSE.txt)
 *
 * Copyright (C) 2015 Jean Machuca,<correojean@gmail.com>
 *
 * Everyone is permitted to copy and distribute verbatim copies of this
 * license document, but changing it is not allowed.
*/
/*eslint no-unused-vars: "off"*/
/*eslint no-redeclare: "off"*/
/*eslint no-empty: "off"*/
/*eslint strict: "off"*/
/*eslint no-mixed-operators: "off"*/
/*eslint no-undef: "off"*/
"use strict";
import path from "node:path";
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
    build_typescript: (configFile: string) => void;
  };

  constructor({
    switchCommander
  }: { switchCommander: any }) {
    super({ switchCommander });
    this.choiceOption = {
      build_typescript(configFile) {
        try {
          logger.info(`[build:typescript] Building TypeScript with config file: ${configFile}...`);
          
          // Resolve the path to the tsconfig file
          const configPath = path.resolve(process.cwd(), configFile);

          // Parse the tsconfig file
          const parsedCommandLine = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: diagnostic => {
              logger.warn(ts.formatDiagnostic(diagnostic, {
                getCanonicalFileName: (fileName) => fileName,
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

          // Create a program with the parsed settings
          const program = ts.createProgram({
            rootNames: parsedCommandLine.fileNames,
            options: parsedCommandLine.options,
          });

          // Emit the compiled files
          const emitResult = program.emit();

          // Report diagnostics with their real severity, including config errors.
          const allDiagnostics = collectTypeScriptDiagnostics(program, emitResult, parsedCommandLine.errors);
          reportTypeScriptDiagnostics(
            allDiagnostics,
            message => logger.error(message),
            message => logger.warn(message)
          );

          // Check if any files were emitted
          const emittedFiles = emitResult.emittedFiles || [];
          if (emittedFiles.length > 0) {
            logger.info("Emitted files:");
            emittedFiles.forEach(file => logger.info(file));
          }

          // Exit with an appropriate code
          const exitCode = hasTypeScriptErrors(allDiagnostics, emitResult.emitSkipped) ? 1 : 0;
          logger.info(`Process completed with code '${exitCode}'.`);
          if (exitCode !== 0) {
            process.exit(exitCode);
          }
        } catch (e: any) {
          logger.warn(`Something went wrong trying to build TypeScript: ${e.message}`);
          process.exit(1);
        }
      }
    };

    const commandHandler = this;
    logger.debug("Loading command build:typescript...");

    // Register both commands
    const buildCommand = switchCommander.program.command("build:typescript <configFile>")
      .allowExcessArguments(false)
      .description("Builds TypeScript files using the specified config file")
      .action(function (configFile: string) {
        commandHandler.choiceOption.build_typescript.call(commandHandler, configFile);
      });

    // Add alias
    switchCommander.program.command("build:ts <configFile>")
      .allowExcessArguments(false)
      .description("Alias for build:typescript - Builds TypeScript files using the specified config file")
      .action(function (configFile: string) {
        commandHandler.choiceOption.build_typescript.call(commandHandler, configFile);
      });

    logger.debug("Loading command build:typescript... DONE.");
  }
}

Package("com.qcobjects.cli.commands.build.typescript", [
  CommandHandler
]); 