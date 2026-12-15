"use strict";
var global = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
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
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var cli_commands_build_project_exports = {};
  __export(cli_commands_build_project_exports, {
    CommandHandler: () => CommandHandler
  });
  var import_qcobjects = require("qcobjects");
  var import_project_build = require("./project-build");
  const execute = /* @__PURE__ */ __name(async (kind) => {
    try {
      await (0, import_project_build.buildProject)(kind, process.cwd());
    } catch (error) {
      console.error(`[build:${kind}] Build failed: ${error?.message ?? error}`);
      process.exitCode = 1;
    }
  }, "execute");
  class CommandHandler extends import_qcobjects.InheritClass {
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
      import_qcobjects.logger.debug("Loading centralized project build commands...");
      switchCommander.program.command("build:core").allowExcessArguments(false).description("Builds a QCObjects Core project from the current working directory").action(() => commandHandler.choiceOption.build_core());
      switchCommander.program.command("build:sdk").allowExcessArguments(false).description("Builds a QCObjects SDK project from the current working directory").action(() => commandHandler.choiceOption.build_sdk());
      switchCommander.program.command("build:pwa").allowExcessArguments(false).description("Builds a QCObjects PWA application from the current working directory").action(() => commandHandler.choiceOption.build_pwa());
      import_qcobjects.logger.debug("Loading centralized project build commands... DONE.");
    }
  }
  (0, import_qcobjects.Package)("com.qcobjects.cli.commands.build.project", [
    CommandHandler
  ]);
  return __toCommonJS(cli_commands_build_project_exports);
})();
//# sourceMappingURL=cli-commands-build-project.js.map
