import {
  declaredVariable,
  memberReceiver,
  templateClose,
  trimWgsl,
  wgslSpace,
  wgslTokens,
} from './source.js';

const IDENTIFIER = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;
const declarations = new Set(['fn', 'const', 'struct', 'alias', 'override', 'var']);
const keywordAttributes = new Set(['builtin', 'diagnostic', 'interpolate']);
const inputs = new Set(['out', 'subject', 'phase', 'pass_index', 'lag']);

export const SEVERITIES = ['off', 'info', 'warning', 'error'] as const;

export interface Diagnostic {
  readonly rule: string;
  readonly severity: (typeof SEVERITIES)[number];
}

/** Hoists the module directives at the beginning of one runner's authored helpers. */
export function shaderDirectives(src: string): {
  directives: (string | Diagnostic)[];
  declarations: string;
} {
  const pattern = new RegExp(
    String.raw`${wgslSpace}*(?:(enable|requires)${wgslSpace}+([^;]+)|diagnostic${wgslSpace}*\(([^;]*)\))${wgslSpace}*;`,
    'y',
  );
  const directives: (string | Diagnostic)[] = [];
  let end = 0;
  for (let match = pattern.exec(src); match !== null; match = pattern.exec(src)) {
    end = pattern.lastIndex;
    if (match[3] !== undefined) {
      const args = match[3].replace(new RegExp(wgslSpace, 'g'), '').replace(/,$/, '');
      const [level, rule, ...extra] = args.split(',');
      const severity = SEVERITIES.find((value) => value === level);
      if (rule && severity !== undefined && extra.length === 0) directives.push({ rule, severity });
      else directives.push(`diagnostic(${args});`);
    } else {
      for (const feature of (match[2] ?? '').split(',')) {
        const name = trimWgsl(feature);
        if (name !== '') directives.push(`${match[1]} ${name};`);
      }
    }
  }
  return { directives, declarations: src.slice(end) };
}

/** Finds the module declarations that belong to one shader's helpers. */
function symbolsOf(ts: readonly RegExpMatchArray[]): Set<string> {
  const symbols = new Set<string>();
  let depth = 0;
  const words = ts.map(([word]) => word);
  for (const [i, token] of words.entries()) {
    if (token === '{') depth++;
    else if (token === '}') depth--;
    if (depth !== 0 || !declarations.has(token)) continue;
    const symbol = token === 'var' ? declaredVariable(words, i) : words[i + 1];
    if (symbol !== undefined && IDENTIFIER.test(symbol)) symbols.add(symbol);
  }
  return symbols;
}

/** Namespaces module helpers and their uses, leaving attributes, members and the runner's inputs alone. */
export function shaderScope(src: string, stem: string, programs: readonly string[]) {
  const helperTokens = wgslTokens(src);
  const symbols = symbolsOf(helperTokens);
  let prefix = stem;
  while (src.includes(prefix) || programs.some((body) => body.includes(prefix))) prefix += '_';

  const rename = (
    source: string,
    ts: readonly RegExpMatchArray[],
    body: boolean,
    tables?: ReadonlySet<string>,
  ) => {
    let out = '';
    let from = 0;
    let structure = false;
    let keywordArgs = false;
    const words = ts.map(([word]) => word);
    const paramReceivers = new Set<number>();
    const types = new Set<number>();
    if (body)
      for (let i = 0; i < words.length; i++) {
        const receiver = memberReceiver(words, i);
        if (receiver?.owner === 'params') paramReceivers.add(receiver.nameAt);
        if (words[i] !== '<') continue;
        const close = templateClose(words, i);
        const typed = words[i - 2] === ':' || words[i - 2] === '>' || types.has(i);
        if (close >= 0 && (typed || words[close + 1] === '('))
          for (let t = i + 1; t < close; t++) types.add(t);
      }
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
        (body && next === '(' && tables?.has(token)) ||
        (structure && next === ':') ||
        (body &&
          ((inputs.has(token) && next !== '(' && previous !== ':' && !types.has(i)) ||
            paramReceivers.has(i)))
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
    body: (body: string, tables?: ReadonlySet<string>) =>
      rename(body, wgslTokens(body), true, tables),
  };
}
