/* eslint-disable no-unused-vars */
import ts from "typescript";

export const collectTypeScriptDiagnostics = (
  program: ts.Program,
  emitResult: ts.EmitResult,
  configDiagnostics: readonly ts.Diagnostic[] = []
): ts.Diagnostic[] => [
  ...configDiagnostics,
  ...ts.getPreEmitDiagnostics(program),
  ...emitResult.diagnostics
];

export const hasTypeScriptErrors = (
  diagnostics: readonly ts.Diagnostic[],
  emitSkipped = false
): boolean => emitSkipped || diagnostics.some(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error);

export const formatTypeScriptDiagnostic = (diagnostic: ts.Diagnostic): string => ts.formatDiagnostic(diagnostic, {
  getCanonicalFileName: fileName => fileName,
  getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
  getNewLine: () => ts.sys.newLine
}).trim();

export const reportTypeScriptDiagnostics = (
  diagnostics: readonly ts.Diagnostic[],
  reportError: (message: string) => void,
  reportWarning: (message: string) => void
): void => {
  for (const diagnostic of diagnostics) {
    const message = formatTypeScriptDiagnostic(diagnostic);
    if (diagnostic.category === ts.DiagnosticCategory.Error) {
      reportError(message);
    } else {
      reportWarning(message);
    }
  }
};
