#!/usr/bin/env node
// qcobjects: esm cjs compatibility
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";

const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import "./defaultsettings.mjs";
import { HTTPServer } from "./main-http-server.mjs";
import { HTTP2Server } from "./main-http2-server.mjs";
import { CONFIG, InheritClass, New, logger } from "qcobjects";
(async () => {
  "use strict";
  const path = await import("path");
  const absolutePath = path.resolve(__dirname, "./");
  class Main extends InheritClass {
    static {
      __name(this, "Main");
    }
    constructor() {
      super();
      const _ServerClass_ = CONFIG.get("useLegacyHTTP", false) ? HTTPServer : HTTP2Server;
      const app = New(_ServerClass_);
      app.start();
      logger.debug("initialized");
    }
  }
  const __main__ = new Main();
})().catch((e) => console.error(e));
//# sourceMappingURL=qcobjects-http2-server.mjs.map
