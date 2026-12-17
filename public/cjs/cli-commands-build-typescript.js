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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const node_path_1 = __importDefault(require("node:path"));
const typescript_1 = __importDefault(require("typescript"));
const qcobjects_1 = require("qcobjects");
const typescript_diagnostics_1 = require("./typescript-diagnostics");
class CommandHandler extends qcobjects_1.InheritClass {
    choiceOption;
    constructor({ switchCommander }) {
        super({ switchCommander });
        this.choiceOption = {
            build_typescript(configFile) {
                try {
                    qcobjects_1.logger.info(`[build:typescript] Building TypeScript with config file: ${configFile}...`);
                    // Resolve the path to the tsconfig file
                    const configPath = node_path_1.default.resolve(process.cwd(), configFile);
                    // Parse the tsconfig file
                    const parsedCommandLine = typescript_1.default.getParsedCommandLineOfConfigFile(configPath, {}, {
                        ...typescript_1.default.sys,
                        onUnRecoverableConfigFileDiagnostic: diagnostic => {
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
                    // Create a program with the parsed settings
                    const program = typescript_1.default.createProgram({
                        rootNames: parsedCommandLine.fileNames,
                        options: parsedCommandLine.options,
                    });
                    // Emit the compiled files
                    const emitResult = program.emit();
                    // Report diagnostics with their real severity, including config errors.
                    const allDiagnostics = (0, typescript_diagnostics_1.collectTypeScriptDiagnostics)(program, emitResult, parsedCommandLine.errors);
                    (0, typescript_diagnostics_1.reportTypeScriptDiagnostics)(allDiagnostics, message => qcobjects_1.logger.error(message), message => qcobjects_1.logger.warn(message));
                    // Check if any files were emitted
                    const emittedFiles = emitResult.emittedFiles || [];
                    if (emittedFiles.length > 0) {
                        qcobjects_1.logger.info("Emitted files:");
                        emittedFiles.forEach(file => qcobjects_1.logger.info(file));
                    }
                    // Exit with an appropriate code
                    const exitCode = (0, typescript_diagnostics_1.hasTypeScriptErrors)(allDiagnostics, emitResult.emitSkipped) ? 1 : 0;
                    qcobjects_1.logger.info(`Process completed with code '${exitCode}'.`);
                    if (exitCode !== 0) {
                        process.exit(exitCode);
                    }
                }
                catch (e) {
                    qcobjects_1.logger.warn(`Something went wrong trying to build TypeScript: ${e.message}`);
                    process.exit(1);
                }
            }
        };
        const commandHandler = this;
        qcobjects_1.logger.debug("Loading command build:typescript...");
        // Register both commands
        const buildCommand = switchCommander.program.command("build:typescript <configFile>")
            .allowExcessArguments(false)
            .description("Builds TypeScript files using the specified config file")
            .action(function (configFile) {
            commandHandler.choiceOption.build_typescript.call(commandHandler, configFile);
        });
        // Add alias
        switchCommander.program.command("build:ts <configFile>")
            .allowExcessArguments(false)
            .description("Alias for build:typescript - Builds TypeScript files using the specified config file")
            .action(function (configFile) {
            commandHandler.choiceOption.build_typescript.call(commandHandler, configFile);
        });
        qcobjects_1.logger.debug("Loading command build:typescript... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.build.typescript", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-build-typescript.js.map