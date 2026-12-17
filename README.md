> **Official repository.** This is the maintained QCObjects CLI
> (MIT license). Normative specifications live in
> [QCObjects/product-specs](https://github.com/QCObjects/product-specs)
> ([docs](https://qcobjects.github.io/product-specs/)).
>
> ![logo](https://qcobjects.dev/qcobjects_01.png)
[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-cli.svg?type=shield)](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-cli?ref=badge_shield)

The QCObjects CLI is the command line companion of the
[QCObjects framework](https://qcobjects.dev). It scaffolds applications, compiles
TypeScript into CommonJS, ESM and browser bundles, lints your source with
QCObjects' own rules, drives semantic versioning, and runs the servers that host
QCObjects apps.

## Requirements

- Node.js >= 22
- npm >= 10

## Installation

Install it globally to get the `qcobjects` command:

```shell
npm install -g qcobjects-cli
```

Or run it without installing anything:

```shell
npx qcobjects-cli --help
```

`qcobjects` and `qcobjects-sdk` are installed as runtime dependencies and also
declared as peer dependencies. This preserves application version compatibility
while allowing the CLI to start inside the self-hosted Core repository, where a
peer-only installation cannot resolve the invoking package from `node_modules`.

### Binaries

| Command | Purpose |
|---------|---------|
| `qcobjects` (also `qco`, `qcobjects-cli`) | The CLI itself |
| `qcobjects-server` (also `qcobjects-http2-server`) | HTTP/2 server for QCObjects apps |
| `qcobjects-http-server` | HTTP/1.1 server |
| `qcobjects-gae-server` | Google App Engine server entry point |
| `qcobjects-shell` | Development shell server, used by `npm start` |
| `qcobjects-createcert` | Generates the self-signed localhost certificates |
| `qcobjects-collab` | Collaboration server entry point |

## Quick start

Create a new progressive web app:

```shell
> qcobjects create mynewapp --pwa
```

Create an accelerated mobile page app, a PHP app, or an app from any npm
template package:

```shell
> qcobjects create mynewapp --amp
> qcobjects create mynewapp --php
> qcobjects create mynewapp --custom my-template-package
```

`qcobjects create` copies the template into the current directory, runs
`npm init -y` and `npm install --legacy-peer-deps`, generates the test
certificates, drops in a `.gitignore` and initializes a git repository. The
server settings file lives in:

```shell
/etc/qcobjects/config.json
```

To check the status of the service:

```shell
> service qcobjects status
```

To start|stop|prestart the service:

```shell
> service qcobjects start
> service qcobjects stop
> service qcobjects restart
```

## Command reference

Every command below is registered by the CLI itself. Run
`qcobjects <command> --help` to see the authoritative option list for any of
them.

| Command | Alias | What it does |
|---------|-------|--------------|
| [`create`](#create-appname) | — | Scaffolds a new application from a template package |
| [`publish`](#publish-appname) | — | Publishes an application *(not implemented yet)* |
| [`generate-sw`](#generate-sw-appname) | — | Generates a service worker for a PWA |
| [`launch`](#launch-appname) | — | Starts the server for the app in the current directory |
| [`upgrade-to-enterprise`](#upgrade-to-enterprise) | — | Upgrades the project to QCObjects Enterprise Edition |
| [`build:typescript`](#buildtypescript-configfile) | `build:ts` | Compiles TypeScript with the given tsconfig |
| [`build:core`](#buildcore) | — | Runs the centralized QCObjects Core build in the current project |
| [`build:sdk`](#buildsdk) | — | Runs the centralized QCObjects SDK build in the current project |
| [`build:pwa`](#buildpwa) | — | Runs the centralized PWA application build in the current project |
| [`build:esbuild`](#buildesbuild) | `build:esb` | Builds CJS, ESM and browser bundles with esbuild |
| [`build:frontend-service`](#buildfrontend-service-configfile) | `build:fs` | Builds a frontend service package for npm |
| [`build:frontend-component`](#buildfrontend-component-configfile) | `build:fc` | Builds a frontend component package for npm |
| [`github:release`](#githubrelease-tag) | — | Synchronizes a GitHub Release with an annotated tag and its npm provenance |
| [`publish:static`](#publishstatic-source-dest) | — | Copies a directory tree to a destination |
| [`lint`](#lint-targets) | — | Lints JS/TS files with QCObjects' built-in ESLint rules |
| [`jira`](#jira-subcommand) | — | Reads the issue list from Jira Cloud |
| [`v-patch`](#versioning) | — | Bumps the patch version |
| [`v-minor`](#versioning) | — | Bumps the minor version |
| [`v-major`](#versioning) | — | Bumps the major version |
| [`v-sync`](#versioning) | — | Syncs the `VERSION` file with the latest git tag |
| [`v-changelog`](#versioning) | — | Prints a changelog built from the annotated tags |

Global options:

| Option | Description |
|--------|-------------|
| `-V, --version` | Prints the framework, SDK and CLI versions |
| `-h, --help` | Prints the help for the CLI or for a single command |

### `create <appname>`

Creates an application named `<appname>` in the current directory.

| Option | Description |
|--------|-------------|
| `--pwa`, `--create-pwa` | Creates the progressive web app assets (default template) |
| `--amp`, `--create-amp` | Creates the accelerated mobile page assets |
| `--php`, `--create-php` | Creates the PWA PHP assets |
| `--custom`, `--create-custom <templateappname>` | Creates the app from any npm package template |
| `--tests`, `--create-tests` | Reserved for the test-suite template; not consumed yet |

Each flag selects a different template package:

| Flag | Template package |
|------|------------------|
| `--pwa` (and the default) | `qcobjectsnewapp` |
| `--amp` | `qcobjects-ecommerce-amp` |
| `--php` | `qcobjectsnewphp` |
| `--custom <pkg>` | any npm package that ships an app template |

```shell
# PWA (default template)
qcobjects create mynewapp

# Accelerated mobile pages
qcobjects create mynewapp --amp

# PHP flavored PWA
qcobjects create mynewapp --php

# Your own template package
qcobjects create mynewapp --custom @my-org/my-template
```

The template is fetched as a plain tarball, so scaffolding never resolves the
template's dependency tree — it only needs Node on the machine.

### `publish <appname>`

Publishes an application named `<appname>`.

| Option | Description |
|--------|-------------|
| `--pwa`, `--create-pwa` | Publishes the progressive web app assets |
| `--amp`, `--create-amp` | Publishes the accelerated mobile page assets |
| `--php`, `--create-php` | Publishes the PWA PHP assets |
| `--custom`, `--create-custom <templateappname>` | Publishes an app from any npm package template |
| `--tests`, `--create-tests` | Publishes the test suite |

> **Not implemented yet.** The command is registered and accepts its options,
> but it currently only logs that it is not yet implemented.

### `generate-sw <appname>`

Generates a service worker (`sw.js`) for a progressive web app, listing every
file that should be cached.

| Option | Description |
|--------|-------------|
| `-d`, `--dir <dirPrefix>` | Creates the service worker in a specific directory |

Files that are never cached: `node_modules/`, `*.pem`, `*.sh`, `package*.json`,
dotfiles and `sw.js` itself.

```shell
qcobjects generate-sw mynewapp
qcobjects generate-sw mynewapp --dir ./public
```

Afterwards, point the framework at the generated file in your `init.js`:

```javascript
CONFIG.set('serviceWorkerURI', '/sw.js');
```

### `launch <appname>`

Launches the application: it starts `qcobjects-server` and tells you to open
`https://localhost` in a browser. Press `Ctrl-C` to stop serving.

```shell
qcobjects launch mynewapp
```

### `upgrade-to-enterprise`

Upgrades the current project to QCObjects Enterprise Edition.

```shell
qcobjects upgrade-to-enterprise
```

### `build:typescript <configFile>`

Builds TypeScript files using the specified config file. Useful when your
project keeps more than one `tsconfig`, for example a dedicated config for
tests.

```shell
qcobjects build:typescript tsconfig.json
```

Alias: `build:ts`.

Configuration errors, TypeScript `Error` diagnostics, and skipped emission exit
nonzero. Warning-only diagnostics remain visible without failing the build.

For this repository, `npm run test:consumer-types` verifies the built package
from a temporary consumer. Run it after `npm run build`; it packs the local
artifacts, installs that tarball without repository `paths` mappings, and runs
TypeScript with `skipLibCheck: false`. It also verifies that the packed CJS
`build:typescript` handler rejects invalid source and accepts valid source. The
probe does not publish the package.

### `build:core`

Runs the canonical QCObjects Core pipeline from the **current working
directory**. The command takes no arguments and does not install dependencies.

```json
{
  "scripts": {
    "build": "qcobjects build:core"
  }
}
```

The sequential stages are:

1. generate declarations with `tsconfig.d.json`;
2. run the project's `coverage` npm script;
3. compile `tsconfig.json`;
4. bundle `src/index.cts`, `src/index.mts`, and `src/QCObjects.ts` into
   `public/cjs/index.cjs`, `public/esm/index.mjs`, and
   `public/browser/QCObjects.js`;
5. add the package-named `qcobjects` declaration, its public `types` closure,
   and declaration-map mappings.

Core TypeScript diagnostics are fatal. The declaration post-processing is
idempotent, so repeated builds do not stack generated modules. The project must
provide the Core source entries, both tsconfigs, and a `coverage` script; the
CLI supplies the extracted declaration post-build resources.

### `build:sdk`

Runs the canonical QCObjects SDK pipeline from the **current working
directory**. The command takes no arguments and does not install dependencies.

```json
{
  "scripts": {
    "build": "qcobjects build:sdk"
  }
}
```

The sequential stages are declarations (`tsconfig.d.json`), the project's
`test` script, TypeScript (`tsconfig.json`), CJS/ESM/browser bundles from
`src/index.ts`, and idempotent `qcobjects-sdk` declaration post-processing.
Artifacts are written under `public/cjs`, `public/esm`, `public/browser`, and
`public/types`.

The SDK's legacy compiler policy is preserved: diagnostics are printed, but
only an emit-skipped result aborts compilation. Test, bundling, missing-input,
and post-processing failures are fatal and stop subsequent stages.

### `build:pwa`

Runs the canonical QCObjects PWA application pipeline from the **current
working directory**. The command takes no arguments and does not install
dependencies or run Parcel. A stamped app can delegate its normal build:

```json
{
  "scripts": {
    "build": "qcobjects build:pwa"
  }
}
```

The sequential stages are:

1. remove AppleDouble metadata, clean staged templates, and copy static files
   from `src/` to `build/` (excluding `js` directories and `.DS_Store`);
2. run the app's `test` script and compile `tsconfig.json`;
3. clean published templates and copy static files from `build/` to `public/`;
4. minify `build/css/**/*.css` into `public/css`;
5. bundle and minify `build/js/**/*.js` into `public/js` as browser IIFEs with
   `keepNames` enabled and Node builtins/`types` external;
6. generate `public/sw.js` from the CLI's PWA template and the published file
   list.

PWA TypeScript diagnostics retain the legacy visible-but-nonfatal policy unless
emission is skipped. Missing HTML/CSS/JS inputs, failed tests, failed bundling,
and service-worker write failures are fatal. The command writes only the
canonical `build/` and `public/` artifacts and the metadata cleanup targets;
it does not rewrite `package.json` or install packages.

### `build:esbuild`

Builds the project using esbuild for CommonJS, ESM and browser formats. It
takes no arguments and picks up every `src/**/*.ts` entry point.

```shell
qcobjects build:esbuild
```

Alias: `build:esb`.

### `build:frontend-service <configFile>`

Third-party packages that ship browser code (frontend services and frontend
components) need a build that produces an importable module for bundlers:
CommonJS, ESM, a browser (IIFE) bundle and type declarations, with `qcobjects`
left external.

Builds a QCObjects **frontend service package** — the shape used by packages
such as `@qcobjects/qcobjects-service-github`.

```shell
> qcobjects build:frontend-service tsconfig.json
```

Alias: `build:fs`.

### `build:frontend-component <configFile>`

Builds a QCObjects **frontend component package** — the shape used by packages
that ship UI components, controllers and their assets.

```shell
> qcobjects build:frontend-component tsconfig.json
```

Alias: `build:fc`.

| Option | Description |
|--------|-------------|
| `-a, --assets <dir>` | Directory with static assets to copy into the package output (default: `<rootDir>/assets`) |
| `-g, --global-name <name>` | Global name of the browser (IIFE) bundle (default: `QCObjectsComponent`) |
| `-w, --write-exports` | Update the `package.json` `exports` map to point at the built entry points |

Both frontend builds:

- compile TypeScript, then bundle with esbuild into `public/cjs/index.cjs`,
  `public/esm/index.mjs` and `public/browser/index.js`
- generate type declarations in `public/types/index.d.ts`
- fail on TypeScript `Error` diagnostics or skipped emission during compilation
  and declaration generation, before a later stage can report success
- keep `qcobjects` (and every declared peer dependency) **external** — the package never
  bundles the framework, the consuming app does
- `build:frontend-component` additionally copies the assets directory into
  `public/assets` and, with `--write-exports`, writes the `exports` map
  (`types` / `import` / `require`) and removes a `browser` field pointing at the IIFE
  global, which bundlers cannot import

### `publish:static <source> <dest>`

Publishes (copies) all files and directories from `<source>` to `<dest>`.

| Option | Description |
|--------|-------------|
| `-e`, `--exclude <excludePaths...>` | Exclude some paths or files |

```shell
qcobjects publish:static ./build ./dist
qcobjects publish:static ./build ./dist --exclude node_modules .gitignore
```

### `lint [targets...]`

Lints JS/TS files using built-in QCObjects settings. The default target is
`src/**/*.ts`.

| Option | Description |
|--------|-------------|
| `-f`, `--fix` | Automatically fix problems |
| `-c`, `--config <path>` | Use a specific eslint config file |

```shell
# Lint the default target
qcobjects lint

# Lint specific files and apply the fixes
qcobjects lint src/**/*.ts --fix

# Use your own flat config
qcobjects lint --config eslint.config.mjs
```

The built-in configuration parses TypeScript with `@typescript-eslint`, enables
browser, Node and CommonJS globals, and ignores `node_modules/`, `build/`,
`public/`, `dist/`, `coverage/` and `.git/`. If your project ships an
`eslint.config.js`, `eslint.config.mjs` or `eslint.config.cjs`, that file is
picked up automatically and the built-in defaults are only used as a fallback.
Legacy `.eslintrc` files are detected and reported, but not supported.

### `jira <subcommand>`

Jira Cloud integration. The only sub-command today is `issues`, which prints
the issue list of the configured project.

| Option | Description |
|--------|-------------|
| `-u`, `--from-user [username]` | User name |
| `-fp`, `--from-project <projectName>` | Project name |
| `-p`, `--pwd <password]` | Password |
| `-f`, `--format <format>` | Format (json, table) |

```shell
qcobjects jira issues
```

The credentials are read from the `jira` section of your `config.json`:

```json
{
  "jira": {
    "domain": "your-domain.atlassian.net",
    "username": "user@example.com",
    "auth_token": "your-api-token",
    "project": "PROJ"
  }
}
```

> The four flags above are accepted by the command, but the `issues`
> sub-command currently reads its credentials from `config.json`.

### `github:release [tag]`

Synchronizes GitHub Release metadata with an existing annotated version tag and
its published npm artifact. It does not bump versions, push tags, or republish
npm packages.

```shell
qcobjects github:release v2.9.0
```

With no `[tag]`, the command uses `GITHUB_REF_NAME` when set, otherwise the
annotated tag at the current `HEAD`. The command requires `GH_TOKEN` (or the
GitHub CLI's existing authentication) and uses `GITHUB_REPOSITORY` when set;
otherwise it discovers the repository from the current checkout.

Validation is fail-closed:

- the tag must be annotated and resolve to a full commit SHA;
- tag pushes require that SHA to equal current `main` HEAD;
- manual/backfill runs require it to be an ancestor of `main`;
- `package.json` at the tagged commit must match the tag version;
- the exact version must exist in npm (checked through the direct
  registry-version metadata endpoint with bounded retries of up to about ten
  minutes) and its provenance must attest the same `refs/tags/<tag>` and full
  commit SHA;
- an existing GitHub Release is a no-op only when `target_commitish` already
  matches that SHA; a different target is an error, never an overwrite.

Release notes come from the annotated tag body. `-beta` tags are marked as
prereleases; other tag suffixes retain the normal GitHub Release state. The CLI
package itself invokes `node ./scripts/github-release.cjs` directly. Core, SDK,
and app-template manifests delegate with `"github:release":
"qcobjects github:release"`, keeping this operational governance in the CLI
without invoking the CLI through itself.

In `npmpublish.yml`, `release-metadata` runs only after successful `publish-npm`.
Manual `workflow_dispatch` skips build/publication and validates the existing
npm artifact before creating metadata, so backfills never republish.

### Versioning

Version management is handled through the `VERSION` file at the project root.
Commands read from and write to this file, and can optionally sync changes to
`package.json` and git.

#### `v-patch [filename]`

Bumps the patch number (e.g., `1.2.3` → `1.2.4`). Default filename is `VERSION`.

| Option | Alias | Description |
|--------|-------|-------------|
| `--sync-git` | `--git` | Commit changes, tag, and push to git |
| `--sync-npm` | `--npm` | Also update `package.json` via `npm version` (implies `--git`) |
| `--commit-msg [message]` | `-m` | Custom commit message |

```shell
# Just bump the VERSION file
qcobjects v-patch

# Bump, commit, tag, and push
qcobjects v-patch --git -m "fix: resolve timeout issue"

# Bump VERSION + package.json, commit, tag, push
qcobjects v-patch --git --npm
```

#### `v-minor [filename]`

Bumps the minor number (e.g., `1.2.3` → `1.3.0`). Supports the same options as `v-patch`.

```shell
qcobjects v-minor --git -m "feat: add collaboration endpoints"
```

#### `v-major [filename]`

Bumps the major number (e.g., `1.2.3` → `2.0.0`). Supports the same options as `v-patch`.

```shell
qcobjects v-major --git --npm -m "breaking: migrate to new API"
```

#### `v-sync [filename]`

Reads the current version from `git describe` (latest tag), writes it to the `VERSION` file, updates `package.json` with `npm version`, commits, tags, and pushes.

| Option | Description |
|--------|-------------|
| `-m, --commit-msg [message]` | Commit message (default: `Synced Version v<version>`) |

```shell
qcobjects v-sync -m "sync after release merge"
```

#### `v-changelog`

Generates a changelog from annotated git tags, grouped by minor version, printed to stdout.

```shell
qcobjects v-changelog > CHANGELOG.md
```

#### Typical workflow

```shell
# 1. Bump the patch version and push everything
qcobjects v-patch --git --npm -m "your message"

# 2. CI publishes the new version to npm

# 3. Generate changelog for release notes
qcobjects v-changelog > CHANGELOG.md
```

### CI pipeline considerations

When using `v-patch --git --npm`, the command calls `npm version` internally. This triggers the `preversion` and `postversion` scripts in your `package.json`:

- **`preversion`** — runs before the version bump (e.g., tests)
- **`postversion`** — runs after the bump (e.g., `git push && git push --tags`)

After `npm version` finishes, `syncGit` creates a second commit for the `VERSION` file and calls `git push && git push --tags` again. This means the version tag is pushed **twice**, which can trigger duplicate CI pipeline runs.

#### Recommendations by setup

| Setup | Recommendation |
|-------|---------------|
| **GitHub Actions** (tag-triggered publish) | Set `postversion` to only push the branch: `"postversion": "git push"` |
| **GitLab CI / other CI** | Keep `"postversion": "git push && git push --tags"` — duplicate triggers are harmless |
| **Manual publish only** | Use `--git` without `--npm` to skip `npm version` entirely (no lifecycle scripts run) |

#### Avoid duplicates with `v-patch --git` (no `--npm`)

Without `--npm`, `npm version` is never called. Only the `VERSION` file is committed, a single tag is created, and a single `git push && git push --tags` runs. No duplicate tag push, no duplicate CI.

#### Example: qcobjects-cli

This repo uses GitHub Actions and configures `postversion` to push the branch only:

```json
"postversion": "git push"
```

The tag is still pushed once by `syncGit` after the `VERSION` file is committed.

## Extending the CLI

The CLI discovers its own commands from the packages listed in your
`dependencies` and `devDependencies`. A package becomes a command provider when
its `package.json` carries the `qcobjects-command` keyword:

```json
{
  "name": "my-qcobjects-commands",
  "keywords": ["qcobjects-command"]
}
```

The provider registers itself under a `com.qcobjects.cli.commands.*` package
name and exports a class whose name ends with `CommandHandler`. The class
receives the active commander in its constructor and registers the commands it
wants to expose:

```typescript
import { Package, InheritClass } from "qcobjects";

export class MyCommandHandler extends InheritClass {
  constructor({ switchCommander }: { switchCommander: any }) {
    super({ switchCommander });
    switchCommander.program
      .command("hello <name>")
      .description("Says hello to <name>")
      .action((name: string) => console.log(`Hello ${name}`));
  }
}

Package("com.qcobjects.cli.commands.hello", [MyCommandHandler]);
```

Autodiscovery is controlled by the `autodiscover` setting in `config.json`,
which is enabled by default and turns on every kind of discovery. The
per-kind overrides `autodiscover_commands`, `autodiscover_handlers` and
`autodiscover_libs` enable a single kind on their own.

## Development

Useful npm scripts of this repository:

| Script | What it does |
|--------|--------------|
| `npm run build` | Full build: types → CJS → ESM/browser bundles |
| `npm run build:ts` | Builds the CommonJS output (runs the tests first) |
| `npm run build:ts-types` | Builds the type declarations only |
| `npm run build:esbuild` | Builds the ESM and browser bundles |
| `npm run lint` | Lints `src/**/*.ts` with ESLint and applies the fixes |
| `npm run test:jasmine` | Runs the Jasmine spec suite |
| `npm test` | Lint + Jasmine |
| `npm start` | Starts the development shell server |
| `npm run cli:help` | Prints the CLI help |

## CLI help

The output of `qcobjects --help`:

```shell
Usage: qcobjects-cli [options] [command]

Options:
  -V, --version                                    output the version number
  -h, --help                                       display help for command

Commands:
  create [options] <appname>                       Creates an app with <appname>
  v-major [options] [filename]                     Semantic Versioning: Upgrade to a new major version
  v-minor [options] [filename]                     Semantic Versioning: Upgrade to a new minor version
  v-patch [options] [filename]                     Semantic Versioning: Upgrade to a new patch version
  v-sync [options] [filename]                      Semantic Versioning: Sync the version of NPM with version of GIT
  v-changelog                                      Semantic Versioning: Shows a changelog using Semantic Versioning
  jira [options] <subcommand>                      Jira Integration:
                              Sub-Commands can be:
                                  issues: To get the issues list from JIRA

  publish:static [options] <source> <dest>         Publishes (copy) all files and directories from source to dest
  build:typescript <configFile>                    Builds TypeScript files using the specified config file
  build:ts <configFile>                            Alias for build:typescript - Builds TypeScript files using the specified config file
  build:core                                       Builds a QCObjects Core project from the current working directory
  build:sdk                                        Builds a QCObjects SDK project from the current working directory
  build:pwa                                        Builds a QCObjects PWA application from the current working directory
  build:esbuild                                    Builds the project using esbuild for CJS, ESM, and browser formats
  build:esb                                        Alias for build:esbuild - Builds the project using esbuild
  build:frontend-service <configFile>              Builds a QCObjects frontend service package (types + CJS + ESM + browser)
  build:fs <configFile>                            Alias for build:frontend-service - Builds a QCObjects frontend service package
  build:frontend-component [options] <configFile>  Builds a QCObjects frontend component package (types + CJS + ESM + browser + assets)
  build:fc [options] <configFile>                  Alias for build:frontend-component - Builds a QCObjects frontend component package
  github:release [tag]                             Synchronizes a GitHub Release with an annotated tag and its npm provenance
  lint [options] [targets...]                      Lints JS/TS files using built-in QCObjects settings. Default target: src/**/*.ts
  publish [options] <appname>                      Publishes an app with <appname>
  upgrade-to-enterprise                            Upgrades to QCObjects Enterprise Edition
  generate-sw [options] <appname>                  Generates the service worker <appname>
  launch <appname>                                 Launches the application
  help [command]                                   display help for command

Use:
  $ qcobjects-cli [command] --help
  For detailed information of a command
```

## License

MIT — see [LICENSE.txt](LICENSE.txt). Security reports are handled as described
in [SECURITY.md](SECURITY.md).


[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-cli.svg?type=large)](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-cli?ref=badge_large)