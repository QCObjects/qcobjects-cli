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
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuickCorpCloud = void 0;
const qcobjects_1 = require("qcobjects");
class QuickCorpCloud extends qcobjects_1.Service {
    headers;
    url;
    basePath;
    data;
    constructor({ name = "quickcorp_cloud", external = true, useHTTP2 = true, cached = false, method = "post", headers = {
        "origin": "localhost",
        "content-type": "application/json"
    }, basePath = "https://cloud.quickcorp.org/", url = "", withCredentials = false }) {
        super({
            name,
            external,
            useHTTP2,
            cached,
            method,
            headers,
            basePath,
            url,
            withCredentials
        });
    }
    _new_(o) {
        // service instantiated
        this.headers["authorization"] = "Basic token";
        this.url = this.basePath + o.apiMethod;
        this.data = o.data;
    }
    done(service, standardResponse) {
        // service loaded
        qcobjects_1.logger.debug(standardResponse);
    }
    fail(e) {
        qcobjects_1.logger.debug(e);
    }
}
exports.QuickCorpCloud = QuickCorpCloud;
(0, qcobjects_1.Package)("org.quickcorp.qcobjects.api.client_services", [
    QuickCorpCloud
]);
//# sourceMappingURL=api-client_services.js.map