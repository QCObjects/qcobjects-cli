#!/usr/bin/env node
console.log("Initializing tests...");
describe("QCObjects Integrity", function () {
  const path = require("path");
  const absolutePath = path.resolve( __dirname, "./" );
  const package_config = require(absolutePath+"/../package.json");

  it("Verifying the version of CLI Tool", function () {
    console.log("Verifying the version of QCObjects is required and same for devDependencies and peerDependencies...");
    expect(package_config.devDependencies.qcobjects).toEqual(package_config.peerDependencies.qcobjects);
    expect(package_config.dependencies.qcobjects).toEqual(package_config.peerDependencies.qcobjects);
    expect(package_config.dependencies["qcobjects-sdk"]).toEqual(package_config.peerDependencies["qcobjects-sdk"]);
    console.log("Verifying the version of CLI Tool... OK");
  });

  it("Backend routes are loadable", function () {
    console.log("Verifying backend routes config exists...");
    // Load default settings to initialize CONFIG
    require("../src/defaultsettings");
    const { CONFIG } = require("qcobjects");
    const backend = CONFIG.get("backend");
    expect(backend).toBeDefined();
    expect(Array.isArray(backend.routes)).toBe(true);
    console.log("Backend routes load test... OK");
  });

  it("Frontend component build command is registered", function () {
    console.log("Verifying build:frontend-component command registration...");
    const { CommandHandler } = require("../src/cli-commands-build-frontend-component");
    expect(CommandHandler).toBeDefined();

    const registeredCommands: string[] = [];
    const chainable: any = {};
    chainable.allowExcessArguments = () => chainable;
    chainable.option = () => chainable;
    chainable.description = () => chainable;
    chainable.action = () => chainable;

    const switchCommander = {
      program: {
        command: (name: string) => {
          registeredCommands.push(name);
          return chainable;
        }
      }
    };

    const commandHandler = new CommandHandler({ switchCommander });
    expect(registeredCommands).toContain("build:frontend-component <configFile>");
    expect(registeredCommands).toContain("build:fc <configFile>");
    expect(typeof commandHandler.choiceOption.build_frontend_component).toBe("function");
    console.log("build:frontend-component command registration... OK");
  });


});
