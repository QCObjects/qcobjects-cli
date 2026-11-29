#!/usr/bin/env node
// qcobjects: esm cjs compatibility
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";

const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import path from "path";
import "./defaultsettings.mjs";
import { CollabServer } from "./collab-server.mjs";
import { InheritClass, logger } from "qcobjects";
const absolutePath = path.resolve(__dirname, "./");
class Main extends InheritClass {
  static {
    __name(this, "Main");
  }
  constructor() {
    super();
    const app = new CollabServer();
    app.start();
    logger.debug("initialized");
  }
}
const __main__ = new Main();
//# sourceMappingURL=qcobjects-collab.mjs.map
