var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Package, InheritClass, logger } from "qcobjects";
import { buildProject } from "./project-build.mjs";
const execute = /* @__PURE__ */ __name(async (kind) => {
  try {
    await buildProject(kind, process.cwd());
  } catch (error) {
    console.error(`[build:${kind}] Build failed: ${error?.message ?? error}`);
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
      build_core: /* @__PURE__ */ __name(() => execute("core"), "build_core"),
      build_sdk: /* @__PURE__ */ __name(() => execute("sdk"), "build_sdk"),
      build_pwa: /* @__PURE__ */ __name(() => execute("pwa"), "build_pwa")
    };
    const commandHandler = this;
    logger.debug("Loading centralized project build commands...");
    switchCommander.program.command("build:core").allowExcessArguments(false).description("Builds a QCObjects Core project from the current working directory").action(() => commandHandler.choiceOption.build_core());
    switchCommander.program.command("build:sdk").allowExcessArguments(false).description("Builds a QCObjects SDK project from the current working directory").action(() => commandHandler.choiceOption.build_sdk());
    switchCommander.program.command("build:pwa").allowExcessArguments(false).description("Builds a QCObjects PWA application from the current working directory").action(() => commandHandler.choiceOption.build_pwa());
    logger.debug("Loading centralized project build commands... DONE.");
  }
}
Package("com.qcobjects.cli.commands.build.project", [
  CommandHandler
]);
export {
  CommandHandler
};
//# sourceMappingURL=cli-commands-build-project.mjs.map
