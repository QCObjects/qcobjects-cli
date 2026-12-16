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
  var cli_commands_github_release_exports = {};
  __export(cli_commands_github_release_exports, {
    CommandHandler: () => CommandHandler
  });
  var import_qcobjects = require("qcobjects");
  var import_github_release = require("./github-release");
  const execute = /* @__PURE__ */ __name(async (tag) => {
    try {
      const url = await (0, import_github_release.runGithubRelease)({ tag });
      console.log(`[github:release] Release metadata synchronized: ${url}`);
    } catch (error) {
      console.error(`[github:release] ${error?.message ?? error}`);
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
        github_release: /* @__PURE__ */ __name((tag) => execute(tag), "github_release")
      };
      const commandHandler = this;
      import_qcobjects.logger.debug("Loading command github:release...");
      switchCommander.program.command("github:release [tag]").allowExcessArguments(false).description("Synchronizes a GitHub Release with an annotated tag and its npm provenance").action((tag) => commandHandler.choiceOption.github_release(tag));
      import_qcobjects.logger.debug("Loading command github:release... DONE.");
    }
  }
  (0, import_qcobjects.Package)("com.qcobjects.cli.commands.github.release", [
    CommandHandler
  ]);
  return __toCommonJS(cli_commands_github_release_exports);
})();
//# sourceMappingURL=cli-commands-github-release.js.map
