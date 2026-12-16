/**
 * QCObjects Framework CLI
 * ________________
 *
 * Author: Jean Machuca <correojean@gmail.com>
 *
 * Cross Browser Javascript Framework for MVC Patterns
 * QCObjects is licensed under the MIT License
 * [LICENSE] (https://github.com/QCObjects/qcobjects-cli/blob/main/LICENSE.txt)
 *
 * Copyright (C) 2015 Jean Machuca,<correojean@gmail.com>
 *
 * Everyone is permitted to copy and distribute verbatim copies of this
 * license document, but changing it is not allowed.
*/
/*eslint no-unused-vars: "off"*/
/*eslint no-redeclare: "off"*/
/*eslint no-empty: "off"*/
/*eslint strict: "off"*/
/*eslint no-mixed-operators: "off"*/
/*eslint no-undef: "off"*/
"use strict";

// plugin commands here

export * as versionCommand from "./cli-commands-version";
export * as jiraCommand from "./cli-commands-jira";
export * as publishStatic from "./cli-commands-publish-static";
export * as buildTypescript from "./cli-commands-build-typescript";
export * as buildEsbuild from "./cli-commands-build-esbuild";
export * as buildFrontendService from "./cli-commands-build-frontend-service";
export * as buildFrontendComponent from "./cli-commands-build-frontend-component";
export * as buildProject from "./cli-commands-build-project";
export * as githubRelease from "./cli-commands-github-release";
export * as lintCommand from "./cli-commands-lint";