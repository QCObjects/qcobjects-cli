/* eslint-disable @typescript-eslint/no-explicit-any */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const qcobjects_1 = require("qcobjects");
const project_build_1 = require("./project-build");
const execute = async (kind) => {
    try {
        await (0, project_build_1.buildProject)(kind, process.cwd());
    }
    catch (error) {
        console.error(`[build:${kind}] Build failed: ${error?.message ?? error}`);
        process.exitCode = 1;
    }
};
class CommandHandler extends qcobjects_1.InheritClass {
    choiceOption;
    constructor({ switchCommander }) {
        super({ switchCommander });
        this.choiceOption = {
            build_core: () => execute("core"),
            build_sdk: () => execute("sdk"),
            build_pwa: () => execute("pwa")
        };
        const commandHandler = this;
        qcobjects_1.logger.debug("Loading centralized project build commands...");
        switchCommander.program.command("build:core")
            .allowExcessArguments(false)
            .description("Builds a QCObjects Core project from the current working directory")
            .action(() => commandHandler.choiceOption.build_core());
        switchCommander.program.command("build:sdk")
            .allowExcessArguments(false)
            .description("Builds a QCObjects SDK project from the current working directory")
            .action(() => commandHandler.choiceOption.build_sdk());
        switchCommander.program.command("build:pwa")
            .allowExcessArguments(false)
            .description("Builds a QCObjects PWA application from the current working directory")
            .action(() => commandHandler.choiceOption.build_pwa());
        qcobjects_1.logger.debug("Loading centralized project build commands... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.build.project", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-build-project.js.map