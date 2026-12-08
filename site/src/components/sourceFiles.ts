import ts from 'typescript';

type Read = (path: string) => string | undefined;

/** Reads actual relative dependencies, including literal dynamic imports and import types. */
function dependencies(path: string, code: string): string[] {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest);
  const deps: string[] = [];
  const add = (spec: ts.Node | undefined) => {
    if (spec && ts.isStringLiteralLike(spec) && /^\.{1,2}\//.test(spec.text)) deps.push(spec.text);
  };
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) add(node.moduleSpecifier);
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      add(node.arguments[0]);
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
      add(node.argument.literal);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return deps;
}

function resolve(from: string, spec: string, read: Read): string {
  const missing = () =>
    new Error(`Source: ${from} imports ${spec}, which is not under src/explainers`);
  const parts = from.split('/').slice(0, -1);
  for (const part of spec.split('/')) {
    if (part === '..') {
      if (parts.length === 0) throw missing();
      parts.pop();
    } else if (part !== '' && part !== '.') parts.push(part);
  }
  const bare = parts.join('/');
  const stem = bare.replace(/\.jsx?$/, '');
  const hit = [bare, `${stem}.ts`, `${stem}.tsx`, `${bare}/index.ts`, `${bare}/index.tsx`].find(
    (path) => read(path) !== undefined,
  );
  if (hit === undefined) throw missing();
  return hit;
}

/** The explainer's entry point and transitive in-site dependencies, once each. */
export function sourceFiles(entry: string, read: Read): string[] {
  const seen = new Set([entry]);
  for (const path of seen) {
    const code = read(path);
    if (code === undefined) throw new Error(`Source: no explainer at src/explainers/${path}`);
    for (const spec of dependencies(path, code)) seen.add(resolve(path, spec, read));
  }
  return [...seen];
}
