const IDENTIFIER = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;
const declarations = new Set(['fn', 'const', 'struct', 'alias', 'override', 'var']);
const inputs = new Set(['out', 'subject', 'phase', 'pass_index', 'base', 'sub', 'lag']);

function tokens(src: string): RegExpMatchArray[] {
  return [...src.matchAll(/[_\p{XID_Start}][_\p{XID_Continue}]*|\S/gu)];
}

/** Finds the module declarations that belong to one shader's helpers. */
function symbolsOf(ts: readonly RegExpMatchArray[]): Set<string> {
  const symbols = new Set<string>();
  let depth = 0;
  for (let i = 0; i < ts.length; i++) {
    const token = ts[i]?.[0] as string;
    if (token === '{') depth++;
    else if (token === '}') depth--;
    if (depth !== 0 || !declarations.has(token)) continue;
    let next = i + 1;
    if (token === 'var' && ts[next]?.[0] === '<') {
      while (next < ts.length && ts[next]?.[0] !== '>') next++;
      next++;
    }
    const symbol = ts[next]?.[0];
    if (symbol !== undefined && IDENTIFIER.test(symbol)) symbols.add(symbol);
  }
  return symbols;
}

/** Namespaces module helpers and their uses, leaving attributes, members and the runner's inputs alone. */
export function shaderScope(src: string, stem: string, programs: readonly string[]) {
  const helperTokens = tokens(src);
  const symbols = symbolsOf(helperTokens);
  let prefix = stem;
  while (src.includes(prefix) || programs.some((body) => body.includes(prefix))) prefix += '_';

  const rename = (source: string, ts: readonly RegExpMatchArray[], body: boolean) => {
    let out = '';
    let from = 0;
    let structure = false;
    for (const [i, match] of ts.entries()) {
      const token = match[0] as string;
      if (token === 'struct') structure = true;
      if (token === '}') structure = false;
      const previous = ts[i - 1]?.[0];
      const next = ts[i + 1]?.[0];
      if (
        !symbols.has(token) ||
        previous === '.' ||
        previous === '@' ||
        (structure && next === ':') ||
        (body && inputs.has(token) && next !== '(')
      )
        continue;
      const at = match.index as number;
      out += source.slice(from, at) + prefix + token;
      from = at + token.length;
    }
    return out + source.slice(from);
  };

  return {
    helpers: rename(src, helperTokens, false),
    body: (body: string) => rename(body, tokens(body), true),
  };
}
