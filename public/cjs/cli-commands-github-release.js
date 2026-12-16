/* eslint-disable @typescript-eslint/no-explicit-any */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const qcobjects_1 = require("qcobjects");
const github_release_1 = require("./github-release");
const execute = async (tag) => {
    try {
        const url = await (0, github_release_1.runGithubRelease)({ tag });
        console.log(`[github:release] Release metadata synchronized: ${url}`);
    }
    catch (error) {
        console.error(`[github:release] ${error?.message ?? error}`);
        process.exitCode = 1;
    }
};
class CommandHandler extends qcobjects_1.InheritClass {
    choiceOption;
    constructor({ switchCommander }) {
        super({ switchCommander });
        this.choiceOption = {
            github_release: (tag) => execute(tag)
        };
        const commandHandler = this;
        qcobjects_1.logger.debug("Loading command github:release...");
        switchCommander.program.command("github:release [tag]")
            .allowExcessArguments(false)
            .description("Synchronizes a GitHub Release with an annotated tag and its npm provenance")
            .action((tag) => commandHandler.choiceOption.github_release(tag));
        qcobjects_1.logger.debug("Loading command github:release... DONE.");
    }
}
exports.CommandHandler = CommandHandler;
(0, qcobjects_1.Package)("com.qcobjects.cli.commands.github.release", [
    CommandHandler
]);
//# sourceMappingURL=cli-commands-github-release.js.map