# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 2.7.x   | ✅        |
| < 2.7   | ❌        |

Only the latest `2.7.x` release receives security fixes. Please upgrade to the
most recent published version before reporting an issue.

## Reporting a Vulnerability

**Please do not open a public issue for a security vulnerability.**

This repository is a public repository with [GitHub Security Advisories](https://docs.github.com/en/code-security/security-advisories)
enabled. Use **"Report a vulnerability"** on the Security tab to submit a
private report.

If that route is unavailable, contact the maintainer directly at
`correojean@gmail.com` and encrypt the report with the maintainer's PGP key
(request it in the first message).

Please include:

- the affected version,
- a description of the issue and its impact,
- reproduction steps or a proof of concept,
- any suggested mitigation.

### What to expect

| Stage | Target |
| ----- | ------ |
| Acknowledgement | 3 business days |
| Initial assessment | 10 business days |
| Fix or mitigation plan | 30 business days |
| Public disclosure | Coordinated with the reporter, after a fix is published |

We will keep you updated throughout, and we will credit you in the release
notes unless you prefer to remain anonymous.

## Scope

The following are **in scope**:

- the `qcobjects-cli` package published to npm,
- the servers shipped in this package (`qcobjects-http-server`,
  `qcobjects-http2-server`, `qcobjects-gae-http-server`),
- the build commands (`build:frontend-service`, `build:frontend-component`),
- the CI/CD workflows in `.github/workflows/`.

The following are **out of scope**:

- findings that require an already-compromised host or credentials,
- missing hardening headers on the bundled HTTP servers when the server is
  exposed directly to the public internet (use a reverse proxy),
- vulnerabilities in dependencies without a demonstrated impact on this
  package — please report those upstream instead.

## Disclosure history

### 2026-11-29 — repository history rewrite

During a pre-publication audit of this repository, three categories of
credential material were found in the Git history and have been **removed from
every branch and tag**:

- a self-signed RSA-2048 `CN=localhost` development certificate and its
  private key (committed 2019, removed 2025),
- a Jira API token for the maintainer's account (introduced in 2020, reachable
  via the `v0.1.98` tag),
- a GitLab private token for an unrelated project (introduced in an old
  `package.json` `repository` block).

All three were rewritten out of history and the repository was re-published
with new commit and tag object IDs. The affected credentials must be treated
as compromised and rotated by their owners; scrubbing history does not
invalidate a credential that was already published.

A [gitleaks](https://github.com/gitleaks/gitleaks) scan now runs on every push
and pull request to prevent this from recurring.
