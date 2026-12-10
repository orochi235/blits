import { callArgs, prefixed } from './source.js';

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
function withTables(wgsl: string, tables: readonly PlacedTable[], base: string): string {
  if (tables.length === 0) return wgsl;
  const call = /(?<!\p{XID_Continue})table_([_\p{XID_Start}][_\p{XID_Continue}]*)\s*\(/gu;
  let out = '';
  let last = 0;
  for (let m = call.exec(wgsl); m !== null; m = call.exec(wgsl)) {
    const t = tables.find((x) => x.name === m[1]);
    if (t === undefined) continue;
    const { args, end } = callArgs(wgsl, m.index + m[0].length - 1);
    if (args.length !== 2 || args.includes(''))
      throw new Error(`blits: table_${t.name} takes two arguments, x and y`);
    const [x, y] = args.map((a) => withTables(a, tables, base));
    out += `${wgsl.slice(last, m.index)}blits_table(${base} + ${t.at}u, ${t.width}u, ${t.height}u, f32(${x}), f32(${y}))`;
    last = end;
    call.lastIndex = end;
  }
  return out + wgsl.slice(last);
}

export const TABLE_HELPER = `fn blits_table(at: u32, w: u32, h: u32, x: f32, y: f32) -> f32 {
  if (!(x >= 0.0 && x < f32(w) && y >= 0.0 && y < f32(h))) { return 0.0; }
  return values[at + u32(floor(y)) * w + u32(floor(x))];
}`;

function outside(name: string): never {
  throw new Error(
    `blits: ${name} is readable only in the shader body; pass the value into the helper`,
  );
}

/** Binds the runner's values after the author's helper declarations and calls are scoped. */
export function shaderBindings(
  body: string,
  helpers: string,
  params: readonly string[],
  tables: readonly PlacedTable[],
): (scoped: string) => string {
  const locals =
    /(?<!\p{XID_Continue})(?:let|const|var)(?!\p{XID_Continue})\s*(?:<[^>]*>\s*)?([_\p{XID_Start}][_\p{XID_Continue}]*)/gu;
  for (const [, name] of body.matchAll(locals))
    if (name === 'subject' || name === 'params' || name === 'out')
      throw new Error(
        `blits: a shader body cannot declare ${name}; it is reserved for shader bindings`,
      );
  const tableReads = /(?<!\p{XID_Continue})table_([_\p{XID_Start}][_\p{XID_Continue}]*)\s*\(/gu;
  const paramReads =
    /(?<![\p{XID_Continue}]|\.\s*)params\s*\.\s*([_\p{XID_Start}][_\p{XID_Continue}]*)/gu;
  for (const [, name] of helpers.matchAll(tableReads))
    if (tables.some((table) => table.name === name)) outside(`table_${name}`);
  for (const [, name] of helpers.matchAll(paramReads))
    if (name !== undefined && params.includes(name)) outside(`params.${name}`);
  const unused = (stem: string) => {
    while (body.includes(stem) || helpers.includes(stem)) stem += '_';
    return stem;
  };
  const base = unused('blits_table_base');
  const prefix = unused('params_');
  const declarations = params.map(
    (name, i) => `let ${prefix}${name} = values[blits_base + ${i}u];`,
  );
  if (tables.length > 0) declarations.push(`let ${base} = blits_base;`);
  const bind = (scoped: string) =>
    [...declarations, withTables(prefixed(scoped, prefix), tables, base)].join(' ');
  if (helpers.trim() !== '') return bind;
  const bound = bind(body);
  return () => bound;
}
