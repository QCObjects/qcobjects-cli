#!/usr/bin/env node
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path_1 = __importDefault(require("path"));
require("./defaultsettings");
const collab_server_1 = require("./collab-server");
const qcobjects_1 = require("qcobjects");
const absolutePath = path_1.default.resolve(__dirname, "./");
class Main extends qcobjects_1.InheritClass {
    constructor() {
        super();
        const app = new collab_server_1.CollabServer();
        app.start();
        qcobjects_1.logger.debug("initialized");
    }
}
const __main__ = new Main();
//# sourceMappingURL=qcobjects-collab.js.map