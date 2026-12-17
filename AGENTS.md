# qcobjects-cli

TypeScript CLI tool and HTTP/HTTP2 server for the [QCObjects](https://qcobjects.dev) framework.
Node >=22, npm >=10.

## Commands

| Action | Command |
|--------|---------|
| Install | `npm i --legacy-peer-deps` (peer deps don't auto-install on npm >=10) |
| Lint | `npm run lint` |
| Test (lint + jasmine) | `npm test` |
| Run jasmine only | `npm run test:jasmine` |
| Typecheck a packed consumer (run after build) | `npm run test:consumer-types` |
| Full build (types → CJS → ESM) | `npm run build` |
| Build CJS only (runs test first) | `npm run build:ts` |
| Build types only | `npm run build:ts-types` |
| Build ESM + browser IIFE | `npm run build:esbuild` |
| Build a Core project from its CWD | `qcobjects build:core` |
| Build an SDK project from its CWD | `qcobjects build:sdk` |
| Build a PWA app from its CWD | `qcobjects build:pwa` |
| Build frontend service package | `qcobjects build:frontend-service <configFile>` (alias `build:fs`) |
| Build frontend component package | `qcobjects build:frontend-component <configFile>` (alias `build:fc`) |
| Synchronize release metadata | `qcobjects github:release [tag]` |
| Dev server | `npm start` (aliases `qcobjects-shell`) |

## Architecture

- **CLI framework:** Commander (`src/cli-main.ts` — `SwitchCommander` class)
- **Commands** in `src/cli-commands-*.ts`, registered via `src/cli-commands.ts`
- **Servers:** HTTP (`src/main-http-server.ts`), HTTP/2 (`src/main-http2-server.ts`), GAE (`src/main-http-gae-server.ts`)
- **Build pipeline:** Custom `transpile.js` (TS compiler API) → CJS, then `build-esbuild-esm.js` → ESM + browser IIFE. `src/typescript-diagnostics.ts` provides the shared fatal-error policy for the TypeScript command handlers; configuration, pre-emit, and emit errors fail before later stages continue.
- **Centralized project builds:** `src/project-build.ts` owns sequential Core/SDK/PWA stages; `src/cli-commands-build-project.ts` registers their commands. Extracted declaration post-build resources live in `src/templates/project-builders/` and run with the invoking project as CWD.
- **Release metadata:** `src/github-release.ts` validates annotated tags, `main`, package versions, and npm provenance before creating an idempotent GitHub Release. `scripts/github-release.cjs` invokes the built implementation directly; Core/SDK/template delegate with `qcobjects github:release`.
- **Output:** `public/cjs/`, `public/esm/`, `public/browser/`, `public/types/`
- **Deno:** `deno.json` + `mod.ts` for Deno compatibility
- **Entrypoints:** `src/qcobjects-cli.ts` (CLI), `src/qcobjects-http{-2,}-server.ts` (servers), `src/qcobjects-shell.ts`, `src/qcobjects-collab.ts`
- **Source convention:** Most modules import `qcobjects` at top and use `InheritClass`, `Package()`, `Export()`, `CONFIG`, `logger`, `Component`, `Service`
- **Runtime framework imports:** `qcobjects` and `qcobjects-sdk` are both installed dependencies and peer dependencies, so the CLI also starts when invoked from the self-hosted Core repository
- **Plugin autodiscovery:** Scans `dependencies`/`devDependencies` for packages with `qcobjects-lib`, `qcobjects-handler`, `qcobjects-command` keywords

## Testing

- **Framework:** Jasmine v3.7, specs under `spec/`
- Verifies `qcobjects` version matches between `peerDependencies` and `devDependencies`; `testsProjectBuildSpec.ts` builds external Core/SDK/PWA fixtures, `testsTypeScriptBuildSpec.ts` exercises real diagnostic-gate processes with valid and invalid fixtures, and `testsGithubReleaseSpec.ts` covers metadata creation, idempotence, provenance, ancestry, and drift rejection with no real API writes
- `scripts/test-consumer-types.cjs` packs the current build into a temporary directory, installs it into a fresh consumer without repository `paths`, typechecks with `skipLibCheck: false`, and checks the packed CJS diagnostic gate with invalid/valid fixtures; it never publishes
- **Mock:** `tsconfig.jasmine.json` maps `qcobjects-sdk` → `spec/mocks/qcobjects-sdk.mock.ts` (file may not exist yet)
- Config: `stopSpecOnExpectationFailure: true`, `failSpecWithNoExpectations: true`, `random: false`

## Config & env

- `config.json` at root — **gitignored** (local dev only), default: `{"devmode":"debug"}`
- `src/defaultsettings.ts` — `$ENV(VAR)` template syntax resolved at runtime
- `process.env.PORT` overrides HTTP listen port
- Version tracked in `VERSION` file; CLI has built-in `v-patch`/`v-minor`/`v-major`/`v-sync`/`v-changelog` commands

## CI / Git

- **CI workflows**: `ci.yml` runs real jobs — `lint` (`npm run lint`), `test` (`npm run test:jasmine`), `type-surface` (full build plus `npm run test:consumer-types`) and `secret-scan` (gitleaks over the full history, config in `.gitleaks.toml`). `codeql-analysis.yml` is the CodeQL scan.
- Real publish: `.github/workflows/npmpublish.yml` — triggered by `v*.*.*` tags, uses OIDC (`id-token: write`), detects `-beta`/`-lts` suffix for npm dist-tag, runs the packed-consumer type gate before publication, then `release-metadata` creates the matching GitHub Release. Manual dispatch skips republication for backfills. No `NPM_TOKEN` secret exists.
- **Branch model:** `main` ← `development` ← `feature/*`/`fix/*`/`bugfix/*`. PRs into `development` auto-created on topic-branch push. PRs to `main` must come from `development`.
- **No rebase.** Use `git pull` (merge).
- **Postversion** is `"git push"` (branch only). Tag is pushed separately by `syncGit` to avoid duplicate CI.
- Version sync: `v-patch --git --npm` calls `npm version` internally (triggers `preversion`/`postversion`), then `syncGit` pushes VERSION commit + tag
- See `.opencode/instructions/git-workflow.md` for detailed git workflow rules.

## ESLint

- Uses `recommendedTypeChecked` but many core rules explicitly disabled (`no-explicit-any: off`, `no-unused-vars: off`, `no-var: off`, `no-unsafe-*: off`, etc.) — lint is permissive
- Ignores `**/*.js`, `spec/**/*`, `node_modules`
