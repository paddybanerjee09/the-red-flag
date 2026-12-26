import ts from "typescript";

// Compile only local TS/TSX for the isolated file. The app uses Next's own compiler.
export default function compile(source) {
  return ts.transpileModule(source, {
    fileName: this.resourcePath,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    },
  }).outputText;
}
