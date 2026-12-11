import {
  callArgs,
  declaredVariable,
  memberReceiver,
  prefixed,
  trimWgsl,
  wgslSpace,
  wgslTokens,
} from './source.js';

interface PlacedTable {
  name: string;
  width: number;
  height: number;
  at: number;
}

/**
 * Rewrites each `table_<name>(x, y)` into a call of the shared `blits_table`, with the table's
 * place in `values` and its size written in; helpers are shared across runners, so a table
 * cannot be a function of its own.
 */
function withTables(
  wgsl: string,
  tables: readonly PlacedTable[],
  base: string,
  lookup: string,
): string {
  if (tables.length === 0) return wgsl;
  const call = new RegExp(
    String.raw`(?<!\p{XID_Continue})table_([_\p{XID_Start}][_\p{XID_Continue}]*)${wgslSpace}*\(`,
    'gu',
  );
  let out = '';
  let last = 0;
  for (let m = call.exec(wgsl); m !== null; m = call.exec(wgsl)) {
    const t = tables.find((x) => x.name === m[1]);
    if (t === undefined) continue;
    const { args, end } = callArgs(wgsl, m.index + m[0].length - 1);
    if (args.length !== 2 || args.includes(''))
      throw new Error(`blits: table_${t.name} takes two arguments, x and y`);
    const [x, y] = args.map((a) => withTables(a, tables, base, lookup));
    out += `${wgsl.slice(last, m.index)}${lookup}(${base} + ${t.at}u, ${t.width}u, ${t.height}u, f32(${x}), f32(${y}))`;
    last = end;
    call.lastIndex = end;
  }
  return out + wgsl.slice(last);
}

const tableHelper = (name: string) => `fn ${name}(at: u32, w: u32, h: u32, x: f32, y: f32) -> f32 {
  if (!(x >= 0.0 && x < f32(w) && y >= 0.0 && y < f32(h))) { return 0.0; }
  return values[at + u32(floor(y)) * w + u32(floor(x))];
}`;

function outside(name: string): never {
  throw new Error(
    `blits: ${name} is readable only in the shader body; pass the value into the helper`,
  );
}

/** Only unresolved reads refer to the body bindings. Module functions and local settings are ordinary WGSL. */
function checkHelpers(
  helpers: string,
  params: readonly string[],
  tables: readonly PlacedTable[],
): void {
  if (params.length === 0 && tables.length === 0) return;
  const tokens = wgslTokens(helpers).map(([word]) => word);
  const ownTables = new Set(
    tokens.filter((_, i) => ['fn', 'struct', 'alias'].includes(tokens[i - 1] ?? '')),
  );
  const tableCalls = new Set(tables.map(({ name }) => `table_${name}`));
  let depth = 0;
  const moduleParams = tokens.some((word, i) => {
    if (word === '{') depth++;
    else if (word === '}') depth--;
    return depth === 0 && declaredVariable(tokens, i) === 'params';
  });
  const locals: boolean[] = [];
  let signature = false;
  let argument = false;
  let hidden = 0;
  for (const [i, word] of tokens.entries()) {
    const next = tokens[i + 1];
    const before = tokens[i - 1];
    if (word === 'fn') signature = true;
    else if (word === '{') {
      locals.push(argument);
      if (argument) hidden++;
      signature = false;
      argument = false;
    } else if (word === '}') {
      if (locals.pop()) hidden--;
    } else if (next === '(' && before !== 'fn' && tableCalls.has(word) && !ownTables.has(word)) {
      outside(word);
    } else if (
      !moduleParams &&
      declaredVariable(tokens, i) === 'params' &&
      locals.length > 0 &&
      !locals.at(-1)
    ) {
      locals[locals.length - 1] = true;
      hidden++;
    } else if (
      signature &&
      word === 'params' &&
      next === ':' &&
      (before === '(' || before === ',')
    ) {
      argument = true;
    } else if (
      !moduleParams &&
      hidden === 0 &&
      word === '.' &&
      memberReceiver(tokens, i)?.owner === 'params'
    ) {
      if (next !== undefined && params.includes(next)) outside(`params.${next}`);
    }
  }
}

/** Binds the runner's values after the author's helper declarations and calls are scoped. */
export function shaderBindings(
  body: string,
  helpers: string,
  params: readonly string[],
  tables: readonly PlacedTable[],
): { bind: (scoped: string) => string; table: string } {
  const words = wgslTokens(body).map(([word]) => word);
  const locals = new Set(words.map((_, i) => declaredVariable(words, i)));
  for (const name of ['subject', 'params', 'out'])
    if (locals.has(name))
      throw new Error(
        `blits: a shader body cannot declare ${name}; it is reserved for shader bindings`,
      );
  checkHelpers(helpers, params, tables);
  const unused = (stem: string) => {
    while (body.includes(stem) || helpers.includes(stem)) stem += '_';
    return stem;
  };
  const base = unused('blits_table_base');
  const prefix = unused('params_');
  let lookup = 'blits_table';
  while (locals.has(lookup)) lookup += '_';
  const table = tables.length === 0 ? '' : tableHelper(lookup);
  const declarations = params.map(
    (name, i) => `let ${prefix}${name} = values[blits_base + ${i}u];`,
  );
  if (tables.length > 0) declarations.push(`let ${base} = blits_base;`);
  const bind = (scoped: string) =>
    [...declarations, withTables(prefixed(scoped, prefix), tables, base, lookup)].join(' ');
  if (trimWgsl(helpers) !== '') return { bind, table };
  const bound = bind(body);
  return { bind: () => bound, table };
}
