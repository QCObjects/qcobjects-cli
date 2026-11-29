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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SwitchCommander = exports.getPluginCommandsList = exports.customCommands = exports.QuickCorpServices = exports.EnterpriseCommands = void 0;
require("qcobjects");
exports.EnterpriseCommands = __importStar(require("./enterprise-commands"));
const qcobjects_1 = require("qcobjects");
const enterprise_commands_1 = require("./enterprise-commands");
exports.QuickCorpServices = __importStar(require("./api-client_services"));
const api_client_services_1 = require("./api-client_services");
exports.customCommands = __importStar(require("./cli-commands"));
const defaultsettings_1 = require("./defaultsettings");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_zlib_1 = __importDefault(require("node:zlib"));
const node_child_process_1 = require("node:child_process");
const commander_1 = require("commander");
const templatePwaPath = node_path_1.default.resolve(__dirname, "./templates/pwa/") + "/";
/* Runs a command without a shell and collects its output. Never rejects: the
   caller inspects `code` so that a failure can be reported with the real
   error instead of surfacing later as an unrelated crash. */
const runCommand = function (command, args, cwd, quiet = false) {
    return new Promise((resolve) => {
        const isWindows = process.platform.toLowerCase().startsWith("win");
        let stdout = "";
        let stderr = "";
        let settled = false;
        const settle = (result) => {
            if (!settled) {
                settled = true;
                resolve(result);
            }
        };
        const child = (0, node_child_process_1.spawn)(command, args, { cwd, shell: isWindows });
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
            settle({ code: 127, stdout, stderr: `${stderr}${e.message}`, output: `${stdout}\n${stderr}\n${e.message}` });
        });
        child.on("close", (code) => {
            settle({ code: code ?? 0, stdout, stderr, output: `${stdout}\n${stderr}` });
        });
    });
};
/* Reads the npm error output and turns the usual scaffolding blockers into
   actionable advice instead of an opaque `MODULE_NOT_FOUND`. */
const explainInstallFailure = function (output) {
    const hints = [];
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
const unpackTarball = function (tarballPath, destDir) {
    const archive = node_zlib_1.default.gunzipSync(node_fs_1.default.readFileSync(tarballPath));
    const destinationRoot = node_path_1.default.resolve(destDir);
    node_fs_1.default.mkdirSync(destinationRoot, { recursive: true });
    let offset = 0;
    let paxPath = null;
    let longPath = null;
    const readString = (header, start, length) => {
        const field = header.subarray(start, start + length);
        const end = field.indexOf(0);
        return ((end === -1) ? (field) : (field.subarray(0, end))).toString("utf8");
    };
    const safeTarget = (entryName) => {
        const target = node_path_1.default.resolve(destinationRoot, entryName);
        if (target !== destinationRoot && !target.startsWith(destinationRoot + node_path_1.default.sep)) {
            throw new Error(`Refusing to extract "${entryName}": path escapes the destination directory`);
        }
        return target;
    };
    while ((offset + 512) <= archive.length) {
        const header = archive.subarray(offset, offset + 512);
        if (header.every((byte) => byte === 0)) {
            break;
        }
        const typeflag = String.fromCharCode(header[156]);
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
        const entryName = (paxPath !== null) ? (paxPath) : ((longPath !== null) ? (longPath) : ((prefix !== "") ? (`${prefix}/${name}`) : (name)));
        paxPath = null;
        longPath = null;
        if (typeflag === "5") {
            node_fs_1.default.mkdirSync(safeTarget(entryName), { recursive: true });
        }
        else if (typeflag === "0" || typeflag === "\0" || typeflag === "") {
            const target = safeTarget(entryName);
            node_fs_1.default.mkdirSync(node_path_1.default.dirname(target), { recursive: true });
            node_fs_1.default.writeFileSync(target, data);
            if ((mode & 0o111) !== 0) {
                node_fs_1.default.chmodSync(target, mode & 0o777);
            }
        }
    }
};
/* Returns a directory holding the template package, plus a cleanup callback.
   An already-installed template always wins (local development, --custom). */
const acquireAppTemplate = async function (appTemplateName, projectPath) {
    const installedPath = (0, qcobjects_1.findPackageNodePath)(appTemplateName);
    if (installedPath) {
        const localDir = node_path_1.default.resolve(installedPath, appTemplateName);
        if (node_fs_1.default.existsSync(node_path_1.default.resolve(localDir, "package.json"))) {
            qcobjects_1.logger.debug(`[create] Using template already installed at ${localDir}`);
            return { templateDir: localDir, cleanup: () => undefined };
        }
    }
    const workDir = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), "qcobjects-create-"));
    const cleanup = () => {
        try {
            node_fs_1.default.rmSync(workDir, { recursive: true, force: true });
        }
        catch (e) {
            qcobjects_1.logger.debug(`[create] Could not remove temporary directory ${workDir}: ${e}`);
        }
    };
    try {
        qcobjects_1.logger.info(`[create] Downloading template package ${appTemplateName}...`);
        const pack = await runCommand("npm", ["pack", appTemplateName, "--silent"], workDir);
        if (pack.code !== 0) {
            throw new Error(`Could not download template package "${appTemplateName}" (npm pack exited with ${pack.code}).`);
        }
        const tarballs = node_fs_1.default.readdirSync(workDir).filter((f) => f.toLowerCase().endsWith(".tgz"));
        if (tarballs.length !== 1) {
            throw new Error(`Could not download template package "${appTemplateName}": expected one tarball, found ${tarballs.length}.`);
        }
        const unpackDir = node_path_1.default.resolve(workDir, "unpacked");
        unpackTarball(node_path_1.default.resolve(workDir, tarballs[0]), unpackDir);
        const packRoot = node_path_1.default.resolve(unpackDir, "package");
        const templateDir = node_fs_1.default.existsSync(node_path_1.default.resolve(packRoot, "package.json")) ? (packRoot) : (unpackDir);
        if (!node_fs_1.default.existsSync(node_path_1.default.resolve(templateDir, "package.json"))) {
            throw new Error(`Template package "${appTemplateName}" does not contain a package.json.`);
        }
        qcobjects_1.logger.debug(`[create] Template ${appTemplateName} unpacked at ${templateDir}`);
        return { templateDir, cleanup };
    }
    catch (e) {
        cleanup();
        if (e?.message && /^Could not|^Template|^Refusing/.test(e.message)) {
            throw e;
        }
        throw new Error(`Could not prepare template package "${appTemplateName}" in ${projectPath}: ${e?.message ?? e}`);
    }
};
const getPluginCommandsList = () => {
    return qcobjects_1.global.ClassesList?.filter((c) => c.packageName.startsWith("com.qcobjects.cli.commands."))
        .filter((p) => p.classFactory.name.endsWith("CommandHandler"));
};
exports.getPluginCommandsList = getPluginCommandsList;
class SwitchCommander extends qcobjects_1.InheritClass {
    choiceOption = {
        generateSw: (_appName, options) => {
            const dirPrefix = options.dir;
            const switchCommander = this;
            const appName = (typeof _appName === "undefined" || _appName === true) ? ("MyAppName") : (_appName);
            switchCommander.generateServiceWorker(appName, dirPrefix)
                .catch((e) => { qcobjects_1.logger.warn(`An error ocurred while creating service worker: ${e}`); });
        },
        create: (_appName, options) => {
            const switchCommander = this;
            const appName = (typeof _appName === "undefined" || _appName === true) ? ("MyAppName") : (_appName);
            let appTemplateName;
            if (options.createAmp) {
                appTemplateName = "qcobjects-ecommerce-amp";
            }
            else if (options.createPwa) {
                appTemplateName = "qcobjectsnewapp";
            }
            else if (options.createPhp) {
                appTemplateName = "qcobjectsnewphp";
            }
            else if (options.createCustom) {
                appTemplateName = options.createCustom;
            }
            else {
                appTemplateName = "qcobjectsnewapp";
            }
            const projectPath = node_path_1.default.resolve(qcobjects_1.CONFIG.get("projectPath", `${process.cwd()}/`));
            const _package_json_file = node_path_1.default.resolve(projectPath, "./package.json");
            qcobjects_1.CONFIG.set("qcobjectsnewapp_path", qcobjects_1.CONFIG.get("node_modules_path") + "/" + appTemplateName);
            qcobjects_1.logger.debug("_package_json_file: " + _package_json_file);
            (async () => {
                qcobjects_1.logger.info(`[create] Generating "${appName}" in ${projectPath} from template ${appTemplateName}...`);
                if (!node_fs_1.default.existsSync(_package_json_file)) {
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
                    const templatePackageJson = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.resolve(template.templateDir, "./package.json")).toString());
                    const appPackageJson = {
                        ...templatePackageJson,
                        name: appName,
                        version: "1.0.0",
                        repository: {}
                    };
                    node_fs_1.default.writeFileSync(_package_json_file, JSON.stringify(appPackageJson, null, 4));
                    qcobjects_1.logger.info("Good! App Templates was installed!");
                    console.log(`Starting to copy files from app template ${appTemplateName} to your project...`);
                    await switchCommander.copyTemplate(template.templateDir, projectPath);
                }
                finally {
                    template.cleanup();
                }
                qcobjects_1.logger.info("Installing dependencies... this can take a few minutes.");
                const install = await runCommand("npm", ["install", "--legacy-peer-deps"], projectPath);
                if (install.code !== 0) {
                    const hints = explainInstallFailure(install.output);
                    const details = (hints.length > 0) ? (`\n${hints.map((hint) => `  - ${hint}`).join("\n")}`) : ("");
                    throw new Error(`Dependency installation failed (npm exited with ${install.code}). ` +
                        `The application files were generated in ${projectPath}, but its dependencies are not installed.${details}`);
                }
                qcobjects_1.logger.info("Good! Your application is done. You can play with QCObjects now!");
                qcobjects_1.logger.info("I will create the SSL certificates now. It may take some time...");
                const localCreateCert = node_path_1.default.resolve(projectPath, "node_modules", ".bin", (process.platform.toLowerCase().startsWith("win")) ? ("qcobjects-createcert.cmd") : ("qcobjects-createcert"));
                const createCertCommand = node_fs_1.default.existsSync(localCreateCert) ? (localCreateCert) : ("qcobjects-createcert");
                const certificate = await runCommand(createCertCommand, [], projectPath, true);
                if (certificate.code !== 0) {
                    qcobjects_1.logger.warn("Test certificates could not be generated. Run `npm run createcert` in the app directory to retry.");
                }
                else {
                    qcobjects_1.logger.info("Test certificates generated");
                }
                try {
                    const githubService = (0, qcobjects_1.New)(qcobjects_1.Service);
                    githubService.url = "https://raw.githubusercontent.com/QCObjects/QCObjects/main/.gitignore";
                    githubService.headers = {
                        Accept: "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28",
                        "User-Agent": "qcobjects-cli"
                    };
                    githubService.done = () => { };
                    githubService.fail = () => { };
                    const loaded = await (0, qcobjects_1.serviceLoader)(githubService);
                    if (loaded && loaded.service && typeof loaded.service.template === "string") {
                        node_fs_1.default.writeFileSync(node_path_1.default.resolve(projectPath, "./.gitignore"), loaded.service.template);
                        qcobjects_1.logger.debug("Fetched .gitignore from the QCObjects repository.");
                    }
                }
                catch (e) {
                    qcobjects_1.logger.debug(`Could not fetch .gitignore from GitHub, skipping: ${e?.message ?? e}`);
                }
                try {
                    (0, node_child_process_1.execSync)("git init", { cwd: projectPath, stdio: "ignore" });
                    qcobjects_1.logger.debug("Git initialized.");
                }
                catch (e) {
                    qcobjects_1.logger.debug("Could not initialize git.");
                }
            })().catch((e) => {
                qcobjects_1.logger.error(`[create] ${e?.message ?? e}`);
                process.exitCode = 1;
            });
        },
        publish(_appName, _options) {
            qcobjects_1.logger.debug("publish is not yet implemented");
        },
        upgradeToEnterprise(_appName, _options) {
            const switchCommander = this;
            void enterprise_commands_1.QCObjectsEnterprise.upgrade(switchCommander);
        }
    };
    program;
    constructor() {
        super();
        this.program = commander_1.program;
    }
    async shellCommands(_shell_commands) {
        const results = [];
        for (const shell_command of _shell_commands) {
            const result = await new Promise((resolve, reject) => {
                qcobjects_1.logger.debug(shell_command);
                const child = (0, node_child_process_1.exec)(shell_command, (err, stdout, stderr) => {
                    if (!err) {
                        resolve(stdout);
                    }
                    else {
                        qcobjects_1.logger.debug(`[FAILED]: ${shell_command}`);
                        qcobjects_1.logger.debug(`${stderr}`);
                        reject(stderr);
                    }
                });
                child.stdout?.on("data", function (data) {
                    qcobjects_1.logger.info(data);
                });
            });
            results.push(result);
        }
        return results;
    }
    fileListRecursive(dir) {
        var instance = this;
        return (node_fs_1.default.statSync(dir).isDirectory())
            ? (Array.prototype.concat(...node_fs_1.default.readdirSync(dir).map((f) => instance.fileListRecursive(node_path_1.default.join(dir, f))))
                .filter((f) => {
                return !f.startsWith(".git")
                    && f.lastIndexOf(".DS_Store") == -1;
            }))
            : (dir);
    }
    register(email, phonenumber) {
        return new Promise(function (resolve, reject) {
            qcobjects_1.logger.info("I'm going to register your profile on the cloud...");
            const cloudClient = (0, qcobjects_1.New)(api_client_services_1.QuickCorpCloud, {
                apiMethod: "register",
                data: { email: email, phonenumber: phonenumber }
            });
            //        logger.debugEnabled = true;
            try {
            }
            catch (e) {
                console.log("\u{1F926} Something went wrong \u{1F926} when trying to register you in the cloud");
                reject(e);
            }
        });
    }
    generateServiceWorker(appName, dirPrefix = "./") {
        const writeContent = (component) => {
            const parsedText = component.parsedAssignmentText;
            qcobjects_1.logger.debug("Starting to write the sw file...");
            node_fs_1.default.writeFile(`${dirPrefix}/sw.js`, parsedText, (err) => {
                if (err) {
                    throw Error(err);
                }
                qcobjects_1.logger.info("Service Worker Generated");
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
        class ServiceWorkerComponent extends qcobjects_1.Component {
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
    copyTemplate(source, dest) {
        return new Promise((resolve, reject) => {
            const copyDir = (source, dest, exclude) => {
                source = node_path_1.default.resolve(source);
                dest = node_path_1.default.resolve(dest);
                const dname = node_path_1.default.basename(source);
                const dirExcluded = (exclude.includes(dname));
                const isDir = (d) => {
                    return (node_fs_1.default.existsSync(d) && node_fs_1.default.statSync(d).isDirectory()) ? (true) : (false);
                };
                const isFile = (d) => {
                    return (node_fs_1.default.existsSync(d) && node_fs_1.default.statSync(d).isFile()) ? (true) : (false);
                };
                if (isDir(source) && !dirExcluded) {
                    node_fs_1.default.mkdirSync(dest, { recursive: true });
                    const paths = node_fs_1.default.readdirSync(source, { withFileTypes: true });
                    const dirs = paths.filter((d) => d.isDirectory());
                    const files = paths.filter((f) => f.isFile());
                    ((paths, dirs, files, exclude) => {
                        files.map((f) => {
                            const sourceFile = node_path_1.default.resolve(source, f.name);
                            const destFile = node_path_1.default.resolve(dest, f.name);
                            const fileExcluded = exclude.includes(f.name);
                            if (isFile(sourceFile) && !fileExcluded) {
                                qcobjects_1.logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude.join(",")}...`);
                                node_fs_1.default.copyFileSync(sourceFile, destFile);
                                qcobjects_1.logger.debug(`[publish:static] Copying files from ${sourceFile} to ${destFile} excluding ${exclude.join(",")}...DONE!`);
                            }
                        });
                        dirs.map((d) => {
                            const sourceDir = node_path_1.default.resolve(source, d.name);
                            const destDir = node_path_1.default.resolve(dest, d.name);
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
                qcobjects_1.logger.info(`[create] Copying files from ${source} to ${dest} excluding ${exclude.join(",")}...`);
                copyDir(source, dest, (typeof exclude !== "undefined") ? (exclude) : ([]));
                resolve();
            }
            catch (e) {
                qcobjects_1.logger.warn(`Something went wrong trying to publish static files: ${e.message}`);
                reject(e);
            }
        });
    }
    initCommand() {
        const switchCommander = this;
        if (process.argv.length > 1) {
            qcobjects_1.logger.debug("Installing Commands...");
            switchCommander.program
                .version((0, defaultsettings_1.__get_version_string__)());
            switchCommander.program
                .command("create <appname>")
                .description("Creates an app with <appname>")
                .option("--pwa, --create-pwa", "Creates the progressive web app assets")
                .option("--amp, --create-amp", "Creates the accelerated mobile pages assets")
                .option("--php, --create-php", "Creates the PWA PHP assets")
                .option("--custom, --create-custom <templateappname>", "Creates an App from any NPM package template")
                .option("--tests, --create-tests", "Creates the test suite")
                .action(function (args, options) {
                switchCommander.choiceOption.create.call(switchCommander, args, options);
            });
            try {
                qcobjects_1.logger.debug("Loading Plugin Commands...");
                const importPluginCommands = (switchCommander) => {
                    return (0, exports.getPluginCommandsList)()?.map((pluginCommand) => {
                        try {
                            qcobjects_1.logger.debug(`Loading plugin ${pluginCommand.packageName}`);
                            const classFactory = pluginCommand.classFactory;
                            pluginCommand.plugin = new classFactory({ switchCommander: switchCommander });
                        }
                        catch (e) {
                            throw Error(`Something went wrong loading ${pluginCommand.packageName}`);
                        }
                        return pluginCommand;
                    });
                };
                importPluginCommands(switchCommander);
            }
            catch (e) {
                throw Error(`Something went wrong loading plugins: ${e.message}`);
            }
            switchCommander.program.command("publish <appname>")
                .description("Publishes an app with <appname>")
                .option("--pwa, --create-pwa", "Publishes the progressive web app assets")
                .option("--amp, --create-amp", "Publishes the accelerated mobile pages assets")
                .option("--php, --create-php", "Creates the PWA PHP assets")
                .option("--custom, --create-custom", "Creates an App from any NPM package template")
                .option("--tests, --create-tests", "Publishes the test suite")
                .action((args, options) => {
                switchCommander.choiceOption.publish.bind(switchCommander)(args, options);
            });
            switchCommander.program.command("upgrade-to-enterprise")
                .description("Upgrades to QCObjects Enterprise Edition")
                .action(function (args, options) {
                switchCommander.choiceOption.upgradeToEnterprise.call(switchCommander, args, options);
            });
            switchCommander.program.command("generate-sw <appname>")
                .option("-d, --dir <dirPrefix> ", "creates the service worker in a specific dir <dirPrefix>")
                .description("Generates the service worker <appname>")
                .action(function (args, options) {
                switchCommander.choiceOption.generateSw.call(switchCommander, args, options);
            });
            switchCommander.program.command("launch <appname>")
                .description("Launches the application")
                .action(function () {
                qcobjects_1.logger.info("Launching...");
                setTimeout(() => {
                    qcobjects_1.logger.info("Go to the browser and open https://localhost ");
                    qcobjects_1.logger.info("Press Ctrl-C to stop serving ");
                    (0, node_child_process_1.exec)("qcobjects-server", () => {
                    })
                        .stdout?.on("data", function (data) {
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
        }
        else {
            console.log("");
            console.log("Use:");
            console.log("  $ qcobjects-cli [command] --help");
            console.log("  For detailed information of a command ");
            console.log("");
            process.exit(0);
        }
    }
}
exports.SwitchCommander = SwitchCommander;
qcobjects_1.CONFIG.set("node_modules_path", "./node_modules/");
qcobjects_1.CONFIG.set("qcobjectsnewapp_path", qcobjects_1.CONFIG.get("node_modules_path") + "/qcobjectsnewapp");
(0, qcobjects_1.Package)("org.quickcorp.qcobjects.cli", [
    SwitchCommander
]);
(0, qcobjects_1.Export)(SwitchCommander);
//# sourceMappingURL=cli-main.js.map