#!/usr/bin/env node
// qcobjects: esm cjs compatibility
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";

const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "path";
import { InheritClass, New, logger } from "qcobjects";
import "./defaultsettings.mjs";
import { HTTPServer } from "./main-http-gae-server.mjs";
const absolutePath = path.resolve(__dirname, "./");
class Main extends InheritClass {
  static {
    __name(this, "Main");
  }
  constructor() {
    super();
    const app = New(HTTPServer);
    app.start();
    logger.debug("initialized");
  }
}
const __main__ = new Main();
//# sourceMappingURL=qcobjects-gae-http-server.mjs.map
