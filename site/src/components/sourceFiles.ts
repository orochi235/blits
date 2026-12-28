import postcss from 'postcss';
import ts from 'typescript';
import site from '../../tsconfig.json';

type Dependency = { spec: string; raw?: boolean };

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

/** A bare specifier naming a package, as `react` or `@msb235/blits`. */
const PACKAGE = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:\/|$)/i;

function checkPackage(from: string, spec: string): void {
  if (spec.startsWith('@msb235/blits/'))
    throw new Error(`Source: ${from} must import blits as @msb235/blits, not ${spec}`);
  if (!PACKAGE.test(spec) || OTHERS.some((other) => spec.startsWith(other)))
    throw new Error(
      `Source: ${from} imports ${spec}, which is neither relative, a package, nor @brand/* or @pg/*`,
    );
}

/** Reads actual relative and `@brand/*` or `@pg/*` dependencies, including literal dynamic imports and import types. */
function dependencies(path: string, code: string): Dependency[] {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest);
  const deps: Dependency[] = [];
  const add = (spec: ts.Node | undefined) => {
    if (!spec || !ts.isStringLiteralLike(spec)) return;
    const text = spec.text;
    const query = new URLSearchParams(text.match(/\?([^#]*)/)?.[1]);
    // A URL import supplies an asset's address, not another source module.
    if (query.has('url')) return;
    if (relative(text)) {
      deps.push({ spec: text, raw: query.has('raw') });
      return;
    }
    const alias = aliasOf(text);
    if (alias !== undefined) deps.push({ spec: text, raw: query.has('raw') });
    else checkPackage(path, text);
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

const missing = (from: string, spec: string) =>
  new Error(`Source: ${from} imports ${spec}, which is not under src/explainers, @brand or @pg`);

const aliasOf = (spec: string) => Object.keys(ALIASES).find((alias) => spec.startsWith(alias));
const relative = (spec: string) => /^\.{1,2}(?:\/|$)/.test(spec);

function resolve(from: string, spec: string, read: Read): string | undefined {
  const alias = aliasOf(spec);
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
    throw missing(from, spec);
  const prefix = bare ? `${bare}/` : '';
  const directory = request.endsWith('/') || request === '.' || request === '..';
  // Prefer Vite's runtime choice where it differs from TypeScript. These are the extensions
  // available in the source inventory, in Vite's default order.
  const extensions = ['.js', '.ts', '.jsx', '.tsx', '.json'];
  const indexes = extensions.map((ext) => `${prefix}index${ext}`);
  const stem = bare.replace(/\.jsx?$/, '');
  const alternatives = bare.endsWith('.jsx')
    ? [`${stem}.tsx`]
    : bare.endsWith('.js')
      ? [`${stem}.ts`, `${stem}.tsx`]
      : extensions.map((ext) => bare + ext);
  const candidates = directory
    ? [...indexes, `${prefix}index.d.ts`]
    : [bare, ...alternatives, ...indexes, `${stem}.d.ts`, `${prefix}index.d.ts`];
  return candidates.find((path) => read(path) !== undefined);
}

/** Read the URL token at the start of a parsed import prelude, before any layer or media conditions. */
function cssDependencies(code: string): Dependency[] {
  const deps: Dependency[] = [];
  const quoted = /^(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')/;
  const skip = /^(?:\s|\/\*[\s\S]*?\*\/)*/;
  for (const node of postcss.parse(code).nodes) {
    if (node.type !== 'atrule' || node.name.toLowerCase() !== 'import') continue;
    const params = node.params.replace(skip, '');
    const url = /^url\(/i.exec(params);
    const token = url ? params.slice(url[0].length).replace(skip, '') : params;
    const string = quoted.exec(token);
    const spec = string?.[1] ?? string?.[2] ?? (url ? /^[^\s)]+/.exec(token)?.[0] : undefined);
    if (spec && !/^(?:[a-z][\w+.-]*:|[/#])/i.test(spec)) deps.push({ spec });
  }
  return deps;
}

/**
 * The explainer's entry point and transitive in-site dependencies, once each, as paths relative to
 * `src/explainers`: a file reached through `@brand/*` or `@pg/*` starts with `../`.
 */
export function sourceFiles(entry: string, read: Read): string[] {
  const seen = new Set([entry]);
  const modules = new Set(seen);
  for (const path of modules) {
    const code = read(path);
    if (code === undefined) throw new Error(`Source: no explainer at src/explainers/${path}`);
    if (path.endsWith('.json')) continue;
    const css = path.endsWith('.css');
    const deps = css ? cssDependencies(code) : dependencies(path, code);
    for (const { spec, raw } of deps) {
      const bare = css && !relative(spec) && aliasOf(spec) === undefined;
      const hit = resolve(path, bare ? `./${spec}` : spec, read);
      if (hit === undefined) {
        if (!bare) throw missing(path, spec);
        checkPackage(path, spec);
        continue;
      }
      seen.add(hit);
      if (!raw) modules.add(hit);
    }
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
