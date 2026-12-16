/* eslint-disable @typescript-eslint/no-explicit-any */
"use strict";

import { Package, InheritClass, logger } from "qcobjects";
import { runGithubRelease } from "./github-release";

const execute = async (tag?: string): Promise<void> => {
  try {
    const url = await runGithubRelease({ tag });
    console.log(`[github:release] Release metadata synchronized: ${url}`);
  } catch (error: any) {
    console.error(`[github:release] ${error?.message ?? error}`);
    process.exitCode = 1;
  }
};

export class CommandHandler extends InheritClass {
  choiceOption: {
    [x: string]: any;
    github_release: (tag?: string) => Promise<void>;
  };

  constructor({ switchCommander }: { switchCommander: any }) {
    super({ switchCommander });
    this.choiceOption = {
      github_release: (tag?: string) => execute(tag)
    };

    const commandHandler = this;
    logger.debug("Loading command github:release...");

    switchCommander.program.command("github:release [tag]")
      .allowExcessArguments(false)
      .description("Synchronizes a GitHub Release with an annotated tag and its npm provenance")
      .action((tag?: string) => commandHandler.choiceOption.github_release(tag));

    logger.debug("Loading command github:release... DONE.");
  }
}

Package("com.qcobjects.cli.commands.github.release", [
  CommandHandler
]);
