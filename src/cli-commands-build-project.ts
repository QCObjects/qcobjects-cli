/* eslint-disable @typescript-eslint/no-explicit-any */
"use strict";

import { Package, InheritClass, logger } from "qcobjects";
import { buildProject, ProjectBuildKind } from "./project-build";

const execute = async (kind: ProjectBuildKind): Promise<void> => {
  try {
    await buildProject(kind, process.cwd());
  } catch (error: any) {
    console.error(`[build:${kind}] Build failed: ${error?.message ?? error}`);
    process.exitCode = 1;
  }
};

export class CommandHandler extends InheritClass {
  choiceOption: {
    [x: string]: any;
    build_core: () => Promise<void>;
    build_sdk: () => Promise<void>;
    build_pwa: () => Promise<void>;
  };

  constructor({ switchCommander }: { switchCommander: any }) {
    super({ switchCommander });
    this.choiceOption = {
      build_core: () => execute("core"),
      build_sdk: () => execute("sdk"),
      build_pwa: () => execute("pwa")
    };

    const commandHandler = this;
    logger.debug("Loading centralized project build commands...");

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

    logger.debug("Loading centralized project build commands... DONE.");
  }
}

Package("com.qcobjects.cli.commands.build.project", [
  CommandHandler
]);
