"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportTypeScriptDiagnostics = exports.formatTypeScriptDiagnostic = exports.hasTypeScriptErrors = exports.collectTypeScriptDiagnostics = void 0;
/* eslint-disable no-unused-vars */
const typescript_1 = __importDefault(require("typescript"));
const collectTypeScriptDiagnostics = (program, emitResult, configDiagnostics = []) => [
    ...configDiagnostics,
    ...typescript_1.default.getPreEmitDiagnostics(program),
    ...emitResult.diagnostics
];
exports.collectTypeScriptDiagnostics = collectTypeScriptDiagnostics;
const hasTypeScriptErrors = (diagnostics, emitSkipped = false) => emitSkipped || diagnostics.some(diagnostic => diagnostic.category === typescript_1.default.DiagnosticCategory.Error);
exports.hasTypeScriptErrors = hasTypeScriptErrors;
const formatTypeScriptDiagnostic = (diagnostic) => typescript_1.default.formatDiagnostic(diagnostic, {
    getCanonicalFileName: fileName => fileName,
    getCurrentDirectory: () => typescript_1.default.sys.getCurrentDirectory(),
    getNewLine: () => typescript_1.default.sys.newLine
}).trim();
exports.formatTypeScriptDiagnostic = formatTypeScriptDiagnostic;
const reportTypeScriptDiagnostics = (diagnostics, reportError, reportWarning) => {
    for (const diagnostic of diagnostics) {
        const message = (0, exports.formatTypeScriptDiagnostic)(diagnostic);
        if (diagnostic.category === typescript_1.default.DiagnosticCategory.Error) {
            reportError(message);
        }
        else {
            reportWarning(message);
        }
    }
};
exports.reportTypeScriptDiagnostics = reportTypeScriptDiagnostics;
//# sourceMappingURL=typescript-diagnostics.js.map