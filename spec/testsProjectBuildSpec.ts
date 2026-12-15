#!/usr/bin/env node
/* eslint-disable no-undef */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  assertProjectFiles,
  buildCoreProject,
  buildPwaProject,
  buildSdkProject,
  compileTypeScript,
  runBuildStages
} from "../src/project-build";
import { CommandHandler } from "../src/cli-commands-build-project";

const temporaryDirectories: string[] = [];

const makeFixture = (files: Record<string, string>): string => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "qcobjects-project-build-"));
  temporaryDirectories.push(root);
  for (const [fileName, contents] of Object.entries(files)) {
    const destination = path.join(root, fileName);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, contents, "utf8");
  }
  return root;
};

const packageJson = (name: string, gateScript: string): string => JSON.stringify({
  name,
  version: "1.0.0",
  scripts: {
    [gateScript]: "node -e \"void 0\""
  }
}, null, 2);

const libraryTsconfig = (): string => JSON.stringify({
  compilerOptions: {
    target: "ES2021",
    lib: ["ES2021", "DOM"],
    module: "NodeNext",
    moduleResolution: "NodeNext",
    rootDir: "src",
    outDir: "build",
    strict: true,
    skipLibCheck: true,
    declaration: false,
    sourceMap: true,
    baseUrl: ".",
    paths: { types: ["src/types/global/index.d.ts"] }
  },
  include: ["src/**/*"],
  exclude: ["node_modules", "public/types"]
}, null, 2);

const declarationTsconfig = (): string => JSON.stringify({
  extends: "./tsconfig.json",
  compilerOptions: {
    declaration: true,
    declarationMap: true,
    emitDeclarationOnly: true,
    composite: true,
    isolatedDeclarations: true,
    outFile: "public/types/index.d.ts"
  },
  include: ["src/**/*", "src/types/**/*"],
  exclude: ["src/**/*.mts", "src/**/*.cts", "node_modules", "public/types"]
}, null, 2);

const coreFixture = (): string => makeFixture({
  "package.json": packageJson("core-fixture", "coverage"),
  "tsconfig.json": libraryTsconfig(),
  "tsconfig.d.json": declarationTsconfig(),
  "src/QCObjects.ts": [
    "import type { PublicType } from \"types\";",
    "export class Example {",
    "  value: PublicType = { name: \"ok\" };",
    "}",
    ""
  ].join("\n"),
  "src/index.cts": "export { Example } from \"./QCObjects\";\n",
  "src/index.mts": "export { Example } from \"./QCObjects.js\";\n",
  "src/types/global/index.d.ts": "export declare interface PublicType { name: string; }\n"
});

const sdkFixture = (): string => makeFixture({
  "package.json": packageJson("sdk-fixture", "test"),
  "tsconfig.json": libraryTsconfig(),
  "tsconfig.d.json": declarationTsconfig(),
  "src/index.ts": "export const sdkValue: string = \"ok\";\n",
  "src/types/global/index.d.ts": "export declare interface UnusedSdkType { name: string; }\n"
});

const pwaFixture = (): string => makeFixture({
  "package.json": packageJson("pwa-fixture", "test"),
  "tsconfig.json": JSON.stringify({
    compilerOptions: {
      target: "ES2021",
      lib: ["ES2021", "DOM"],
      module: "CommonJS",
      rootDir: "src",
      outDir: "build",
      strict: true,
      skipLibCheck: true
    },
    include: ["src/**/*.ts"]
  }, null, 2),
  "src/index.html": "<!doctype html><html><body><script src=\"js/init.js\"></script></body></html>\n",
  "src/index-fallback.html": "<!doctype html><title>Offline</title>\n",
  "src/css/main.css": "body { color: #123456; }\n",
  "src/js/init.ts": "export const message: string = \"ready\";\nconsole.log(message);\n",
  "src/templates/components/card.html": "<div>Card</div>\n"
});

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    const directory = temporaryDirectories.pop();
    if (directory) {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
});

describe("centralized project builds", () => {
  it("registers build:core, build:sdk, and build:pwa", () => {
    const registeredCommands: string[] = [];
    const chainable: any = {
      allowExcessArguments: () => chainable,
      description: () => chainable,
      action: () => chainable
    };
    const switchCommander = {
      program: {
        command: (name: string) => {
          registeredCommands.push(name);
          return chainable;
        }
      }
    };

    const handler = new CommandHandler({ switchCommander });
    expect(registeredCommands).toEqual(["build:core", "build:sdk", "build:pwa"]);
    expect(typeof handler.choiceOption.build_core).toBe("function");
    expect(typeof handler.choiceOption.build_sdk).toBe("function");
    expect(typeof handler.choiceOption.build_pwa).toBe("function");
  });

  it("runs stages sequentially and stops after a failure", async () => {
    const calls: string[] = [];
    await expectAsync(runBuildStages("core", [
      { label: "first", run: () => { calls.push("first"); } },
      {
        label: "second",
        run: async () => {
          await Promise.resolve();
          calls.push("second");
        }
      }
    ])).toBeResolved();
    expect(calls).toEqual(["first", "second"]);

    calls.length = 0;
    await expectAsync(runBuildStages("sdk", [
      { label: "first", run: () => { calls.push("first"); } },
      { label: "failing", run: () => { throw new Error("intentional failure"); } },
      { label: "must not run", run: () => { calls.push("unexpected"); } }
    ])).toBeRejectedWithError("intentional failure");
    expect(calls).toEqual(["first"]);
  });

  it("fails closed for missing project inputs and TypeScript errors", () => {
    const emptyFixture = makeFixture({});
    expect(() => assertProjectFiles(emptyFixture, ["package.json", "src/index.ts"]))
      .toThrowError(/Missing: package.json, src\/index.ts/);

    const invalidFixture = makeFixture({
      "tsconfig.json": JSON.stringify({
        compilerOptions: { target: "ES2021", outDir: "build", strict: true },
        include: ["src/**/*.ts"]
      }),
      "src/index.ts": "const value: string = 42;\n"
    });
    expect(() => compileTypeScript(invalidFixture, "tsconfig.json"))
      .toThrowError(/TypeScript compilation failed/);

    expect(() => compileTypeScript(invalidFixture, "tsconfig.json", { failOnDiagnostics: false }))
      .not.toThrow();
  });

  it("builds Core artifacts from an external fixture with idempotent declarations", async () => {
    const root = coreFixture();
    await buildCoreProject(root);

    for (const artifact of [
      "public/cjs/index.cjs",
      "public/esm/index.mjs",
      "public/browser/QCObjects.js",
      "public/types/index.d.ts",
      "public/types/index.d.ts.map"
    ]) {
      expect(fs.existsSync(path.join(root, artifact))).withContext(artifact).toBeTrue();
    }
    const declarationPath = path.join(root, "public/types/index.d.ts");
    const firstDeclarations = fs.readFileSync(declarationPath, "utf8");
    expect(firstDeclarations).toContain('declare module "qcobjects"');
    expect(firstDeclarations).toContain('declare module "types"');
    expect(firstDeclarations).toContain("export interface PublicType");

    await buildCoreProject(root);
    const secondDeclarations = fs.readFileSync(declarationPath, "utf8");
    expect(secondDeclarations).toBe(firstDeclarations);
    expect(secondDeclarations.match(/declare module "qcobjects"/g)?.length).toBe(1);
  }, 120000);

  it("builds SDK artifacts and a single package declaration alias", async () => {
    const root = sdkFixture();
    await buildSdkProject(root);

    for (const artifact of [
      "public/cjs/index.cjs",
      "public/esm/index.mjs",
      "public/browser/index.js",
      "public/types/index.d.ts"
    ]) {
      expect(fs.existsSync(path.join(root, artifact))).withContext(artifact).toBeTrue();
    }
    const declarations = fs.readFileSync(path.join(root, "public/types/index.d.ts"), "utf8");
    expect(declarations.match(/declare module "qcobjects-sdk"/g)?.length).toBe(1);
    expect(declarations).not.toContain("export {};");
  }, 120000);

  it("builds a PWA from static sources through service-worker generation", async () => {
    const root = pwaFixture();
    await buildPwaProject(root);

    for (const artifact of [
      "build/js/init.js",
      "public/index.html",
      "public/css/main.css",
      "public/js/init.js",
      "public/templates/components/card.html",
      "public/sw.js"
    ]) {
      expect(fs.existsSync(path.join(root, artifact))).withContext(artifact).toBeTrue();
    }
    const serviceWorker = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
    expect(serviceWorker).toContain('const CACHE = "pwa-fixture-offline-page"');
    expect(serviceWorker).toContain('"index.html"');
    expect(serviceWorker).toContain('"js/init.js"');
    expect(serviceWorker).not.toContain('"sw.js"');
  }, 120000);
});
