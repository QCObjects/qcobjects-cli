"use strict";
var global = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var typescript_diagnostics_exports = {};
  __export(typescript_diagnostics_exports, {
    collectTypeScriptDiagnostics: () => collectTypeScriptDiagnostics,
    formatTypeScriptDiagnostic: () => formatTypeScriptDiagnostic,
    hasTypeScriptErrors: () => hasTypeScriptErrors,
    reportTypeScriptDiagnostics: () => reportTypeScriptDiagnostics
  });
  var import_typescript = __toESM(require("typescript"));
  const collectTypeScriptDiagnostics = /* @__PURE__ */ __name((program, emitResult, configDiagnostics = []) => [
    ...configDiagnostics,
    ...import_typescript.default.getPreEmitDiagnostics(program),
    ...emitResult.diagnostics
  ], "collectTypeScriptDiagnostics");
  const hasTypeScriptErrors = /* @__PURE__ */ __name((diagnostics, emitSkipped = false) => emitSkipped || diagnostics.some((diagnostic) => diagnostic.category === import_typescript.default.DiagnosticCategory.Error), "hasTypeScriptErrors");
  const formatTypeScriptDiagnostic = /* @__PURE__ */ __name((diagnostic) => import_typescript.default.formatDiagnostic(diagnostic, {
    getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
    getCurrentDirectory: /* @__PURE__ */ __name(() => import_typescript.default.sys.getCurrentDirectory(), "getCurrentDirectory"),
    getNewLine: /* @__PURE__ */ __name(() => import_typescript.default.sys.newLine, "getNewLine")
  }).trim(), "formatTypeScriptDiagnostic");
  const reportTypeScriptDiagnostics = /* @__PURE__ */ __name((diagnostics, reportError, reportWarning) => {
    for (const diagnostic of diagnostics) {
      const message = formatTypeScriptDiagnostic(diagnostic);
      if (diagnostic.category === import_typescript.default.DiagnosticCategory.Error) {
        reportError(message);
      } else {
        reportWarning(message);
      }
    }
  }, "reportTypeScriptDiagnostics");
  return __toCommonJS(typescript_diagnostics_exports);
})();
//# sourceMappingURL=typescript-diagnostics.js.map
