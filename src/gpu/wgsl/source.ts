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

/**
 * The angles of `words` that open and close a template list, each mapped to the other: WGSL's
 * template-list discovery, so a `<` and a `>` pair exactly where the compiler pairs them. A `<`
 * straight after an identifier may open one, and the `>` that closes it is the first at the same
 * depth of parentheses and brackets; a `)` or `]` that leaves that depth, an `&&` or `||` at it, or
 * an assignment, `;`, `:`, `{`, or `}` ends it unclosed. `words` are single characters but for
 * names and numbers, so `<=`, `>=`, `==`, `!=`, `->`, `<<`, and `>>` are two of them.
 */
export function templateLists(words: readonly string[]): Map<number, number> {
  const lists = new Map<number, number>();
  const pending: { at: number; depth: number }[] = [];
  let depth = 0;
  const end = (from: number) => {
    while ((pending.at(-1)?.depth ?? -1) >= from) pending.pop();
  };
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const next = words[i + 1];
    if (word === '<') {
      if (next === '<' || next === '=') i++;
      else if (IDENTIFIER.test(words[i - 1] ?? '')) pending.push({ at: i, depth });
    } else if (word === '>') {
      const top = pending.at(-1);
      if (top !== undefined && top.depth === depth) {
        lists.set(top.at, i).set(i, top.at);
        pending.pop();
      } else if (next === '=' || next === '>') i++;
    } else if (word === '(' || word === '[') depth++;
    else if (word === ')' || word === ']') {
      end(depth);
      depth = Math.max(0, depth - 1);
    } else if ((word === '&' && next === '&') || (word === '|' && next === '|')) {
      end(depth);
      i++;
    } else if ((word === '!' || word === '=') && next === '=') i++;
    else if (word === '-' && next === '>') i++;
    else if (word === '=' || word === ';' || word === ':' || word === '{' || word === '}') {
      depth = 0;
      pending.length = 0;
    }
  }
  return lists;
}

/** The top-level commas of the call whose `(` is token `open`, and the token that closes it. */
export function callOf(
  words: readonly string[],
  open: number,
  lists: ReadonlyMap<number, number>,
): { commas: number[]; close: number } {
  const commas: number[] = [];
  const closes = [')'];
  for (let i = open + 1; i < words.length; i++) {
    const word = words[i];
    if (word === '(') closes.push(')');
    else if (word === '[') closes.push(']');
    else if (word === '<' && lists.has(i)) i = lists.get(i) as number;
    else if (word === closes.at(-1)) {
      closes.pop();
      if (closes.length === 0) return { commas, close: i };
    } else if (word === ',' && closes.length === 1) commas.push(i);
  }
  throw new Error('blits: a table call in the WGSL has no closing parenthesis');
}

export const IDENTIFIER = /^[_\p{XID_Start}][_\p{XID_Continue}]*$/u;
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

/** Where the name is that a WGSL variable statement starting at `at` declares. */
export function declaredAt(words: readonly string[], at: number): number | undefined {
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
  return candidate !== undefined && IDENTIFIER.test(candidate) ? name : undefined;
}

const control = new Set(['if', 'while', 'switch', 'return', 'case']);

/**
 * Finds a bare member receiver, optionally wrapped in matching parentheses, ending before `dot`.
 * `lists` are `words`' template lists, by which a `>` before the parentheses ends a call's type.
 */
export function memberReceiver(
  words: readonly string[],
  dot: number,
  lists: ReadonlyMap<number, number>,
) {
  if (words[dot] !== '.') return undefined;
  let last = dot - 1;
  while (words[last] === ')') last--;
  const owner = words[last];
  if (owner === undefined || !IDENTIFIER.test(owner)) return undefined;
  let start = last;
  for (let i = last + 1; i < dot; i++) if (words[--start] !== '(') return undefined;
  const before = words[start - 1];
  if (before === '.') return undefined;
  if (
    start !== last &&
    before !== undefined &&
    (before === ')' ||
      before === ']' ||
      (before === '>' && lists.has(start - 1)) ||
      (IDENTIFIER.test(before) && !control.has(before)))
  )
    return undefined;
  return { owner, start, nameAt: last };
}
