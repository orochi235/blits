export function wgslTokens(src: string): RegExpMatchArray[] {
  // Match whole numeric literals before looking for identifiers, including hex exponents and suffixes.
  const token =
    /0[xX](?:(?:[0-9a-fA-F]+\.[0-9a-fA-F]*|\.[0-9a-fA-F]+)(?:[pP][+-]?[0-9]+[fh]?)?|[0-9a-fA-F]+(?:[pP][+-]?[0-9]+[fh]?|[iu]?))|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?[fhiu]?|[_\p{XID_Start}][_\p{XID_Continue}]*|[^\s\u0085\u200e\u200f]/gu;
  return [...src.matchAll(token)];
}

/** Blanks comments without changing token boundaries or source line numbers. */
export function withoutComments(src: string): string {
  const starts = /\/\/[^\r\n\v\f\u0085\u2028\u2029]*|\/\*/g;
  const blocks = /\/\*|\*\//g;
  let result = '';
  let from = 0;
  for (let start = starts.exec(src); start !== null; start = starts.exec(src)) {
    let end = start.index + start[0].length;
    let open = false;
    if (start[0] === '/*') {
      let depth = 1;
      blocks.lastIndex = end;
      while (depth > 0) {
        const block = blocks.exec(src);
        if (block === null) break;
        depth += block[0] === '/*' ? 1 : -1;
      }
      open = depth > 0;
      end = open ? src.length : blocks.lastIndex;
    }
    result += src.slice(from, start.index);
    if (open) result += '/*';
    result += src
      .slice(start.index + (open ? 2 : 0), end)
      .replace(/[^\r\n\v\f\u0085\u2028\u2029]/g, ' ');
    from = end;
    starts.lastIndex = end;
  }
  return result + src.slice(from);
}

const template =
  /^(array|atomic|binding_array|bitcast|ptr|vec[234]|mat[234]x[234]|texture_(?:1d|2d|2d_array|3d|cube|cube_array|multisampled_2d|storage_1d|storage_2d|storage_2d_array|storage_3d|depth_2d|depth_2d_array|depth_cube|depth_cube_array|depth_multisampled_2d|external))$/;

/** The arguments from `(` at `open` to its closing `)`, ignoring an optional trailing comma. */
export function callArgs(src: string, open: number): { args: string[]; end: number } {
  const args: string[] = [];
  const closes = [')'];
  const tokens = /[_\p{XID_Start}][_\p{XID_Continue}]*|[^\s\u0085\u200e\u200f]/gu;
  let from = open + 1;
  let previous = '';
  tokens.lastIndex = from;
  for (let match = tokens.exec(src); match !== null; match = tokens.exec(src)) {
    const token = match[0];
    if (token === '(') closes.push(')');
    else if (token === '[') closes.push(']');
    else if (token === '<' && template.test(previous)) closes.push('>');
    else if (token === closes.at(-1)) {
      closes.pop();
      if (closes.length === 0) {
        const last = src.slice(from, match.index).trim();
        if (last !== '') args.push(last);
        return { args, end: tokens.lastIndex };
      }
    } else if (token === ',' && closes.length === 1) {
      args.push(src.slice(from, match.index).trim());
      from = tokens.lastIndex;
    }
    previous = token;
  }
  throw new Error('blits: a table call in the WGSL has no closing parenthesis');
}

const identifier = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;
const variable = new Set(['let', 'const', 'var', 'override']);
const address = new Set([
  'function',
  'private',
  'workgroup',
  'uniform',
  'storage',
  'handle',
  'push_constant',
  'pixel_local',
]);
const access = new Set(['read', 'write', 'read_write']);

/** The identifier declared by a WGSL variable statement starting at `at`. */
export function declaredVariable(words: readonly string[], at: number): string | undefined {
  const word = words[at];
  if (word === undefined || !variable.has(word) || words[at - 1] === '.') return undefined;
  let name = at + 1;
  if (word === 'var' && words[name] === '<') {
    if (!address.has(words[name + 1] ?? '')) return undefined;
    name += 2;
    if (words[name] === ',') {
      name++;
      if (access.has(words[name] ?? '')) name++;
      if (words[name] === ',') name++;
    }
    if (words[name] !== '>') return undefined;
    name++;
  }
  const candidate = words[name];
  return candidate !== undefined && identifier.test(candidate) ? candidate : undefined;
}

/** Whether a closing angle ends a constructor's type arguments instead of a greater-than. */
function constructorEnd(words: readonly string[], at: number): boolean {
  let depth = 1;
  for (let i = at - 1; i >= 0; i--) {
    const word = words[i];
    if (word === '>') depth++;
    else if (word === '<' && --depth === 0) return template.test(words[i - 1] ?? '');
    else if (word === ';' || word === '{' || word === '}') return false;
  }
  return false;
}

const control = new Set(['if', 'while', 'switch', 'return', 'case']);

/** Finds a bare member receiver, optionally wrapped in matching parentheses, ending before `dot`. */
export function memberReceiver(words: readonly string[], dot: number) {
  if (words[dot] !== '.') return undefined;
  let last = dot - 1;
  while (words[last] === ')') last--;
  const owner = words[last];
  if (owner === undefined || !identifier.test(owner)) return undefined;
  let start = last;
  for (let i = last + 1; i < dot; i++) if (words[--start] !== '(') return undefined;
  const before = words[start - 1];
  if (before === '.') return undefined;
  if (
    start !== last &&
    before !== undefined &&
    (before === ')' ||
      before === ']' ||
      (before === '>' && constructorEnd(words, start - 1)) ||
      (identifier.test(before) && !control.has(before)))
  )
    return undefined;
  return { owner, start, nameAt: last };
}

/** Prefixes runner inputs and outputs without changing fields on an author's own structs. */
export function prefixed(wgsl: string, params = 'params_'): string {
  const tokens = wgslTokens(wgsl);
  const words = tokens.map(([word]) => word);
  let out = '';
  let from = 0;
  for (let i = 1; i < words.length - 1; i++) {
    const receiver = memberReceiver(words, i);
    if (receiver === undefined) continue;
    const { owner, start } = receiver;
    const field = words[i + 1] as string;
    if (!identifier.test(field)) continue;
    const prefix =
      owner === 'out'
        ? 'out.o_'
        : owner === 'subject'
          ? 'subject.s_'
          : owner === 'params'
            ? params
            : undefined;
    if (prefix === undefined) continue;
    const at = tokens[start]?.index as number;
    if (at < from) continue;
    out += wgsl.slice(from, at) + prefix + field;
    from = (tokens[i + 1]?.index as number) + field.length;
  }
  return out + wgsl.slice(from);
}
