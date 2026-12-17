var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import ts from "typescript";
const collectTypeScriptDiagnostics = /* @__PURE__ */ __name((program, emitResult, configDiagnostics = []) => [
  ...configDiagnostics,
  ...ts.getPreEmitDiagnostics(program),
  ...emitResult.diagnostics
], "collectTypeScriptDiagnostics");
const hasTypeScriptErrors = /* @__PURE__ */ __name((diagnostics, emitSkipped = false) => emitSkipped || diagnostics.some((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error), "hasTypeScriptErrors");
const formatTypeScriptDiagnostic = /* @__PURE__ */ __name((diagnostic) => ts.formatDiagnostic(diagnostic, {
  getCanonicalFileName: /* @__PURE__ */ __name((fileName) => fileName, "getCanonicalFileName"),
  getCurrentDirectory: /* @__PURE__ */ __name(() => ts.sys.getCurrentDirectory(), "getCurrentDirectory"),
  getNewLine: /* @__PURE__ */ __name(() => ts.sys.newLine, "getNewLine")
}).trim(), "formatTypeScriptDiagnostic");
const reportTypeScriptDiagnostics = /* @__PURE__ */ __name((diagnostics, reportError, reportWarning) => {
  for (const diagnostic of diagnostics) {
    const message = formatTypeScriptDiagnostic(diagnostic);
    if (diagnostic.category === ts.DiagnosticCategory.Error) {
      reportError(message);
    } else {
      reportWarning(message);
    }
  }
}, "reportTypeScriptDiagnostics");
export {
  collectTypeScriptDiagnostics,
  formatTypeScriptDiagnostic,
  hasTypeScriptErrors,
  reportTypeScriptDiagnostics
};
//# sourceMappingURL=typescript-diagnostics.mjs.map
