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
import "qcobjects";

export * as EnterpriseCommands from "./enterprise-commands";
import { Component, CONFIG, findPackageNodePath, InheritClass, logger, New, Service, serviceLoader, global, Package, Export } from "qcobjects";
import { QCObjectsEnterprise } from "./enterprise-commands";
export * as QuickCorpServices from "./api-client_services";
import { QuickCorpCloud } from "./api-client_services";
export * as customCommands from "./cli-commands";
import { __get_version__, __get_version_string__ } from "./defaultsettings";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import zlib from "node:zlib";
import { exec, execSync, spawn } from "node:child_process";
import { program as commander } from "commander";

const templatePwaPath = path.resolve(__dirname, "./templates/pwa/") + "/";

type CommandResult = { code: number; stdout: string; stderr: string; output: string; };

/* Runs a command without a shell and collects its output. Never rejects: the
   caller inspects `code` so that a failure can be reported with the real
   error instead of surfacing later as an unrelated crash. */
const runCommand = function (command: string, args: string[], cwd: string, quiet = false): Promise<CommandResult> {
  return new Promise<CommandResult>((resolve) => {
    const isWindows = process.platform.toLowerCase().startsWith("win");
    let stdout = "";
    let stderr = "";
    let settled = false;
    const settle = (result: CommandResult) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    const child = spawn(command, args, { cwd, shell: isWindows });
    child.stdout?.on("data", (data: Buffer) => {
      stdout += data.toString();
      if (!quiet) {
        process.stdout.write(data);
      }
    });
    child.stderr?.on("data", (data: Buffer) => {
      stderr += data.toString();
      if (!quiet) {
        process.stderr.write(data);
      }
    });
    child.on("error", (e: Error) => {
      settle({ code: 127, stdout, stderr: `${stderr}${e.message}`, output: `${stdout}\n${stderr}\n${e.message}` });
    });
    child.on("close", (code: number | null) => {
      settle({ code: code ?? 0, stdout, stderr, output: `${stdout}\n${stderr}` });
    });
  });
};

/* Reads the npm error output and turns the usual scaffolding blockers into
   actionable advice instead of an opaque `MODULE_NOT_FOUND`. */
const explainInstallFailure = function (output: string): string[] {
  const hints: string[] = [];
  const text = output.toLowerCase();
  if (/spawn git enoent|spawn git eexist|not found: git|'git' is not recognized/.test(text)) {
    hints.push("git is required to resolve a git-hosted dependency of this template. Install it " +
      "(Alpine: `apk add git`) and run the install again.");
  }
  if (/gyp err!|node-gyp|prebuild-install|g\+\+|make: \*|python3?" is not in (path|found)|not found: python/.test(text)) {
    hints.push("The sqlite3 native module (pulled in by qcobjects-admin) has no prebuilt binary for this platform, " +
      "so a C toolchain is required: install python3, make and g++ (Alpine: `apk add python3 make g++`), " +
      "then run `npm install --legacy-peer-deps` in the app directory.");
  }
  if (/etimedout|enotfound|econnrefused|network|registry/.test(text)) {
    hints.push("The npm registry could not be reached. Check network access to the configured registry.");
  }
  return hints;
};

/* Minimal, dependency-free tar reader. `npm pack` gives us exactly the
   template files; extracting them here avoids resolving the template's
   dependency tree (no git, no native build, no 600-package download) just to
   copy a directory. Handles ustar, pax extended headers and GNU long names. */
const unpackTarball = function (tarballPath: string, destDir: string): void {
  const archive = zlib.gunzipSync(fs.readFileSync(tarballPath));
  const destinationRoot = path.resolve(destDir);
  fs.mkdirSync(destinationRoot, { recursive: true });
  let offset = 0;
  let paxPath: string | null = null;
  let longPath: string | null = null;

  const readString = (header: Buffer, start: number, length: number): string => {
    const field = header.subarray(start, start + length);
    const end = field.indexOf(0);
    return ((end === -1) ? (field) : (field.subarray(0, end))).toString("utf8");
  };

  const safeTarget = (entryName: string): string => {
    const target = path.resolve(destinationRoot, entryName);
    if (target !== destinationRoot && !target.startsWith(destinationRoot + path.sep)) {
      throw new Error(`Refusing to extract "${entryName}": path escapes the destination directory`);
    }
    return target;
  };

  while ((offset + 512) <= archive.length) {
    const header = archive.subarray(offset, offset + 512);
    if (header.every((byte: number) => byte === 0)) {
      break;
    }
    const typeflag = String.fromCharCode(header[156] as number);
    const size = parseInt(readString(header, 124, 12).trim() || "0", 8) || 0;
    const mode = parseInt(readString(header, 100, 8).trim() || "0", 8) || 0;
    const dataStart = offset + 512;
    const data = archive.subarray(dataStart, dataStart + size);
    offset = dataStart + (Math.ceil(size / 512) * 512);

    if (typeflag === "x") {
      const match = /(?:^|\n)\d+ path=([^\n]+)/.exec(data.toString("utf8"));
      paxPath = (match && typeof match[1] === "string") ? (match[1]) : (null);
      continue;
    }
    if (typeflag === "L") {
      longPath = data.toString("utf8").replace(/\0.*$/, "");
      continue;
    }
    if (typeflag === "g") {
      continue;
    }

    const prefix = readString(header, 345, 155);
    const name = readString(header, 0, 100);
    const entryName: string = (paxPath !== null) ? (paxPath) : ((longPath !== null) ? (longPath) : ((prefix !== "") ? (`${prefix}/${name}`) : (name)));
    paxPath = null;
    longPath = null;

    if (typeflag === "5") {
      fs.mkdirSync(safeTarget(entryName), { recursive: true });
    } else if (typeflag === "0" || typeflag === "\0" || typeflag === "") {
      const target = safeTarget(entryName);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data);
      if ((mode & 0o111) !== 0) {
        fs.chmodSync(target, mode & 0o777);
      }
    }
  }
};

/* Returns a directory holding the template package, plus a cleanup callback.
   An already-installed template always wins (local development, --custom). */
const acquireAppTemplate = async function (appTemplateName: string, projectPath: string): Promise<{ templateDir: string; cleanup: () => void; }> {
  const installedPath = findPackageNodePath(appTemplateName);
  if (installedPath) {
    const localDir = path.resolve(installedPath, appTemplateName);
    if (fs.existsSync(path.resolve(localDir, "package.json"))) {
      logger.debug(`[create] Using template already installed at ${localDir}`);
      return { templateDir: localDir, cleanup: () => undefined };
    }
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "qcobjects-create-"));
  const cleanup = () => {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch (e: any) {
      logger.debug(`[create] Could not remove temporary directory ${workDir}: ${e}`);
    }
  };

  try {
    logger.info(`[create] Downloading template package ${appTemplateName}...`);
    const pack = await runCommand("npm", ["pack", appTemplateName, "--silent"], workDir);
    if (pack.code !== 0) {
      throw new Error(`Could not download template package "${appTemplateName}" (npm pack exited with ${pack.code}).`);
    }
    const tarballs = fs.readdirSync(workDir).filter((f: string) => f.toLowerCase().endsWith(".tgz"));
    if (tarballs.length !== 1) {
      throw new Error(`Could not download template package "${appTemplateName}": expected one tarball, found ${tarballs.length}.`);
    }
    const unpackDir = path.resolve(workDir, "unpacked");
    unpackTarball(path.resolve(workDir, tarballs[0] as string), unpackDir);

    const packRoot = path.resolve(unpackDir, "package");
    const templateDir = fs.existsSync(path.resolve(packRoot, "package.json")) ? (packRoot) : (unpackDir);
    if (!fs.existsSync(path.resolve(templateDir, "package.json"))) {
      throw new Error(`Template package "${appTemplateName}" does not contain a package.json.`);
    }
    logger.debug(`[create] Template ${appTemplateName} unpacked at ${templateDir}`);
    return { templateDir, cleanup };
  } catch (e: any) {
    cleanup();
    if (e?.message && /^Could not|^Template|^Refusing/.test(e.message)) {
      throw e;
    }
    throw new Error(`Could not prepare template package "${appTemplateName}" in ${projectPath}: ${e?.message ?? e}`);
  }
};

export const getPluginCommandsList = () => {
  return global.ClassesList?.filter((c: { packageName: string; }) => c.packageName.startsWith("com.qcobjects.cli.commands."))
    .filter((p: { classFactory: { name: string; }; }) => p.classFactory.name.endsWith("CommandHandler"));
};


export class SwitchCommander extends InheritClass {

  choiceOption = {
    generateSw: (_appName: boolean, options: { dir: any; }) => {
      const dirPrefix = options.dir;
      const switchCommander = this;
      const appName = (typeof _appName === "undefined" || _appName === true) ? ("MyAppName") : (_appName);
      switchCommander.generateServiceWorker(appName, dirPrefix)
        .catch((e: any) => { logger.warn(`An error ocurred while creating service worker: ${e}`); });

    },
    create: (_appName: boolean, options: { createAmp: any; createPwa: any; createPhp: any; createCustom: any; }) => {
      const switchCommander = this;
      const appName = (typeof _appName === "undefined" || _appName === true) ? ("MyAppName") : (_appName);

      let appTemplateName;

      if (options.createAmp) {
        appTemplateName = "qcobjects-ecommerce-amp";
      } else if (options.createPwa) {
        appTemplateName = "qcobjectsnewapp";
      } else if (options.createPhp) {
        appTemplateName = "qcobjectsnewphp";
      } else if (options.createCustom) {
        appTemplateName = options.createCustom;
      } else {
        appTemplateName = "qcobjectsnewapp";
      }

      const projectPath = path.resolve(CONFIG.get("projectPath", `${process.cwd()}/`));
      const _package_json_file = path.resolve(projectPath, "./package.json");
      CONFIG.set("qcobjectsnewapp_path", CONFIG.get("node_modules_path") + "/" + appTemplateName);
      logger.debug("_package_json_file: " + _package_json_file);

      (async () => {
        logger.info(`[create] Generating "${appName}" in ${projectPath} from template ${appTemplateName}...`);

        if (!fs.existsSync(_package_json_file)) {
          const init = await runCommand("npm", ["init", "-y"], projectPath);
          if (init.code !== 0) {
            throw new Error(`npm init -y failed in ${projectPath}.`);
          }
        }

        /* The template is fetched as a plain tarball: scaffolding only needs
           its files, so its dependency tree is never resolved here. That keeps
           `qcobjects create` working on a bare Node install (no git, no C
           toolchain) and removes hundreds of unrelated packages from the path. */
        const template = await acquireAppTemplate(appTemplateName, projectPath);
        try {
          const templatePackageJson = JSON.parse(fs.readFileSync(path.resolve(template.templateDir, "./package.json")).toString());
          const appPackageJson = {
            ...templatePackageJson,
            name: appName,
            version: "1.0.0",
            repository: {}
          };
          fs.writeFileSync(_package_json_file, JSON.stringify(appPackageJson, null, 4));
          logger.info("Good! App Templates was installed!");

          console.log(`Starting to copy files from app template ${appTemplateName} to your project...`);
          await switchCommander.copyTemplate(template.templateDir, projectPath);
        } finally {
          template.cleanup();
        }

        logger.info("Installing dependencies... this can take a few minutes.");
        const install = await runCommand("npm", ["install", "--legacy-peer-deps"], projectPath);
        if (install.code !== 0) {
          const hints = explainInstallFailure(install.output);
          const details = (hints.length > 0) ? (`\n${hints.map((hint: string) => `  - ${hint}`).join("\n")}`) : ("");
          throw new Error(`Dependency installation failed (npm exited with ${install.code}). ` +
            `The application files were generated in ${projectPath}, but its dependencies are not installed.${details}`);
        }

        logger.info("Good! Your application is done. You can play with QCObjects now!");
        logger.info("I will create the SSL certificates now. It may take some time...");

        const localCreateCert = path.resolve(projectPath, "node_modules", ".bin",
          (process.platform.toLowerCase().startsWith("win")) ? ("qcobjects-createcert.cmd") : ("qcobjects-createcert"));
        const createCertCommand = fs.existsSync(localCreateCert) ? (localCreateCert) : ("qcobjects-createcert");
        const certificate = await runCommand(createCertCommand, [], projectPath, true);
        if (certificate.code !== 0) {
          logger.warn("Test certificates could not be generated. Run `npm run createcert` in the app directory to retry.");
        } else {
          logger.info("Test certificates generated");
        }

        try {
          const githubService = New(Service);
          githubService.url = "https://raw.githubusercontent.com/QCObjects/QCObjects/main/.gitignore";
          githubService.headers = {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "qcobjects-cli"
          };
          githubService.done = () => { };
          githubService.fail = () => { };
          const loaded = await (serviceLoader(githubService) as Promise<any>);
          if (loaded && loaded.service && typeof loaded.service.template === "string") {
            fs.writeFileSync(path.resolve(projectPath, "./.gitignore"), loaded.service.template);
            logger.debug("Fetched .gitignore from the QCObjects repository.");
          }
        } catch (e: any) {
          logger.debug(`Could not fetch .gitignore from GitHub, skipping: ${e?.message ?? e}`);
        }

        try {
          execSync("git init", { cwd: projectPath, stdio: "ignore" });
          logger.debug("Git initialized.");
        } catch (e: any) {
          logger.debug("Could not initialize git.");
        }
      })().catch((e: any) => {
        logger.error(`[create] ${e?.message ?? e}`);
        process.exitCode = 1;
      });

    },
    publish(_appName: any, _options: any) {
      logger.debug("publish is not yet implemented");
    },
    upgradeToEnterprise(_appName: any, _options: any) {
      const switchCommander = this;
      void QCObjectsEnterprise.upgrade(switchCommander);
    }
  };
  program: any;

  constructor() {
    super();
    this.program = commander;
  }

  async shellCommands(_shell_commands: any[]) {
    const results: any[] = [];
    for (const shell_command of _shell_commands) {
      const result = await new Promise((resolve, reject) => {
        logger.debug(shell_command);
        const child = exec(shell_command, (err: any, stdout: unknown, stderr: any) => {
          if (!err) {
            resolve(stdout);
          } else {
            logger.debug(`[FAILED]: ${shell_command}`);
            logger.debug(`${stderr}`);
            reject(stderr as Error);
          }
        });
        child.stdout?.on("data", function (data: any) {
          logger.info(data);
        });
      });
      results.push(result);
    }
    return results;
  }

  fileListRecursive(dir: string): string | string[] {
    var instance = this;
    return (fs.statSync(dir).isDirectory())
      ? (Array.prototype.concat(...fs.readdirSync(dir).map((f: any) => instance.fileListRecursive(path.join(dir, f))))
        .filter((f) => {
          return !f.startsWith(".git")
            && f.lastIndexOf(".DS_Store") == -1;
        })
      )
      : (dir);
  }

  register(email: any, phonenumber: any) {
    return new Promise(function (resolve, reject) {
      logger.info("I'm going to register your profile on the cloud...");
      const cloudClient = New(QuickCorpCloud, {
        apiMethod: "register",
        data: { email: email, phonenumber: phonenumber }
      });
      //        logger.debugEnabled = true;
      try {
      } catch (e) {
        console.log("\u{1F926} Something went wrong \u{1F926} when trying to register you in the cloud");
        reject(e as Error);
      }

    });
  }

  generateServiceWorker(appName: any, dirPrefix = "./") {
    const writeContent = (component: any) => {
      const parsedText = component.parsedAssignmentText;
      logger.debug("Starting to write the sw file...");
      fs.writeFile(`${dirPrefix}/sw.js`, parsedText, (err) => {
        if (err) {
          throw Error(err as never);
        }
        logger.info("Service Worker Generated");
        console.log("");
        console.log("Now simply put:");
        console.log("CONFIG.set('serviceWorkerURI','/sw.js');");
        console.log(" In your init.js file ");
        console.log("");
        console.log("To start your app in a local server ");
        console.log("Execute the command: ");
        console.log("> qcobjects launch <appname>");
        console.log("");
      });

    };


    class ServiceWorkerComponent extends Component {
      cached = false;
      templateURI = "sw.js";
      basePath = templatePwaPath;
      name = "sw";
      tplsource = "default";
      template = "";
      data: any;

      constructor({ name, data }: { name: string, data: any }) {
        super({ name, data });
        this.data = data;
      }

      async done({ request, component }: { request: any, component: any }): Promise<any> {
        await super.done({ request, component });
        writeContent(component);
        return { request, component };
      }
    }

    return new Promise(() => {
      var filelist = ["/"].concat(this.fileListRecursive(`${dirPrefix}`));
      if (typeof dirPrefix !== "undefined" && dirPrefix !== "./" && dirPrefix !== ".") {
        // dirPrefix comes from the command line, so it must be escaped before
        // being used as a regular expression pattern.
        const escapedDirPrefix = dirPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filelist = filelist.map(f => f.replace(new RegExp(`${escapedDirPrefix}/`), ""));
      }
      filelist = filelist.filter(function (fl) { return fl !== "sw.js" && (!fl.startsWith("node_modules/")); });
      filelist = filelist.filter(fname => !fname.endsWith(".pem"));
      filelist = filelist.filter(fname => !fname.endsWith(".sh"));
      filelist = filelist.filter(fname => !(new RegExp("^package(.*).json$")).test(fname));
      filelist = filelist.filter(fname => !fname.startsWith("."));
      var fileListString = "\n\t\"" + filelist.join("\",\n\t\"") + "\"";
      const component = new ServiceWorkerComponent({
        name: "sw",
        data: {
          appName: appName,
          appVersion: "1.0.0",
          filelist: fileListString
        }
      });

      setTimeout(() => {
        component.done({ request: null, component });
      }, 1000);


    });
  }

  copyTemplate(source: any, dest: any) {
    return new Promise<void>((resolve, reject) => {

      const copyDir = (source: any, dest: any, exclude: string[]) => {
        source = path.resolve(source);
        dest = path.resolve(dest);
        const dname = path.basename(source);
        const dirExcluded = (exclude.includes(dname));

        const isDir = (d: any) => {
          return (fs.existsSync(d) && fs.statSync(d).isDirectory()) ? (true) : (false);
        };

        const isFile = (d: any) => {
          return (fs.existsSync(d) && fs.statSync(d).isFile()) ? (true) : (false);
        };

        if (isDir(source) && !dirExcluded) {
          fs.mkdirSync(dest, { recursive: true });
          const paths = fs.readdirSync(source, { withFileTypes: true });
          const dirs = paths.filter((d: { isDirectory: () => any; }) => d.isDirectory());
          const files = paths.filter((f: { isFile: () => any; }) => f.isFile());
          ((paths, dirs, files, exclude) => {
            files.map((f: { name: any; }) => {
              const sourceFile = path.resolve(source, f.name);
              const destFile = path.resolve(dest, f.name);
              const fileExcluded = exclude.includes(f.name);
              if (isFile(sourceFile) && !fileExcluded) {
                logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude.join(",")}...`);
                fs.copyFileSync(sourceFile, destFile);
                logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude.join(",")}...DONE!`);
              }
            });
            dirs.map((d: { name: any; }) => {
              const sourceDir = path.resolve(source, d.name);
              const destDir = path.resolve(dest, d.name);
              copyDir(sourceDir, destDir, exclude);
            });
          })(paths, dirs, files, exclude);
        }

      };

      try {
        const exclude = [
          "package.json",
          "node_modules",
          ".DS_Store"
        ];
        logger.info(`[create] Copying files from ${source} to ${dest} excluding ${exclude.join(",")}...`);
        copyDir(source, dest, (typeof exclude !== "undefined") ? (exclude) : ([]));
        resolve();
      } catch (e: any) {
        logger.warn(`Something went wrong trying to publish static files: ${e.message}`);
        reject(e as Error);
      }

    });

  }

  initCommand() {
    const switchCommander = this;
    if (process.argv.length > 1) {
      logger.debug("Installing Commands...");

      switchCommander.program
        .version(__get_version_string__());
      switchCommander.program
        .command("create <appname>")
        .description("Creates an app with <appname>")
        .option("--pwa, --create-pwa", "Creates the progressive web app assets")
        .option("--amp, --create-amp", "Creates the accelerated mobile pages assets")
        .option("--php, --create-php", "Creates the PWA PHP assets")
        .option("--custom, --create-custom <templateappname>", "Creates an App from any NPM package template")
        .option("--tests, --create-tests", "Creates the test suite")
        .action(function (args: any, options: any) {
          switchCommander.choiceOption.create.call(switchCommander, args, options);
        });


      try {
        logger.debug("Loading Plugin Commands...");
        const importPluginCommands =  (switchCommander: any) => {
          return getPluginCommandsList()?.map((pluginCommand: { packageName: any; classFactory: any; plugin: any; }) => {
            try {
              logger.debug(`Loading plugin ${pluginCommand.packageName}`);
              const classFactory = pluginCommand.classFactory;
              pluginCommand.plugin = new classFactory({ switchCommander: switchCommander });
            } catch (e) {
              throw Error(`Something went wrong loading ${pluginCommand.packageName}`);
            }
            return pluginCommand;
          });
        };
        importPluginCommands(switchCommander);
      } catch (e: any) {
        throw Error(`Something went wrong loading plugins: ${e.message}`);
      }

      switchCommander.program.command("publish <appname>")
        .description("Publishes an app with <appname>")
        .option("--pwa, --create-pwa", "Publishes the progressive web app assets")
        .option("--amp, --create-amp", "Publishes the accelerated mobile pages assets")
        .option("--php, --create-php", "Creates the PWA PHP assets")
        .option("--custom, --create-custom", "Creates an App from any NPM package template")
        .option("--tests, --create-tests", "Publishes the test suite")
        .action((args: any, options: any) => {
          switchCommander.choiceOption.publish.bind(switchCommander)(args, options);
        });

      switchCommander.program.command("upgrade-to-enterprise")
        .description("Upgrades to QCObjects Enterprise Edition")
        .action(function (args: any, options: any) {
          switchCommander.choiceOption.upgradeToEnterprise.call(switchCommander, args, options);
        });
      switchCommander.program.command("generate-sw <appname>")
        .option("-d, --dir <dirPrefix> ", "creates the service worker in a specific dir <dirPrefix>")
        .description("Generates the service worker <appname>")
        .action(function (args: any, options: any) {
          switchCommander.choiceOption.generateSw.call(switchCommander, args, options);
        });
      switchCommander.program.command("launch <appname>")
        .description("Launches the application")
        .action(function () {
          logger.info("Launching...");
          setTimeout(() => {
            logger.info("Go to the browser and open https://localhost ");
            logger.info("Press Ctrl-C to stop serving ");
            exec("qcobjects-server", () => {
            })
              .stdout?.on("data", function (data: any) {
                console.log(data);
              });
          }, 5000);
          //          setTimeout(()=>{
          //            execSync("open -a \"google chrome\" https://localhost");
          //          },6000);

        });

      switchCommander.program.on("--help", function () {
        console.log("");
        console.log("Use:");
        console.log("  $ qcobjects-cli [command] --help");
        console.log("  For detailed information of a command ");
        console.log("");
        process.exit(0);
      });

      switchCommander.program.on("command:*", function () {
        console.error("Invalid command: %s\nSee --help for a list of available commands.", switchCommander.program.args.join(" "));
        process.exit(1);
      });
      switchCommander.program.parse(process.argv);
    } else {
      console.log("");
      console.log("Use:");
      console.log("  $ qcobjects-cli [command] --help");
      console.log("  For detailed information of a command ");
      console.log("");
      process.exit(0);

    }

  }

}




  CONFIG.set("node_modules_path", "./node_modules/");
  CONFIG.set("qcobjectsnewapp_path", CONFIG.get("node_modules_path") + "/qcobjectsnewapp");


  Package("org.quickcorp.qcobjects.cli", [

    SwitchCommander
  ]);
  Export(SwitchCommander);
