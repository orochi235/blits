/** WGSL's blankspace, shared by the tokenizer and the source rewrites. */
export const wgslSpace = String.raw`[\t\n\v\f\r \u0085\u200e\u200f\u2028\u2029]`;

export function trimWgsl(src: string): string {
  return src.replace(new RegExp(`^${wgslSpace}+|${wgslSpace}+$`, 'g'), '');
}

export function wgslTokens(src: string, from = 0): RegExpMatchArray[] {
  // Match whole numeric literals before looking for identifiers, including hex exponents and suffixes.
  const token = new RegExp(
    String.raw`0[xX](?:(?:[0-9a-fA-F]+\.[0-9a-fA-F]*|\.[0-9a-fA-F]+)(?:[pP][+-]?[0-9]+[fh]?)?|[0-9a-fA-F]+(?:[pP][+-]?[0-9]+[fh]?|[iu]?))|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?[fhiu]?|[_\p{XID_Start}][_\p{XID_Continue}]*|[^${wgslSpace.slice(1, -1)}]`,
    'gu',
  );
  token.lastIndex = from;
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

/** The closing angle of a type template, ignoring operators in grouped arguments. */
export function templateClose(words: readonly string[], open: number): number {
  if (words[open] !== '<' || !template.test(words[open - 1] ?? '')) return -1;
  const groups: string[] = [];
  let depth = 1;
  for (let i = open + 1; i < words.length; i++) {
    const word = words[i];
    if (word === '(') groups.push(')');
    else if (word === '[') groups.push(']');
    else if (word === groups.at(-1)) groups.pop();
    else if (groups.length === 0) {
      if (word === ')' || word === ']' || word === ';' || word === '{' || word === '}') break;
      if (word === '<' && template.test(words[i - 1] ?? '')) depth++;
      else if (word === '>' && --depth === 0) return i;
    }
  }
  return -1;
}

/** The arguments from `(` at `open` to its closing `)`, ignoring an optional trailing comma. */
export function callArgs(src: string, open: number): { args: string[]; end: number } {
  const args: string[] = [];
  const closes = [')'];
  const tokens = wgslTokens(src, open + 1);
  const words = tokens.map(([word]) => word);
  let from = open + 1;
  for (let i = 0; i < tokens.length; i++) {
    const { 0: token, index: at } = tokens[i] as RegExpMatchArray;
    if (token === '(') closes.push(')');
    else if (token === '[') closes.push(']');
    else if (token === '<') {
      const end = templateClose(words, i);
      if (end >= 0 && words[end + 1] === '(') i = end;
    } else if (token === closes.at(-1)) {
      closes.pop();
      if (closes.length === 0) {
        const last = trimWgsl(src.slice(from, at));
        if (last !== '') args.push(last);
        return { args, end: (at as number) + 1 };
      }
    } else if (token === ',' && closes.length === 1) {
      args.push(trimWgsl(src.slice(from, at)));
      from = (at as number) + 1;
    }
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
