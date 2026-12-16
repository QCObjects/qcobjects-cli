#!/usr/bin/env node
/* eslint-disable no-undef */
import { runGithubRelease } from "../src/github-release";
import { CommandHandler } from "../src/cli-commands-github-release";

const COMMIT = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const OTHER_COMMIT = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const RELEASE_URL = "https://github.com/QCObjects/QCObjects/releases/tag/v2.9.0";

type HarnessOptions = {
  eventName?: string;
  mainHead?: string;
  comparison?: string;
  existingRelease?: any;
  tagType?: string;
  packageVersion?: string;
  registryVersion?: string;
  provenanceCommit?: string;
};

const makeHarness = (options: HarnessOptions = {}) => {
  const calls: string[][] = [];
  const exec = (command: string, args: string[]): string => {
    calls.push([command, ...args]);
    if (command === "git") {
      if (args[0] === "describe") return "v2.9.0";
      if (args[0] === "cat-file") return options.tagType || "tag";
      if (args[0] === "rev-parse") return COMMIT;
      if (args[0] === "show") {
        return JSON.stringify({ name: "qcobjects", version: options.packageVersion || "2.9.0" });
      }
      if (args[0] === "tag") return "QCObjects 2.9.0";
    }
    if (command === "gh") {
      if (args[0] === "repo") return "QCObjects/QCObjects";
      if (args[0] === "api") {
        if (args[1].includes("/commits/main")) return options.mainHead || COMMIT;
        if (args[1].includes("/compare/")) return options.comparison || "identical";
        if (args[1].includes("/releases/tags/")) {
          if (options.existingRelease) return JSON.stringify(options.existingRelease);
          throw new Error("gh: Not Found (HTTP 404)");
        }
        if (args[1] === "repos/QCObjects/QCObjects/releases") return RELEASE_URL;
      }
    }
    if (command === "npm" && args[0] === "view") {
      return options.registryVersion || "2.9.0";
    }
    throw new Error(`Unexpected command: ${command} ${args.join(" ")}`);
  };

  const fetchJson = async (url: string) => {
    if (!url.includes("/-/npm/v1/attestations/")) {
      return { version: options.registryVersion || "2.9.0" };
    }
    const payload = Buffer.from(JSON.stringify({
      predicateType: "https://slsa.dev/provenance/v1",
      predicate: {
        buildDefinition: {
          resolvedDependencies: [{
            uri: "git+https://github.com/QCObjects/QCObjects@refs/tags/v2.9.0",
            digest: { gitCommit: options.provenanceCommit || COMMIT }
          }]
        }
      }
    })).toString("base64");
    return {
      attestations: [{ bundle: { dsseEnvelope: { payload } } }]
    };
  };

  return { calls, exec, fetchJson };
};

const run = (options: HarnessOptions = {}) => {
  const harness = makeHarness(options);
  return {
    harness,
    result: runGithubRelease({
      tag: "v2.9.0",
      env: {
        GITHUB_EVENT_NAME: options.eventName || "push",
        GITHUB_REPOSITORY: "QCObjects/QCObjects"
      },
      exec: harness.exec,
      fetchJson: harness.fetchJson
    })
  };
};

describe("github:release", () => {
  it("registers the Commander command", () => {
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
    expect(registeredCommands).toEqual(["github:release [tag]"]);
    expect(typeof handler.choiceOption.github_release).toBe("function");
  });

  it("creates metadata for the exact tag and provenance commit", async () => {
    const { harness, result } = run();
    await expectAsync(result).toBeResolvedTo(RELEASE_URL);
    const createCall = harness.calls.find(call => call[0] === "gh" && call[1] === "api" && call[2] === "repos/QCObjects/QCObjects/releases");
    expect(createCall).toBeDefined();
    expect(createCall).toContain("tag_name=v2.9.0");
    expect(createCall).toContain(`target_commitish=${COMMIT}`);
    expect(createCall).toContain("body=QCObjects 2.9.0");
  });

  it("is a no-op when equivalent metadata already exists", async () => {
    const { harness, result } = run({
      existingRelease: { target_commitish: COMMIT, html_url: RELEASE_URL }
    });
    await expectAsync(result).toBeResolvedTo(RELEASE_URL);
    expect(harness.calls.some(call => call[1] === "api" && call[2] === "repos/QCObjects/QCObjects/releases")).toBeFalse();
  });

  it("rejects an existing release with a different target", async () => {
    const { result } = run({
      existingRelease: { target_commitish: "main", html_url: RELEASE_URL }
    });
    await expectAsync(result).toBeRejectedWithError(/targets main, expected/);
  });

  it("rejects automatic metadata when main HEAD differs from the tag", async () => {
    const { result } = run({ mainHead: OTHER_COMMIT });
    await expectAsync(result).toBeRejectedWithError(/main HEAD is/);
  });

  it("rejects historical backfills outside main ancestry", async () => {
    const { result } = run({ eventName: "workflow_dispatch", comparison: "diverged" });
    await expectAsync(result).toBeRejectedWithError(/not an ancestor of main/);
  });

  it("allows a historical backfill behind main", async () => {
    const { result } = run({ eventName: "workflow_dispatch", comparison: "behind" });
    await expectAsync(result).toBeResolvedTo(RELEASE_URL);
  });

  it("rejects lightweight tags", async () => {
    const { result } = run({ tagType: "commit" });
    await expectAsync(result).toBeRejectedWithError(/is not annotated/);
  });

  it("rejects a package version that differs from the tag", async () => {
    const { result } = run({ packageVersion: "2.8.0" });
    await expectAsync(result).toBeRejectedWithError(/package.json .* declares 2.8.0/);
  });

  it("rejects a registry version that differs from the tag", async () => {
    const { result } = run({ registryVersion: "2.8.0" });
    await expectAsync(result).toBeRejectedWithError(/Registry metadata for qcobjects@2.9.0 reports 2.8.0/);
  });

  it("rejects npm provenance for a different commit", async () => {
    const { result } = run({ provenanceCommit: OTHER_COMMIT });
    await expectAsync(result).toBeRejectedWithError(/does not attest tag v2.9.0/);
  });
});
