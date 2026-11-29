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
