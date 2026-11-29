// qcobjects: esm cjs compatibility
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";

const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);
let exports = {};
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "path";
import fs from "fs";
import mime from "mime";
import { InheritClass, CONFIG, logger, New, Component, Package } from "qcobjects";
class FileDispatcher extends InheritClass {
  static {
    __name(this, "FileDispatcher");
  }
  scriptname;
  filename;
  pathname;
  headers;
  templateURI;
  template;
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
    var appTemplateInstance = this;
    appTemplateInstance.scriptname = typeof scriptname === "string" && scriptname ? scriptname : CONFIG.get("documentRootFileIndex", "index.html");
    appTemplateInstance.filename = appTemplateInstance.scriptname;
    const safePathname = typeof pathname === "string" ? pathname : "";
    appTemplateInstance.pathname = safePathname !== "" ? safePathname + "/" : "";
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
      fs.readFile(appTemplateInstance.templateURI, function(err, data) {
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
            "FILE NOT FOUND",
            "notfound.html",
            false
          );
          logger.debug("file not found");
        }
      });
    } else {
      appTemplateInstance.headers[":status"] = 200;
      appTemplateInstance.headers["content-type"] = mime.getType(appTemplateInstance.templateURI);
      appTemplateInstance.done(
        appTemplateInstance.headers,
        "",
        appTemplateInstance.templateURI,
        false
      );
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
      New(Component, {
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
        }) {
          appTemplateInstance.body = component.parsedAssignmentText;
          return Promise.resolve({
            request,
            component
          });
        }
      });
    } else {
      appTemplateInstance.body = source;
    }
    if ([
      ".png",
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
        appTemplateInstance.isTemplate()
      );
    } else {
      appTemplateInstance.done(
        {
          ":status": 403,
          "content-type": "text/plain"
        },
        "FORBIDDEN",
        "notfound.html",
        false
      );
    }
  }
  done(headers, body, templateURI = "", isTemplate = false) {
  }
}
(() => {
  "use strict";
  const absolutePath = path.resolve(__dirname, "./");
  Package("org.quickcorp.qcobjects.main.file", [
    FileDispatcher
  ]);
  exports = {
    FileDispatcher
  };
})();
export {
  FileDispatcher
};
//# sourceMappingURL=main-file.mjs.map
