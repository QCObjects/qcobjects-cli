"use strict";
var global = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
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
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var github_release_exports = {};
  __export(github_release_exports, {
    runGithubRelease: () => runGithubRelease
  });
  var import_node_child_process = require("node:child_process");
  const defaultFetchJson = /* @__PURE__ */ __name(async (url) => {
    const response = await fetch(url, {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      throw new Error(`GET ${url} failed with HTTP ${response.status}`);
    }
    return response.json();
  }, "defaultFetchJson");
  const wait = /* @__PURE__ */ __name((milliseconds) => {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
  }, "wait");
  const retry = /* @__PURE__ */ __name(async (operation, attempts = 12) => {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        if (attempt < attempts) {
          wait(1e4);
        }
      }
    }
    throw lastError;
  }, "retry");
  const required = /* @__PURE__ */ __name((value, label) => {
    if (!value) {
      throw new Error(`Missing ${label}.`);
    }
    return value;
  }, "required");
  const runGithubRelease = /* @__PURE__ */ __name(async (options = {}) => {
    const cwd = options.cwd || process.cwd();
    const env = options.env || process.env;
    const exec = options.exec || ((command, args) => (0, import_node_child_process.execFileSync)(command, args, {
      cwd,
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"]
    }).trim());
    const fetchJson = options.fetchJson || defaultFetchJson;
    const git = /* @__PURE__ */ __name((args) => exec("git", args), "git");
    const tag = options.tag || env.GITHUB_REF_NAME || git(["describe", "--tags", "--exact-match", "HEAD"]);
    if (!/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(tag)) {
      throw new Error(`Invalid version tag "${tag}". Expected vMAJOR.MINOR.PATCH with an optional suffix.`);
    }
    const tagType = git(["cat-file", "-t", tag]);
    if (tagType !== "tag") {
      throw new Error(`Tag ${tag} is not annotated. Create an annotated release tag before publishing release metadata.`);
    }
    const commit = git(["rev-parse", `${tag}^{commit}`]);
    if (!/^[0-9a-f]{40}$/.test(commit)) {
      throw new Error(`Could not resolve ${tag} to a full commit SHA.`);
    }
    const repository = required(
      env.GITHUB_REPOSITORY || exec("gh", ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]),
      "GitHub repository (set GITHUB_REPOSITORY or run from a GitHub checkout)"
    );
    const mainHead = exec("gh", ["api", `repos/${repository}/commits/main`, "--jq", ".sha"]);
    const eventName = env.GITHUB_EVENT_NAME || "manual";
    if (eventName === "push") {
      if (commit !== mainHead) {
        throw new Error(`Tag ${tag} resolves to ${commit}, but main HEAD is ${mainHead}. Refusing to publish metadata for a drifting tag.`);
      }
    } else {
      const comparison = exec("gh", ["api", `repos/${repository}/compare/${commit}...${mainHead}`, "--jq", ".status"]);
      if (comparison !== "identical" && comparison !== "behind") {
        throw new Error(`Tag ${tag} at ${commit} is not an ancestor of main at ${mainHead} (comparison: ${comparison}).`);
      }
    }
    const packageJson = JSON.parse(git(["show", `${commit}:package.json`]));
    const packageName = required(packageJson.name, "package.json name");
    const packageVersion = tag.slice(1);
    if (packageJson.version !== packageVersion) {
      throw new Error(`Tag ${tag} declares version ${packageVersion}, but package.json at ${commit} declares ${packageJson.version}.`);
    }
    const registryMetadata = await retry(() => fetchJson(
      `https://registry.npmjs.org/${packageName}/${packageVersion}`
    ));
    if (registryMetadata.version !== packageVersion) {
      throw new Error(`Registry metadata for ${packageName}@${packageVersion} reports ${registryMetadata.version || "an empty version"}.`);
    }
    const attestations = await retry(() => fetchJson(
      `https://registry.npmjs.org/-/npm/v1/attestations/${packageName}@${packageVersion}`
    ));
    const provenanceCommits = /* @__PURE__ */ new Set();
    for (const attestation of attestations.attestations || []) {
      const payload = attestation?.bundle?.dsseEnvelope?.payload;
      if (!payload) {
        continue;
      }
      const statement = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
      if (statement.predicateType !== "https://slsa.dev/provenance/v1") {
        continue;
      }
      for (const dependency of statement.predicate?.buildDefinition?.resolvedDependencies || []) {
        const gitCommit = dependency?.digest?.gitCommit;
        if (gitCommit && dependency?.uri?.includes(`refs/tags/${tag}`)) {
          provenanceCommits.add(gitCommit);
        }
      }
    }
    if (!provenanceCommits.has(commit)) {
      const detail = provenanceCommits.size > 0 ? Array.from(provenanceCommits).join(", ") : "none";
      throw new Error(`npm provenance for ${packageName}@${packageVersion} does not attest tag ${tag} at ${commit} (attested commits: ${detail}).`);
    }
    const notes = git(["tag", "-l", "--format=%(contents)", tag]) || `Release ${tag}`;
    const releasePath = `repos/${repository}/releases`;
    let existingRelease = null;
    try {
      existingRelease = JSON.parse(exec("gh", ["api", `${releasePath}/tags/${tag}`]));
    } catch (error) {
      if (!/404|Not Found/i.test(error?.message || String(error))) {
        throw error;
      }
    }
    if (existingRelease) {
      if (existingRelease.target_commitish !== commit) {
        throw new Error(`GitHub Release ${tag} targets ${existingRelease.target_commitish}, expected ${commit}. Refusing to overwrite mismatched metadata.`);
      }
      return existingRelease.html_url;
    }
    const prerelease = packageVersion.endsWith("-beta") ? "true" : "false";
    return exec("gh", [
      "api",
      releasePath,
      "-F",
      `tag_name=${tag}`,
      "-F",
      `target_commitish=${commit}`,
      "-F",
      `name=${tag}`,
      "-F",
      "draft=false",
      "-F",
      `prerelease=${prerelease}`,
      "-F",
      `body=${notes}`,
      "--jq",
      ".html_url"
    ]);
  }, "runGithubRelease");
  return __toCommonJS(github_release_exports);
})();
//# sourceMappingURL=github-release.js.map
