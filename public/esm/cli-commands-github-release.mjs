var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Package, InheritClass, logger } from "qcobjects";
import { runGithubRelease } from "./github-release.mjs";
const execute = /* @__PURE__ */ __name(async (tag) => {
  try {
    const url = await runGithubRelease({ tag });
    console.log(`[github:release] Release metadata synchronized: ${url}`);
  } catch (error) {
    console.error(`[github:release] ${error?.message ?? error}`);
    process.exitCode = 1;
  }
}, "execute");
class CommandHandler extends InheritClass {
  static {
    __name(this, "CommandHandler");
  }
  choiceOption;
  constructor({ switchCommander }) {
    super({ switchCommander });
    this.choiceOption = {
      github_release: /* @__PURE__ */ __name((tag) => execute(tag), "github_release")
    };
    const commandHandler = this;
    logger.debug("Loading command github:release...");
    switchCommander.program.command("github:release [tag]").allowExcessArguments(false).description("Synchronizes a GitHub Release with an annotated tag and its npm provenance").action((tag) => commandHandler.choiceOption.github_release(tag));
    logger.debug("Loading command github:release... DONE.");
  }
}
Package("com.qcobjects.cli.commands.github.release", [
  CommandHandler
]);
export {
  CommandHandler
};
//# sourceMappingURL=cli-commands-github-release.mjs.map
