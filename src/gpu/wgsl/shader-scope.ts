const IDENTIFIER = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;
const declarations = new Set(['fn', 'const', 'struct', 'alias', 'override', 'var']);
const keywordAttributes = new Set(['builtin', 'diagnostic', 'interpolate']);
const inputs = new Set(['out', 'subject', 'phase', 'pass_index', 'lag']);

/** Hoists the module directives at the beginning of one runner's authored helpers. */
export function shaderDirectives(src: string): { directives: string[]; declarations: string } {
  const pattern = /\s*(?:(enable|requires)\s+([^;]+)|diagnostic\s*\(([^;]*)\))\s*;/y;
  const directives: string[] = [];
  let end = 0;
  for (let match = pattern.exec(src); match !== null; match = pattern.exec(src)) {
    end = pattern.lastIndex;
    if (match[3] !== undefined) {
      const args = match[3].replace(/\s+/g, '').replace(/,$/, '');
      directives.push(`diagnostic(${args});`);
    } else {
      for (const feature of (match[2] ?? '').split(',')) {
        const name = feature.trim();
        if (name !== '') directives.push(`${match[1]} ${name};`);
      }
    }
  }
  return { directives, declarations: src.slice(end) };
}

function tokens(src: string): RegExpMatchArray[] {
  // Match whole numeric literals before looking for identifiers, including hex exponents and suffixes.
  const token =
    /0[xX](?:(?:[0-9a-fA-F]+\.[0-9a-fA-F]*|\.[0-9a-fA-F]+)(?:[pP][+-]?[0-9]+[fh]?)?|[0-9a-fA-F]+(?:[pP][+-]?[0-9]+[fh]?|[iu]?))|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?[fhiu]?|[_\p{XID_Start}][_\p{XID_Continue}]*|\S/gu;
  return [...src.matchAll(token)];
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
    let keywordArgs = false;
    for (const [i, match] of ts.entries()) {
      const token = match[0] as string;
      if (token === 'struct') structure = true;
      if (token === '}') structure = false;
      const previous = ts[i - 1]?.[0];
      const next = ts[i + 1]?.[0];
      if (token === '(' && ts[i - 2]?.[0] === '@' && keywordAttributes.has(previous ?? ''))
        keywordArgs = true;
      if (token === ')') keywordArgs = false;
      if (
        !symbols.has(token) ||
        previous === '.' ||
        previous === '@' ||
        keywordArgs ||
        (structure && next === ':') ||
        (body && ((inputs.has(token) && next !== '(') || (token === 'params' && next === '.')))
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
