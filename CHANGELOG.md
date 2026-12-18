# Changelog 

This is an automatic Changelog history of versions generated using the command: **qcobjects v-changelog > CHANGELOG.md**

## v2.9.4

	- Add the FOSSA license-scan shield and large license report to the README

## v2.9.3

	- Fail TypeScript builds on configuration, pre-emit and emit Error
	  diagnostics, including frontend declaration generation, instead of
	  relying only on emitSkipped and accidentally reporting success
	- Add valid/invalid command regressions and a packed-consumer CI/publish
	  gate with skipLibCheck disabled and packed CJS exit-code smoke checks

## v2.9.2

	- Extend bounded registry and provenance retries to approximately ten
	  minutes so release metadata waits for npm propagation without weakening
	  tag, package, main, or attestation validation

## v2.9.1

	- Validate published versions through the direct registry metadata endpoint
	  with bounded propagation retries, preventing stale npm view 404s from
	  blocking release metadata after a successful npm publish

## v2.9.0

	- Add github:release for fail-closed synchronization of annotated tags,
	  main, npm provenance and GitHub Release metadata, with idempotent
	  no-op behavior, historical backfill, and post-publish CI integration

## v2.8.1

	- Install qcobjects and qcobjects-sdk as runtime dependencies while
	  retaining their peer ranges, allowing build:core to start in the
	  self-hosted Core repository where peer-only installation is insufficient

## v2.8.0

	- Centralize build governance with build:core, build:sdk and build:pwa
	  commands operating on the invoking project, including sequential
	  fail-fast stages, extracted declaration post-build resources, PWA
	  static/CSS/JS pipelines, external fixtures and command documentation

## v2.7.20

	- HTTP, HTTP/2 and GAE servers now fail closed on malformed request
	  pathnames with an intentional error instead of an unhandled TypeError,
	  while preserving the root path and existing valid-path behavior

## v2.7.19

	- README now documents every command of the CLI, with its options and
	  aliases, plus the installation, the shipped binaries, the plugin command
	  extension guide and the repository's own npm scripts

## v2.7.18

	- Maintenance release with refreshed package metadata and documentation

## v2.7.17

	- The browser bundle (public/browser) is now generated from the sources by
	  build-esbuild-esm.js and cleaned before every build, so it can no longer
	  drift away from src/. It was last regenerated in an old commit and was
	  not produced by any npm script
	- Removed build-esbuild.js: it was unreferenced by every npm script, it
	  duplicated the build configuration, and its require-to-import transform
	  produced broken ESM output. It shipped in the npm tarball

## v2.7.16

	- Fix the CodeQL alerts raised once the repository became public:
	  - js/regex-injection: the --dir-prefix value was interpolated into a
	    RegExp without escaping, so a prefix with metacharacters matched
	    unintended paths
	  - js/useless-regexp-character-escape: dropped redundant backslash escapes
	    in the route pattern replacement, the emitted pattern is unchanged
	  - js/incomplete-sanitization: version strings now strip every newline
	    instead of only the first one

## v2.7.15

	- CI: replaced the placeholder lint/test steps with real jobs and added a
	  gitleaks secret scan over the full history (.gitleaks.toml)
	- Added SECURITY.md with the private vulnerability reporting process
	- Removed the unused NPM_TOKEN repository secret; publishing stays on OIDC
	- package.json "files": the published tarball no longer ships .github/,
	  .cursor/, .opencode/, .pre-commit-config.yaml or .dockerignore
	- Fixed the "import" condition of the exports map: it pointed at public/mjs/,
	  a directory the build never emits. The 7 affected subpaths now resolve to
	  public/esm/ and "./types/*" is a types-only condition
	- Fixed the ESM build: relative imports now carry the .mjs extension, lazy
	  require() calls are backed by createRequire instead of being rewritten as
	  invalid nested imports, and __dirname/__filename/require/module/exports
	  get a CommonJS compatibility preamble. import "qcobjects-cli" now works
	  in native Node ESM.
	- commander and glob are now imported through their named exports, which
	  works in both the CommonJS and the ESM build

## v2.7.14

	- New command: qcobjects build:frontend-component <configFile> (alias build:fc)
	- Builds third-party frontend component packages: types + CJS + ESM + browser IIFE + assets
	- Options: --assets <dir>, --global-name <name>, --write-exports
	- Peer dependencies stay external: qcobjects and qcobjects-sdk are never bundled
	- --write-exports writes the package.json exports map (types/import/require) and drops the
	  "browser" IIFE field that bundlers cannot import
	- Rebuilt public/ artifacts so the published package matches the current sources
	  (HTTP/HTTP2/GAE scriptname-pathname guards, build:frontend-service command)

## v2.7.0

	- fix: adapt to core 2.7.0 (global.get/set → get/set, ClassesList via global alias, vm sandbox → globalThis)

## v2.6.2

	- New built-in lint command: qcobjects lint [targets...]
	- Ships QCObjects default ESLint 9 flat settings; app overrides via eslint.config.*
	- Bundled @typescript-eslint parser + plugin; legacy .eslintrc detection with migration warning
	- Runtime deps: eslint@9, globals@15, @typescript-eslint/eslint-plugin@8, @typescript-eslint/parser@8

## v2.6.1

	- Build fixes: unbalanced exec callback in create flow (unblocks esbuild + npm publish)

## v2.6.0

	- License migration LGPLv3 → MIT (LICENSE.txt, package.json, source headers)
	- See product-specs 09-license and 15-unified-vision-v3 (Phase 1)

## v0 -> v0.0

	- 
## v0 -> v0.1

	- ClassesList && ClassNamesList
	- Including --php option for qcobjects create
	- Inclussion of CHANGELOG file
	- New Version
	- PHP Support for QCObjects Server
	- PHP Support for QCObjects server
	- PHP support for QCObjects Server
	- adding interceptors
	- allowing {param} style in microservices paths
	- asynchronous exec of php
	- calling Microservice straight from the package to prevent scope issues
	- catch error message on fail to load config.json
	- collab repl
	- collab socket default name
	- config.json encryption for built-in server
	- cors
	- createAppCommandCustom
	- createcert
	- debugEnabled=false
	- dynamic settings
	- eslint && sync
	- features moved to enterprise edition
	- filter node_modules for creating sw
	- filter node_modules packages for create --pwa
	- fix
	- fix 404
	- fix cloud client services
	- fix dependencies
	- fix path for microservice
	- fix processObject CONFIG
	- fix repo
	- fix secret security issue
	- fix timeout handler headers
	- fix typo
	- fix versions
	- fixing command to work on non-win OS
	- fixing create command on Windows OS
	- fixing invalid command message and set logger.debugEnabled=false
	- fixing timeout handler to reduce overload
	- force cache reload and adding start_url
	- ignore certificates on .gitignore
	- info of possible urls in server
	- introducing devmode into config.json settings server side
	- list function for strings
	- migrate v-minor , v-major v-patch commands to a plugin command handler
	- openapi.json and openapi.yaml automatically generated backend
	- php input
	- prompt version
	- qcobjects collab
	- qcobjects-collab
	- qcobjects-collab commands
	- qcobjects-collab unix socket and http connections
	- qcobjects-collab: some fixes to the context and commands
	- route params for Microservice
	- routeParams for Microservice
	- semver
	- static files microservice
	- support for php microservice running over QCObjects Server
	- supported_methods for openapi
	- sync
	- timeout handler in HTTP2Server and GAE Server
	- update dependencies
	- updating version scripts...
	- updating version...
	- upgrade-to-enterprise
	- using ClassFactory to recover the Microservice Package
	- v-sync
	- version: fetch git tags before tagging
