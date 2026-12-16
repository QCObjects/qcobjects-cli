#!/usr/bin/env node
"use strict";

const { runGithubRelease } = require("../public/cjs/github-release.js");

runGithubRelease({ tag: process.argv[2] })
  .then(url => {
    console.log(`[github:release] Release metadata synchronized: ${url}`);
  })
  .catch(error => {
    console.error(`[github:release] ${error?.message || error}`);
    process.exitCode = 1;
  });
