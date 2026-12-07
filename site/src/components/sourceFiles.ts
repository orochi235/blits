import ts from 'typescript';

type Read = (path: string) => string | undefined;

/** Reads actual relative imports and re-exports, including type-only declarations. */
function dependencies(path: string, code: string): string[] {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest);
  const deps: string[] = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    const spec = statement.moduleSpecifier;
    if (spec && ts.isStringLiteral(spec) && /^\.{1,2}\//.test(spec.text)) deps.push(spec.text);
  }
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
    } else if (part !== '.') parts.push(part);
  }
  const bare = parts.join('/');
  const hit = [bare, `${bare}.ts`, `${bare}.tsx`, `${bare}/index.ts`, `${bare}/index.tsx`].find(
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
