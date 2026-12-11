import ts from 'typescript';
import site from '../../tsconfig.json';

type Read = (path: string) => string | undefined;

/**
 * The site's source aliases explainer code may import, each as the folder it reaches relative to
 * `src/explainers`, read from the site tsconfig's `paths`.
 */
export const ALIASES: Readonly<Record<string, string>> = Object.fromEntries(
  ['@brand/', '@pg/'].map((alias) => {
    const target = (site.compilerOptions.paths as Record<string, string[]>)[`${alias}*`]?.[0];
    if (target === undefined) throw new Error(`Source: the site tsconfig has no ${alias}* path`);
    return [alias, `../../${target.replace(/\*$/, '')}`];
  }),
);

/** The site tsconfig's other folder aliases, which explainer code may not import. */
const OTHERS = Object.keys(site.compilerOptions.paths)
  .filter((key) => key.endsWith('/*') && !(key.slice(0, -1) in ALIASES))
  .map((key) => key.slice(0, -1));

/** A bare specifier naming a package, as `react` or `@msb235/blits/lean`. */
const PACKAGE = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:\/|$)/i;

/** Reads actual relative and `@brand/*` or `@pg/*` dependencies, including literal dynamic imports and import types. */
function dependencies(path: string, code: string): string[] {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest);
  const deps: string[] = [];
  const add = (spec: ts.Node | undefined) => {
    if (!spec || !ts.isStringLiteralLike(spec)) return;
    const text = spec.text;
    if (/^\.{1,2}(?:\/|$)/.test(text)) {
      deps.push(text);
      return;
    }
    const alias = Object.keys(ALIASES).find((a) => text.startsWith(a));
    if (alias !== undefined) deps.push(text);
    else if (!PACKAGE.test(text) || OTHERS.some((other) => text.startsWith(other)))
      throw new Error(
        `Source: ${path} imports ${text}, which is neither relative, a package, nor @brand/* or @pg/*`,
      );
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
    new Error(`Source: ${from} imports ${spec}, which is not under src/explainers, @brand or @pg`);
  const alias = Object.keys(ALIASES).find((a) => spec.startsWith(a));
  const parts = alias === undefined ? from.split('/').slice(0, -1) : [];
  const raw = alias === undefined ? spec : `${ALIASES[alias]}${spec.slice(alias.length)}`;
  const request = raw.split(/[?#]/, 1)[0] ?? raw;
  for (const part of request.split('/')) {
    if (part === '..') {
      if (parts.length > 0 && parts.at(-1) !== '..') parts.pop();
      else parts.push('..');
    } else if (part !== '' && part !== '.') parts.push(part);
  }
  const bare = parts.join('/');
  if (bare.startsWith('../') && !Object.values(ALIASES).some((root) => `${bare}/`.startsWith(root)))
    throw missing();
  const stem = bare.replace(/\.jsx?$/, '');
  const prefix = bare ? `${bare}/` : '';
  const directory = request.endsWith('/') || request === '.' || request === '..';
  const indexes = [`${prefix}index.ts`, `${prefix}index.tsx`];
  const hit = (directory ? indexes : [bare, `${stem}.ts`, `${stem}.tsx`, ...indexes]).find(
    (path) => read(path) !== undefined,
  );
  if (hit === undefined) throw missing();
  return hit;
}

/**
 * The explainer's entry point and transitive in-site dependencies, once each, as paths relative to
 * `src/explainers`: a file reached through `@brand/*` or `@pg/*` starts with `../`.
 */
export function sourceFiles(entry: string, read: Read): string[] {
  const seen = new Set([entry]);
  for (const path of seen) {
    const code = read(path);
    if (code === undefined) throw new Error(`Source: no explainer at src/explainers/${path}`);
    if (path.endsWith('.css')) continue;
    for (const spec of dependencies(path, code)) seen.add(resolve(path, spec, read));
  }
  return [...seen];
}

/** A path `sourceFiles` returns, relative to the repository root. */
export function repoPathOf(path: string): string {
  const parts = ['site', 'src', 'explainers'];
  for (const part of path.split('/')) {
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}
