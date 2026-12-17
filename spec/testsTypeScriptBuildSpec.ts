#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import ts from "typescript";
import { hasTypeScriptErrors } from "../src/typescript-diagnostics";

const repositoryRoot = path.resolve(__dirname, "..");
const temporaryDirectories: string[] = [];

const makeTypeScriptFixture = (source: string): string => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "qcobjects-typescript-build-"));
  temporaryDirectories.push(root);
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/index.ts"), source, "utf8");
  fs.writeFileSync(path.join(root, "tsconfig.json"), JSON.stringify({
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
  return root;
};

const runSourceCommand = (root: string, moduleName: string, commandName: string) => {
  const modulePath = path.join(repositoryRoot, "src", moduleName);
  const configPath = path.join(root, "tsconfig.json");
  const commanderPath = require.resolve("commander");
  const script = [
    `const { Command } = require(${JSON.stringify(commanderPath)});`,
    `const { CommandHandler } = require(${JSON.stringify(modulePath)});`,
    "const program = new Command();",
    "new CommandHandler({ switchCommander: { program } });",
    `program.parse([process.execPath, "qcobjects", ${JSON.stringify(commandName)}, ${JSON.stringify(configPath)}]);`
  ].join("\n");

  return spawnSync(process.execPath, [
    "--require", require.resolve("ts-node/register/transpile-only"),
    "--eval", script
  ], {
    cwd: root,
    env: {
      ...process.env,
      TS_NODE_PROJECT: path.join(repositoryRoot, "tsconfig.jasmine.json")
    },
    encoding: "utf8",
    timeout: 60000
  });
};

const combinedOutput = (result: ReturnType<typeof spawnSync>): string => `${result.stdout ?? ""}${result.stderr ?? ""}`;

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    const directory = temporaryDirectories.pop();
    if (directory) {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
});

describe("TypeScript diagnostic gates", () => {
  it("distinguishes errors and warnings and always rejects skipped emit", () => {
    const warning: ts.Diagnostic = {
      category: ts.DiagnosticCategory.Warning,
      code: 9999,
      file: undefined,
      start: undefined,
      length: undefined,
      messageText: "Warning only"
    };
    const error: ts.Diagnostic = { ...warning, category: ts.DiagnosticCategory.Error };

    expect(hasTypeScriptErrors([warning])).toBeFalse();
    expect(hasTypeScriptErrors([error])).toBeTrue();
    expect(hasTypeScriptErrors([], true)).toBeTrue();
  });

  it("fails transpile.js for source errors and succeeds for valid source", () => {
    const invalidRoot = makeTypeScriptFixture("const value: string = 42;\n");
    const invalid = spawnSync(process.execPath, [
      path.join(repositoryRoot, "transpile.js"),
      path.join(invalidRoot, "tsconfig.json")
    ], { cwd: invalidRoot, encoding: "utf8", timeout: 60000 });

    expect(invalid.error).toBeUndefined();
    expect(invalid.status).withContext(combinedOutput(invalid)).toBe(1);
    expect(combinedOutput(invalid)).toContain("TS2322");
    expect(combinedOutput(invalid)).not.toContain("Process exiting with code '0'");

    const validRoot = makeTypeScriptFixture("export const value: string = \"ok\";\n");
    const valid = spawnSync(process.execPath, [
      path.join(repositoryRoot, "transpile.js"),
      path.join(validRoot, "tsconfig.json")
    ], { cwd: validRoot, encoding: "utf8", timeout: 60000 });

    expect(valid.error).toBeUndefined();
    expect(valid.status).withContext(combinedOutput(valid)).toBe(0);
    expect(combinedOutput(valid)).toContain("Process exiting with code '0'");
  });

  it("fails the registered build:typescript command for source errors and accepts valid source", () => {
    const invalid = runSourceCommand(
      makeTypeScriptFixture("const value: string = 42;\n"),
      "cli-commands-build-typescript",
      "build:typescript"
    );

    expect(invalid.error).toBeUndefined();
    expect(invalid.status).withContext(combinedOutput(invalid)).toBe(1);
    expect(combinedOutput(invalid)).toContain("TS2322");
    expect(combinedOutput(invalid)).not.toContain("Process completed with code '0'");

    const valid = runSourceCommand(
      makeTypeScriptFixture("export const value: string = \"ok\";\n"),
      "cli-commands-build-typescript",
      "build:typescript"
    );

    expect(valid.error).toBeUndefined();
    expect(valid.status).withContext(combinedOutput(valid)).toBe(0);
    expect(combinedOutput(valid)).toContain("Process completed with code '0'");
  });

  it("stops frontend builders before bundling when compilation has errors", () => {
    for (const [moduleName, commandName] of [
      ["cli-commands-build-frontend-service", "build:frontend-service"],
      ["cli-commands-build-frontend-component", "build:frontend-component"]
    ]) {
      const result = runSourceCommand(
        makeTypeScriptFixture("const value: string = 42;\n"),
        moduleName,
        commandName
      );
      const output = combinedOutput(result);

      expect(result.error).withContext(commandName).toBeUndefined();
      expect(result.status).withContext(`${commandName}: ${output}`).toBe(1);
      expect(output).withContext(commandName).toContain("TS2322");
      expect(output).withContext(commandName).not.toContain("Bundling with esbuild");
      expect(output).withContext(commandName).not.toContain("Build completed successfully");
    }
  });

  it("stops frontend builders after declaration-only errors", () => {
    for (const [moduleName, commandName] of [
      ["cli-commands-build-frontend-service", "build:frontend-service"],
      ["cli-commands-build-frontend-component", "build:frontend-component"]
    ]) {
      const root = makeTypeScriptFixture([
        "export const Example = class {",
        "  private value: string = \"hidden\";",
        "};",
        ""
      ].join("\n"));
      fs.mkdirSync(path.join(root, "src/assets"), { recursive: true });
      fs.writeFileSync(path.join(root, "src/assets/example.txt"), "must not be copied", "utf8");

      const result = runSourceCommand(root, moduleName, commandName);
      const output = combinedOutput(result);

      expect(result.error).withContext(commandName).toBeUndefined();
      expect(result.status).withContext(`${commandName}: ${output}`).toBe(1);
      expect(output).withContext(commandName).toContain("TS4094");
      expect(output).withContext(commandName).toContain("Type declaration generation failed");
      expect(output).withContext(commandName).not.toContain("Build completed successfully");
      expect(fs.existsSync(path.join(root, "public/assets"))).withContext(commandName).toBeFalse();
    }
  }, 120000);

  it("builds valid frontend packages and their declarations", () => {
    for (const [moduleName, commandName] of [
      ["cli-commands-build-frontend-service", "build:frontend-service"],
      ["cli-commands-build-frontend-component", "build:frontend-component"]
    ]) {
      const root = makeTypeScriptFixture("export const value: string = \"ok\";\n");
      const result = runSourceCommand(root, moduleName, commandName);
      const output = combinedOutput(result);

      expect(result.error).withContext(commandName).toBeUndefined();
      expect(result.status).withContext(`${commandName}: ${output}`).toBe(0);
      expect(output).withContext(commandName).toContain("Build completed successfully");
      for (const artifact of [
        "public/cjs/index.cjs",
        "public/esm/index.mjs",
        "public/browser/index.js",
        "public/types/index.d.ts"
      ]) {
        expect(fs.existsSync(path.join(root, artifact))).withContext(`${commandName}: ${artifact}`).toBeTrue();
      }
    }
  }, 120000);
});
