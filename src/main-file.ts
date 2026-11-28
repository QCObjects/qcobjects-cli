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
import path from "path";
import fs from "fs";
import mime from "mime";

import { InheritClass, CONFIG, logger, New, Component, Package } from "qcobjects";

export class FileDispatcher extends InheritClass {
  scriptname: any;
  filename: any;
  pathname!: string;
  headers: any;
  templateURI!: string;
  template: any;
  constructor({
    name = CONFIG.get("documentRootFileIndex"),
    template = "",
    templateURI = CONFIG.get("documentRootFileIndex"),
    headers = {},
    body = "",
    filename = "",
    scriptname,
    pathname,
    done
  }: {
    name: string, template: string, templateURI: string, headers: any, body: string, filename: string,
    scriptname: any, pathname: any,
    done: (headers: any, body: any, templateURI?: string, isTemplate?: boolean) => any
  }) {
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

    var appTemplateInstance = this as FileDispatcher;
    appTemplateInstance.scriptname = typeof scriptname === "string" && scriptname ? scriptname : CONFIG.get("documentRootFileIndex", "index.html");
    appTemplateInstance.filename = appTemplateInstance.scriptname;
    const safePathname = typeof pathname === "string" ? pathname : "";
    appTemplateInstance.pathname = (safePathname !== "") ? (safePathname + "/") : ("");
    if (typeof appTemplateInstance.headers === "undefined") {
      appTemplateInstance.headers = {
        ":status": 500,
        "content-type": "text/html"
      };
    }
    const docRoot = CONFIG.get("documentRoot") || path.join(process.cwd(), "public");
    const resolvedURI = String(docRoot) + appTemplateInstance.pathname + appTemplateInstance.scriptname;
    appTemplateInstance.templateURI = resolvedURI.replace(/\/\//g, "/");
    appTemplateInstance.done = done.bind(appTemplateInstance);

    if (appTemplateInstance.isTemplate()) {
      fs.readFile(appTemplateInstance.templateURI, function (err: any, data: any) {
        logger.debug("reading data from " + appTemplateInstance.templateURI);
        if (typeof data !== "undefined") {
          appTemplateInstance.template = data.toString();
          appTemplateInstance._done();
        } else {
          appTemplateInstance.headers = {
            ":status": 404,
            "content-type": "text/html"
          };
          appTemplateInstance.done(
            appTemplateInstance.headers,
            "FILE NOT FOUND", "notfound.html", false);
          logger.debug("file not found");
        }
      });
    } else {
      appTemplateInstance.headers[":status"] = 200;
      appTemplateInstance.headers["content-type"] = mime.getType(appTemplateInstance.templateURI);
      appTemplateInstance.done(
        appTemplateInstance.headers,
        "", appTemplateInstance.templateURI, false);
    }

    logger.info("FileDispatcher initialized");

  }

  file_extension() {
    return this.filename.substr(this.filename.indexOf("."));
  }
  isTemplate() {
    return CONFIG.get("useTemplate") && (this.file_extension() == ".html" || this.file_extension() == ".tpl.html");
  }
  _done() {
    var appTemplateInstance = this;
    const source = appTemplateInstance.template;
    if (appTemplateInstance.isTemplate()) {

      (New(Component, {
        name: "static_source",
        template: source,
        cached: false,
        tplsource: "inline",
        data: {
          title: "QCObjects"
        },
        done({
          request,
          component
        }: { request: any, component: any }) {
          appTemplateInstance.body = component.parsedAssignmentText;
          return Promise.resolve({
            request,
            component
          });
        }
      }));

    } else {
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
      appTemplateInstance.headers["content-type"] = mime.getType(appTemplateInstance.templateURI);
      appTemplateInstance.headers["cache-control"] = CONFIG.get("cacheControl", "max-age=31536000");
      appTemplateInstance.done(
        appTemplateInstance.headers,
        appTemplateInstance.body,
        appTemplateInstance.templateURI,
        appTemplateInstance.isTemplate());
    } else {
      appTemplateInstance.done({
        ":status": 403,
        "content-type": "text/plain"
      },
        "FORBIDDEN", "notfound.html", false);
    }
  }
  done(headers: any, body: any, templateURI = "", isTemplate = false) { }

}


( () => {
  "use strict";

  const absolutePath = path.resolve(__dirname, "./");



  Package("org.quickcorp.qcobjects.main.file", [
    FileDispatcher
  ]);

  exports = {
    FileDispatcher
  };
})();