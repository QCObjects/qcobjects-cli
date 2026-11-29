"use strict";
var global = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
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
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var cli_main_exports = {};
  __export(cli_main_exports, {
    EnterpriseCommands: () => EnterpriseCommands,
    QuickCorpServices: () => QuickCorpServices,
    SwitchCommander: () => SwitchCommander,
    customCommands: () => customCommands,
    getPluginCommandsList: () => getPluginCommandsList
  });
  var import_qcobjects = require("qcobjects");
  var EnterpriseCommands = __toESM(require("./enterprise-commands"));
  var import_qcobjects2 = require("qcobjects");
  var import_enterprise_commands = require("./enterprise-commands");
  var QuickCorpServices = __toESM(require("./api-client_services"));
  var import_api_client_services = require("./api-client_services");
  var customCommands = __toESM(require("./cli-commands"));
  var import_defaultsettings = require("./defaultsettings");
  var import_node_path = __toESM(require("node:path"));
  var import_node_fs = __toESM(require("node:fs"));
  var import_node_os = __toESM(require("node:os"));
  var import_node_zlib = __toESM(require("node:zlib"));
  var import_node_child_process = require("node:child_process");
  var import_commander = require("commander");
  const templatePwaPath = import_node_path.default.resolve(__dirname, "./templates/pwa/") + "/";
  const runCommand = /* @__PURE__ */ __name(function(command, args, cwd, quiet = false) {
    return new Promise((resolve) => {
      const isWindows = process.platform.toLowerCase().startsWith("win");
      let stdout = "";
      let stderr = "";
      let settled = false;
      const settle = /* @__PURE__ */ __name((result) => {
        if (!settled) {
          settled = true;
          resolve(result);
        }
      }, "settle");
      const child = (0, import_node_child_process.spawn)(command, args, { cwd, shell: isWindows });
      child.stdout?.on("data", (data) => {
        stdout += data.toString();
        if (!quiet) {
          process.stdout.write(data);
        }
      });
      child.stderr?.on("data", (data) => {
        stderr += data.toString();
        if (!quiet) {
          process.stderr.write(data);
        }
      });
      child.on("error", (e) => {
        settle({ code: 127, stdout, stderr: `${stderr}${e.message}`, output: `${stdout}
${stderr}
${e.message}` });
      });
      child.on("close", (code) => {
        settle({ code: code ?? 0, stdout, stderr, output: `${stdout}
${stderr}` });
      });
    });
  }, "runCommand");
  const explainInstallFailure = /* @__PURE__ */ __name(function(output) {
    const hints = [];
    const text = output.toLowerCase();
    if (/spawn git enoent|spawn git eexist|not found: git|'git' is not recognized/.test(text)) {
      hints.push("git is required to resolve a git-hosted dependency of this template. Install it (Alpine: `apk add git`) and run the install again.");
    }
    if (/gyp err!|node-gyp|prebuild-install|g\+\+|make: \*|python3?" is not in (path|found)|not found: python/.test(text)) {
      hints.push("The sqlite3 native module (pulled in by qcobjects-admin) has no prebuilt binary for this platform, so a C toolchain is required: install python3, make and g++ (Alpine: `apk add python3 make g++`), then run `npm install --legacy-peer-deps` in the app directory.");
    }
    if (/etimedout|enotfound|econnrefused|network|registry/.test(text)) {
      hints.push("The npm registry could not be reached. Check network access to the configured registry.");
    }
    return hints;
  }, "explainInstallFailure");
  const unpackTarball = /* @__PURE__ */ __name(function(tarballPath, destDir) {
    const archive = import_node_zlib.default.gunzipSync(import_node_fs.default.readFileSync(tarballPath));
    const destinationRoot = import_node_path.default.resolve(destDir);
    import_node_fs.default.mkdirSync(destinationRoot, { recursive: true });
    let offset = 0;
    let paxPath = null;
    let longPath = null;
    const readString = /* @__PURE__ */ __name((header, start, length) => {
      const field = header.subarray(start, start + length);
      const end = field.indexOf(0);
      return (end === -1 ? field : field.subarray(0, end)).toString("utf8");
    }, "readString");
    const safeTarget = /* @__PURE__ */ __name((entryName) => {
      const target = import_node_path.default.resolve(destinationRoot, entryName);
      if (target !== destinationRoot && !target.startsWith(destinationRoot + import_node_path.default.sep)) {
        throw new Error(`Refusing to extract "${entryName}": path escapes the destination directory`);
      }
      return target;
    }, "safeTarget");
    while (offset + 512 <= archive.length) {
      const header = archive.subarray(offset, offset + 512);
      if (header.every((byte) => byte === 0)) {
        break;
      }
      const typeflag = String.fromCharCode(header[156]);
      const size = parseInt(readString(header, 124, 12).trim() || "0", 8) || 0;
      const mode = parseInt(readString(header, 100, 8).trim() || "0", 8) || 0;
      const dataStart = offset + 512;
      const data = archive.subarray(dataStart, dataStart + size);
      offset = dataStart + Math.ceil(size / 512) * 512;
      if (typeflag === "x") {
        const match = /(?:^|\n)\d+ path=([^\n]+)/.exec(data.toString("utf8"));
        paxPath = match && typeof match[1] === "string" ? match[1] : null;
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
      const entryName = paxPath !== null ? paxPath : longPath !== null ? longPath : prefix !== "" ? `${prefix}/${name}` : name;
      paxPath = null;
      longPath = null;
      if (typeflag === "5") {
        import_node_fs.default.mkdirSync(safeTarget(entryName), { recursive: true });
      } else if (typeflag === "0" || typeflag === "\0" || typeflag === "") {
        const target = safeTarget(entryName);
        import_node_fs.default.mkdirSync(import_node_path.default.dirname(target), { recursive: true });
        import_node_fs.default.writeFileSync(target, data);
        if ((mode & 73) !== 0) {
          import_node_fs.default.chmodSync(target, mode & 511);
        }
      }
    }
  }, "unpackTarball");
  const acquireAppTemplate = /* @__PURE__ */ __name(async function(appTemplateName, projectPath) {
    const installedPath = (0, import_qcobjects2.findPackageNodePath)(appTemplateName);
    if (installedPath) {
      const localDir = import_node_path.default.resolve(installedPath, appTemplateName);
      if (import_node_fs.default.existsSync(import_node_path.default.resolve(localDir, "package.json"))) {
        import_qcobjects2.logger.debug(`[create] Using template already installed at ${localDir}`);
        return { templateDir: localDir, cleanup: /* @__PURE__ */ __name(() => void 0, "cleanup") };
      }
    }
    const workDir = import_node_fs.default.mkdtempSync(import_node_path.default.join(import_node_os.default.tmpdir(), "qcobjects-create-"));
    const cleanup = /* @__PURE__ */ __name(() => {
      try {
        import_node_fs.default.rmSync(workDir, { recursive: true, force: true });
      } catch (e) {
        import_qcobjects2.logger.debug(`[create] Could not remove temporary directory ${workDir}: ${e}`);
      }
    }, "cleanup");
    try {
      import_qcobjects2.logger.info(`[create] Downloading template package ${appTemplateName}...`);
      const pack = await runCommand("npm", ["pack", appTemplateName, "--silent"], workDir);
      if (pack.code !== 0) {
        throw new Error(`Could not download template package "${appTemplateName}" (npm pack exited with ${pack.code}).`);
      }
      const tarballs = import_node_fs.default.readdirSync(workDir).filter((f) => f.toLowerCase().endsWith(".tgz"));
      if (tarballs.length !== 1) {
        throw new Error(`Could not download template package "${appTemplateName}": expected one tarball, found ${tarballs.length}.`);
      }
      const unpackDir = import_node_path.default.resolve(workDir, "unpacked");
      unpackTarball(import_node_path.default.resolve(workDir, tarballs[0]), unpackDir);
      const packRoot = import_node_path.default.resolve(unpackDir, "package");
      const templateDir = import_node_fs.default.existsSync(import_node_path.default.resolve(packRoot, "package.json")) ? packRoot : unpackDir;
      if (!import_node_fs.default.existsSync(import_node_path.default.resolve(templateDir, "package.json"))) {
        throw new Error(`Template package "${appTemplateName}" does not contain a package.json.`);
      }
      import_qcobjects2.logger.debug(`[create] Template ${appTemplateName} unpacked at ${templateDir}`);
      return { templateDir, cleanup };
    } catch (e) {
      cleanup();
      if (e?.message && /^Could not|^Template|^Refusing/.test(e.message)) {
        throw e;
      }
      throw new Error(`Could not prepare template package "${appTemplateName}" in ${projectPath}: ${e?.message ?? e}`);
    }
  }, "acquireAppTemplate");
  const getPluginCommandsList = /* @__PURE__ */ __name(() => {
    return import_qcobjects2.global.ClassesList?.filter((c) => c.packageName.startsWith("com.qcobjects.cli.commands.")).filter((p) => p.classFactory.name.endsWith("CommandHandler"));
  }, "getPluginCommandsList");
  class SwitchCommander extends import_qcobjects2.InheritClass {
    static {
      __name(this, "SwitchCommander");
    }
    choiceOption = {
      generateSw: /* @__PURE__ */ __name((_appName, options) => {
        const dirPrefix = options.dir;
        const switchCommander = this;
        const appName = typeof _appName === "undefined" || _appName === true ? "MyAppName" : _appName;
        switchCommander.generateServiceWorker(appName, dirPrefix).catch((e) => {
          import_qcobjects2.logger.warn(`An error ocurred while creating service worker: ${e}`);
        });
      }, "generateSw"),
      create: /* @__PURE__ */ __name((_appName, options) => {
        const switchCommander = this;
        const appName = typeof _appName === "undefined" || _appName === true ? "MyAppName" : _appName;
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
        const projectPath = import_node_path.default.resolve(import_qcobjects2.CONFIG.get("projectPath", `${process.cwd()}/`));
        const _package_json_file = import_node_path.default.resolve(projectPath, "./package.json");
        import_qcobjects2.CONFIG.set("qcobjectsnewapp_path", import_qcobjects2.CONFIG.get("node_modules_path") + "/" + appTemplateName);
        import_qcobjects2.logger.debug("_package_json_file: " + _package_json_file);
        (async () => {
          import_qcobjects2.logger.info(`[create] Generating "${appName}" in ${projectPath} from template ${appTemplateName}...`);
          if (!import_node_fs.default.existsSync(_package_json_file)) {
            const init = await runCommand("npm", ["init", "-y"], projectPath);
            if (init.code !== 0) {
              throw new Error(`npm init -y failed in ${projectPath}.`);
            }
          }
          const template = await acquireAppTemplate(appTemplateName, projectPath);
          try {
            const templatePackageJson = JSON.parse(import_node_fs.default.readFileSync(import_node_path.default.resolve(template.templateDir, "./package.json")).toString());
            const appPackageJson = {
              ...templatePackageJson,
              name: appName,
              version: "1.0.0",
              repository: {}
            };
            import_node_fs.default.writeFileSync(_package_json_file, JSON.stringify(appPackageJson, null, 4));
            import_qcobjects2.logger.info("Good! App Templates was installed!");
            console.log(`Starting to copy files from app template ${appTemplateName} to your project...`);
            await switchCommander.copyTemplate(template.templateDir, projectPath);
          } finally {
            template.cleanup();
          }
          import_qcobjects2.logger.info("Installing dependencies... this can take a few minutes.");
          const install = await runCommand("npm", ["install", "--legacy-peer-deps"], projectPath);
          if (install.code !== 0) {
            const hints = explainInstallFailure(install.output);
            const details = hints.length > 0 ? `
${hints.map((hint) => `  - ${hint}`).join("\n")}` : "";
            throw new Error(`Dependency installation failed (npm exited with ${install.code}). The application files were generated in ${projectPath}, but its dependencies are not installed.${details}`);
          }
          import_qcobjects2.logger.info("Good! Your application is done. You can play with QCObjects now!");
          import_qcobjects2.logger.info("I will create the SSL certificates now. It may take some time...");
          const localCreateCert = import_node_path.default.resolve(
            projectPath,
            "node_modules",
            ".bin",
            process.platform.toLowerCase().startsWith("win") ? "qcobjects-createcert.cmd" : "qcobjects-createcert"
          );
          const createCertCommand = import_node_fs.default.existsSync(localCreateCert) ? localCreateCert : "qcobjects-createcert";
          const certificate = await runCommand(createCertCommand, [], projectPath, true);
          if (certificate.code !== 0) {
            import_qcobjects2.logger.warn("Test certificates could not be generated. Run `npm run createcert` in the app directory to retry.");
          } else {
            import_qcobjects2.logger.info("Test certificates generated");
          }
          try {
            const githubService = (0, import_qcobjects2.New)(import_qcobjects2.Service);
            githubService.url = "https://raw.githubusercontent.com/QCObjects/QCObjects/main/.gitignore";
            githubService.headers = {
              Accept: "application/vnd.github+json",
              "X-GitHub-Api-Version": "2022-11-28",
              "User-Agent": "qcobjects-cli"
            };
            githubService.done = () => {
            };
            githubService.fail = () => {
            };
            const loaded = await (0, import_qcobjects2.serviceLoader)(githubService);
            if (loaded && loaded.service && typeof loaded.service.template === "string") {
              import_node_fs.default.writeFileSync(import_node_path.default.resolve(projectPath, "./.gitignore"), loaded.service.template);
              import_qcobjects2.logger.debug("Fetched .gitignore from the QCObjects repository.");
            }
          } catch (e) {
            import_qcobjects2.logger.debug(`Could not fetch .gitignore from GitHub, skipping: ${e?.message ?? e}`);
          }
          try {
            (0, import_node_child_process.execSync)("git init", { cwd: projectPath, stdio: "ignore" });
            import_qcobjects2.logger.debug("Git initialized.");
          } catch (e) {
            import_qcobjects2.logger.debug("Could not initialize git.");
          }
        })().catch((e) => {
          import_qcobjects2.logger.error(`[create] ${e?.message ?? e}`);
          process.exitCode = 1;
        });
      }, "create"),
      publish(_appName, _options) {
        import_qcobjects2.logger.debug("publish is not yet implemented");
      },
      upgradeToEnterprise(_appName, _options) {
        const switchCommander = this;
        void import_enterprise_commands.QCObjectsEnterprise.upgrade(switchCommander);
      }
    };
    program;
    constructor() {
      super();
      this.program = import_commander.program;
    }
    async shellCommands(_shell_commands) {
      const results = [];
      for (const shell_command of _shell_commands) {
        const result = await new Promise((resolve, reject) => {
          import_qcobjects2.logger.debug(shell_command);
          const child = (0, import_node_child_process.exec)(shell_command, (err, stdout, stderr) => {
            if (!err) {
              resolve(stdout);
            } else {
              import_qcobjects2.logger.debug(`[FAILED]: ${shell_command}`);
              import_qcobjects2.logger.debug(`${stderr}`);
              reject(stderr);
            }
          });
          child.stdout?.on("data", function(data) {
            import_qcobjects2.logger.info(data);
          });
        });
        results.push(result);
      }
      return results;
    }
    fileListRecursive(dir) {
      var instance = this;
      return import_node_fs.default.statSync(dir).isDirectory() ? Array.prototype.concat(...import_node_fs.default.readdirSync(dir).map((f) => instance.fileListRecursive(import_node_path.default.join(dir, f)))).filter((f) => {
        return !f.startsWith(".git") && f.lastIndexOf(".DS_Store") == -1;
      }) : dir;
    }
    register(email, phonenumber) {
      return new Promise(function(resolve, reject) {
        import_qcobjects2.logger.info("I'm going to register your profile on the cloud...");
        const cloudClient = (0, import_qcobjects2.New)(import_api_client_services.QuickCorpCloud, {
          apiMethod: "register",
          data: { email, phonenumber }
        });
        try {
        } catch (e) {
          console.log("\u{1F926} Something went wrong \u{1F926} when trying to register you in the cloud");
          reject(e);
        }
      });
    }
    generateServiceWorker(appName, dirPrefix = "./") {
      const writeContent = /* @__PURE__ */ __name((component) => {
        const parsedText = component.parsedAssignmentText;
        import_qcobjects2.logger.debug("Starting to write the sw file...");
        import_node_fs.default.writeFile(`${dirPrefix}/sw.js`, parsedText, (err) => {
          if (err) {
            throw Error(err);
          }
          import_qcobjects2.logger.info("Service Worker Generated");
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
      }, "writeContent");
      class ServiceWorkerComponent extends import_qcobjects2.Component {
        static {
          __name(this, "ServiceWorkerComponent");
        }
        cached = false;
        templateURI = "sw.js";
        basePath = templatePwaPath;
        name = "sw";
        tplsource = "default";
        template = "";
        data;
        constructor({ name, data }) {
          super({ name, data });
          this.data = data;
        }
        async done({ request, component }) {
          await super.done({ request, component });
          writeContent(component);
          return { request, component };
        }
      }
      return new Promise(() => {
        var filelist = ["/"].concat(this.fileListRecursive(`${dirPrefix}`));
        if (typeof dirPrefix !== "undefined" && dirPrefix !== "./" && dirPrefix !== ".") {
          const escapedDirPrefix = dirPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          filelist = filelist.map((f) => f.replace(new RegExp(`${escapedDirPrefix}/`), ""));
        }
        filelist = filelist.filter(function(fl) {
          return fl !== "sw.js" && !fl.startsWith("node_modules/");
        });
        filelist = filelist.filter((fname) => !fname.endsWith(".pem"));
        filelist = filelist.filter((fname) => !fname.endsWith(".sh"));
        filelist = filelist.filter((fname) => !new RegExp("^package(.*).json$").test(fname));
        filelist = filelist.filter((fname) => !fname.startsWith("."));
        var fileListString = '\n	"' + filelist.join('",\n	"') + '"';
        const component = new ServiceWorkerComponent({
          name: "sw",
          data: {
            appName,
            appVersion: "1.0.0",
            filelist: fileListString
          }
        });
        setTimeout(() => {
          component.done({ request: null, component });
        }, 1e3);
      });
    }
    copyTemplate(source, dest) {
      return new Promise((resolve, reject) => {
        const copyDir = /* @__PURE__ */ __name((source2, dest2, exclude) => {
          source2 = import_node_path.default.resolve(source2);
          dest2 = import_node_path.default.resolve(dest2);
          const dname = import_node_path.default.basename(source2);
          const dirExcluded = exclude.includes(dname);
          const isDir = /* @__PURE__ */ __name((d) => {
            return import_node_fs.default.existsSync(d) && import_node_fs.default.statSync(d).isDirectory() ? true : false;
          }, "isDir");
          const isFile = /* @__PURE__ */ __name((d) => {
            return import_node_fs.default.existsSync(d) && import_node_fs.default.statSync(d).isFile() ? true : false;
          }, "isFile");
          if (isDir(source2) && !dirExcluded) {
            import_node_fs.default.mkdirSync(dest2, { recursive: true });
            const paths = import_node_fs.default.readdirSync(source2, { withFileTypes: true });
            const dirs = paths.filter((d) => d.isDirectory());
            const files = paths.filter((f) => f.isFile());
            ((paths2, dirs2, files2, exclude2) => {
              files2.map((f) => {
                const sourceFile = import_node_path.default.resolve(source2, f.name);
                const destFile = import_node_path.default.resolve(dest2, f.name);
                const fileExcluded = exclude2.includes(f.name);
                if (isFile(sourceFile) && !fileExcluded) {
                  import_qcobjects2.logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude2.join(",")}...`);
                  import_node_fs.default.copyFileSync(sourceFile, destFile);
                  import_qcobjects2.logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude2.join(",")}...DONE!`);
                }
              });
              dirs2.map((d) => {
                const sourceDir = import_node_path.default.resolve(source2, d.name);
                const destDir = import_node_path.default.resolve(dest2, d.name);
                copyDir(sourceDir, destDir, exclude2);
              });
            })(paths, dirs, files, exclude);
          }
        }, "copyDir");
        try {
          const exclude = [
            "package.json",
            "node_modules",
            ".DS_Store"
          ];
          import_qcobjects2.logger.info(`[create] Copying files from ${source} to ${dest} excluding ${exclude.join(",")}...`);
          copyDir(source, dest, typeof exclude !== "undefined" ? exclude : []);
          resolve();
        } catch (e) {
          import_qcobjects2.logger.warn(`Something went wrong trying to publish static files: ${e.message}`);
          reject(e);
        }
      });
    }
    initCommand() {
      const switchCommander = this;
      if (process.argv.length > 1) {
        import_qcobjects2.logger.debug("Installing Commands...");
        switchCommander.program.version((0, import_defaultsettings.__get_version_string__)());
        switchCommander.program.command("create <appname>").description("Creates an app with <appname>").option("--pwa, --create-pwa", "Creates the progressive web app assets").option("--amp, --create-amp", "Creates the accelerated mobile pages assets").option("--php, --create-php", "Creates the PWA PHP assets").option("--custom, --create-custom <templateappname>", "Creates an App from any NPM package template").option("--tests, --create-tests", "Creates the test suite").action(function(args, options) {
          switchCommander.choiceOption.create.call(switchCommander, args, options);
        });
        try {
          import_qcobjects2.logger.debug("Loading Plugin Commands...");
          const importPluginCommands = /* @__PURE__ */ __name((switchCommander2) => {
            return getPluginCommandsList()?.map((pluginCommand) => {
              try {
                import_qcobjects2.logger.debug(`Loading plugin ${pluginCommand.packageName}`);
                const classFactory = pluginCommand.classFactory;
                pluginCommand.plugin = new classFactory({ switchCommander: switchCommander2 });
              } catch (e) {
                throw Error(`Something went wrong loading ${pluginCommand.packageName}`);
              }
              return pluginCommand;
            });
          }, "importPluginCommands");
          importPluginCommands(switchCommander);
        } catch (e) {
          throw Error(`Something went wrong loading plugins: ${e.message}`);
        }
        switchCommander.program.command("publish <appname>").description("Publishes an app with <appname>").option("--pwa, --create-pwa", "Publishes the progressive web app assets").option("--amp, --create-amp", "Publishes the accelerated mobile pages assets").option("--php, --create-php", "Creates the PWA PHP assets").option("--custom, --create-custom", "Creates an App from any NPM package template").option("--tests, --create-tests", "Publishes the test suite").action((args, options) => {
          switchCommander.choiceOption.publish.bind(switchCommander)(args, options);
        });
        switchCommander.program.command("upgrade-to-enterprise").description("Upgrades to QCObjects Enterprise Edition").action(function(args, options) {
          switchCommander.choiceOption.upgradeToEnterprise.call(switchCommander, args, options);
        });
        switchCommander.program.command("generate-sw <appname>").option("-d, --dir <dirPrefix> ", "creates the service worker in a specific dir <dirPrefix>").description("Generates the service worker <appname>").action(function(args, options) {
          switchCommander.choiceOption.generateSw.call(switchCommander, args, options);
        });
        switchCommander.program.command("launch <appname>").description("Launches the application").action(function() {
          import_qcobjects2.logger.info("Launching...");
          setTimeout(() => {
            import_qcobjects2.logger.info("Go to the browser and open https://localhost ");
            import_qcobjects2.logger.info("Press Ctrl-C to stop serving ");
            (0, import_node_child_process.exec)("qcobjects-server", () => {
            }).stdout?.on("data", function(data) {
              console.log(data);
            });
          }, 5e3);
        });
        switchCommander.program.on("--help", function() {
          console.log("");
          console.log("Use:");
          console.log("  $ qcobjects-cli [command] --help");
          console.log("  For detailed information of a command ");
          console.log("");
          process.exit(0);
        });
        switchCommander.program.on("command:*", function() {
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
  import_qcobjects2.CONFIG.set("node_modules_path", "./node_modules/");
  import_qcobjects2.CONFIG.set("qcobjectsnewapp_path", import_qcobjects2.CONFIG.get("node_modules_path") + "/qcobjectsnewapp");
  (0, import_qcobjects2.Package)("org.quickcorp.qcobjects.cli", [
    SwitchCommander
  ]);
  (0, import_qcobjects2.Export)(SwitchCommander);
  return __toCommonJS(cli_main_exports);
})();
//# sourceMappingURL=cli-main.js.map
