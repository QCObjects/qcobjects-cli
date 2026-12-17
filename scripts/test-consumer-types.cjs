#!/usr/bin/env node
"use strict";

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const repositoryRoot = path.resolve(__dirname, "..");
const npmCliPath = process.env.npm_execpath;
if (!npmCliPath) {
  throw new Error("Run this probe with npm run test:consumer-types so the npm CLI can be located.");
}
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "qcobjects-cli-consumer-types-"));

const run = (command, args, cwd) => {
  console.log(`[test:consumer-types] ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    shell: false,
    stdio: "inherit"
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} exited with code ${result.status ?? "unknown"}.`);
  }
};

try {
  console.log("[test:consumer-types] Packing the current build without running package scripts...");
  const pack = spawnSync(process.execPath, [
    npmCliPath,
    "pack",
    "--ignore-scripts",
    "--json",
    "--pack-destination", temporaryRoot
  ], {
    cwd: repositoryRoot,
    env: process.env,
    shell: false,
    encoding: "utf8"
  });
  if (pack.stderr) {
    process.stderr.write(pack.stderr);
  }
  if (pack.error) {
    throw pack.error;
  }
  if (pack.status !== 0) {
    process.stdout.write(pack.stdout || "");
    throw new Error(`npm pack exited with code ${pack.status ?? "unknown"}.`);
  }

  const packMetadata = JSON.parse(pack.stdout);
  // npm 10 returns an array, while newer npm releases return an object keyed by package name.
  const packResults = Array.isArray(packMetadata) ? packMetadata : Object.values(packMetadata);
  if (packResults.length !== 1 || !packResults[0].filename) {
    throw new Error("npm pack did not return exactly one tarball.");
  }
  const tarballPath = path.join(temporaryRoot, packResults[0].filename);
  const consumerRoot = path.join(temporaryRoot, "consumer");
  fs.mkdirSync(consumerRoot, { recursive: true });

  fs.writeFileSync(path.join(consumerRoot, "package.json"), JSON.stringify({
    name: "qcobjects-cli-consumer-types",
    private: true,
    type: "module"
  }, null, 2), "utf8");
  fs.writeFileSync(path.join(consumerRoot, "index.ts"), [
    'import type { Main } from "qcobjects-cli";',
    "export type ConsumerMain = Main;",
    ""
  ].join("\n"), "utf8");
  fs.writeFileSync(path.join(consumerRoot, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "NodeNext",
      moduleResolution: "NodeNext",
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      types: ["node"]
    },
    include: ["index.ts"]
  }, null, 2), "utf8");

  const typescriptVersion = require("typescript/package.json").version;
  const nodeTypesVersion = require("@types/node/package.json").version;
  run(process.execPath, [
    npmCliPath,
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--legacy-peer-deps",
    tarballPath,
    `typescript@${typescriptVersion}`,
    `@types/node@${nodeTypesVersion}`
  ], consumerRoot);

  run(process.execPath, [
    path.join(consumerRoot, "node_modules", "typescript", "bin", "tsc"),
    "--project", path.join(consumerRoot, "tsconfig.json")
  ], consumerRoot);
  console.log("[test:consumer-types] Packed consumer typecheck passed with skipLibCheck: false.");

  const installedPackageRoot = path.join(consumerRoot, "node_modules", "qcobjects-cli");
  const builtCommandPath = path.join(installedPackageRoot, "public", "cjs", "cli-commands-build-typescript.js");
  const commanderPath = require.resolve("commander", { paths: [consumerRoot] });
  const expectBuiltCommandStatus = (fixtureName, source, expectedStatus) => {
    const projectRoot = path.join(temporaryRoot, fixtureName);
    const configPath = path.join(projectRoot, "tsconfig.json");
    fs.mkdirSync(path.join(projectRoot, "src"), { recursive: true });
    fs.writeFileSync(path.join(projectRoot, "src/index.ts"), source, "utf8");
    fs.writeFileSync(configPath, JSON.stringify({
      compilerOptions: {
        target: "ES2021",
        module: "CommonJS",
        moduleResolution: "Node",
        rootDir: "src",
        outDir: "build",
        strict: true,
        skipLibCheck: false
      },
      include: ["src/**/*.ts"]
    }, null, 2), "utf8");

    const script = [
      `const { Command } = require(${JSON.stringify(commanderPath)});`,
      `const { CommandHandler } = require(${JSON.stringify(builtCommandPath)});`,
      "const program = new Command();",
      "new CommandHandler({ switchCommander: { program } });",
      `program.parse([process.execPath, "qcobjects", "build:typescript", ${JSON.stringify(configPath)}]);`
    ].join("\n");
    console.log(`[test:consumer-types] Packed CJS ${fixtureName}: expecting exit ${expectedStatus}.`);
    const result = spawnSync(process.execPath, ["--eval", script], {
      cwd: projectRoot,
      env: process.env,
      shell: false,
      stdio: "inherit"
    });
    if (result.error) {
      throw result.error;
    }
    if (result.status !== expectedStatus) {
      throw new Error(`Packed CJS ${fixtureName} exited with ${result.status ?? "unknown"}; expected ${expectedStatus}.`);
    }
  };

  expectBuiltCommandStatus("invalid-source", "const value: string = 42;\n", 1);
  expectBuiltCommandStatus("valid-source", "export const value: string = \"ok\";\n", 0);
  console.log("[test:consumer-types] Packed CJS diagnostic gates passed.");
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
