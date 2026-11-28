"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileDispatcher = void 0;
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
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const mime_1 = __importDefault(require("mime"));
const qcobjects_1 = require("qcobjects");
class FileDispatcher extends qcobjects_1.InheritClass {
    scriptname;
    filename;
    pathname;
    headers;
    templateURI;
    template;
    constructor({ name = qcobjects_1.CONFIG.get("documentRootFileIndex"), template = "", templateURI = qcobjects_1.CONFIG.get("documentRootFileIndex"), headers = {}, body = "", filename = "", scriptname, pathname, done }) {
        super({
            name,
            template,
            templateURI,
            headers,
            body,
            filename,
            scriptname,
            pathname,
            done
        });
        var appTemplateInstance = this;
        appTemplateInstance.scriptname = typeof scriptname === "string" && scriptname ? scriptname : qcobjects_1.CONFIG.get("documentRootFileIndex", "index.html");
        appTemplateInstance.filename = appTemplateInstance.scriptname;
        const safePathname = typeof pathname === "string" ? pathname : "";
        appTemplateInstance.pathname = (safePathname !== "") ? (safePathname + "/") : ("");
        if (typeof appTemplateInstance.headers === "undefined") {
            appTemplateInstance.headers = {
                ":status": 500,
                "content-type": "text/html"
            };
        }
        const docRoot = qcobjects_1.CONFIG.get("documentRoot") || path_1.default.join(process.cwd(), "public");
        const resolvedURI = String(docRoot) + appTemplateInstance.pathname + appTemplateInstance.scriptname;
        appTemplateInstance.templateURI = resolvedURI.replace(/\/\//g, "/");
        appTemplateInstance.done = done.bind(appTemplateInstance);
        if (appTemplateInstance.isTemplate()) {
            fs_1.default.readFile(appTemplateInstance.templateURI, function (err, data) {
                qcobjects_1.logger.debug("reading data from " + appTemplateInstance.templateURI);
                if (typeof data !== "undefined") {
                    appTemplateInstance.template = data.toString();
                    appTemplateInstance._done();
                }
                else {
                    appTemplateInstance.headers = {
                        ":status": 404,
                        "content-type": "text/html"
                    };
                    appTemplateInstance.done(appTemplateInstance.headers, "FILE NOT FOUND", "notfound.html", false);
                    qcobjects_1.logger.debug("file not found");
                }
            });
        }
        else {
            appTemplateInstance.headers[":status"] = 200;
            appTemplateInstance.headers["content-type"] = mime_1.default.getType(appTemplateInstance.templateURI);
            appTemplateInstance.done(appTemplateInstance.headers, "", appTemplateInstance.templateURI, false);
        }
        qcobjects_1.logger.info("FileDispatcher initialized");
    }
    file_extension() {
        return this.filename.substr(this.filename.indexOf("."));
    }
    isTemplate() {
        return qcobjects_1.CONFIG.get("useTemplate") && (this.file_extension() == ".html" || this.file_extension() == ".tpl.html");
    }
    _done() {
        var appTemplateInstance = this;
        const source = appTemplateInstance.template;
        if (appTemplateInstance.isTemplate()) {
            ((0, qcobjects_1.New)(qcobjects_1.Component, {
                name: "static_source",
                template: source,
                cached: false,
                tplsource: "inline",
                data: {
                    title: "QCObjects"
                },
                done({ request, component }) {
                    appTemplateInstance.body = component.parsedAssignmentText;
                    return Promise.resolve({
                        request,
                        component
                    });
                }
            }));
        }
        else {
            appTemplateInstance.body = source;
        }
        if ([".png",
            ".jpg",
            ".jpeg",
            ".json",
            ".html",
            ".tpl.html",
            ".css",
            ".js",
            ".svg"
        ].includes(appTemplateInstance.file_extension())) {
            appTemplateInstance.headers["content-type"] = mime_1.default.getType(appTemplateInstance.templateURI);
            appTemplateInstance.headers["cache-control"] = qcobjects_1.CONFIG.get("cacheControl", "max-age=31536000");
            appTemplateInstance.done(appTemplateInstance.headers, appTemplateInstance.body, appTemplateInstance.templateURI, appTemplateInstance.isTemplate());
        }
        else {
            appTemplateInstance.done({
                ":status": 403,
                "content-type": "text/plain"
            }, "FORBIDDEN", "notfound.html", false);
        }
    }
    done(headers, body, templateURI = "", isTemplate = false) { }
}
exports.FileDispatcher = FileDispatcher;
(() => {
    "use strict";
    const absolutePath = path_1.default.resolve(__dirname, "./");
    (0, qcobjects_1.Package)("org.quickcorp.qcobjects.main.file", [
        FileDispatcher
    ]);
    exports = {
        FileDispatcher
    };
})();
//# sourceMappingURL=main-file.js.map