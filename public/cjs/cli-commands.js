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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.lintCommand = exports.githubRelease = exports.buildProject = exports.buildFrontendComponent = exports.buildFrontendService = exports.buildEsbuild = exports.buildTypescript = exports.publishStatic = exports.jiraCommand = exports.versionCommand = void 0;
// plugin commands here
exports.versionCommand = __importStar(require("./cli-commands-version"));
exports.jiraCommand = __importStar(require("./cli-commands-jira"));
exports.publishStatic = __importStar(require("./cli-commands-publish-static"));
exports.buildTypescript = __importStar(require("./cli-commands-build-typescript"));
exports.buildEsbuild = __importStar(require("./cli-commands-build-esbuild"));
exports.buildFrontendService = __importStar(require("./cli-commands-build-frontend-service"));
exports.buildFrontendComponent = __importStar(require("./cli-commands-build-frontend-component"));
exports.buildProject = __importStar(require("./cli-commands-build-project"));
exports.githubRelease = __importStar(require("./cli-commands-github-release"));
exports.lintCommand = __importStar(require("./cli-commands-lint"));
//# sourceMappingURL=cli-commands.js.map