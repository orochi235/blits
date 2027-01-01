import { type Diagnostic, shaderDirectives } from './directives.js';
import { EASING_WGSL } from './easing.js';
import { memberOf } from './members.js';
import {
  callOf,
  declaredAt,
  IDENTIFIER,
  memberReceiver,
  templateLists,
  wgslTokens,
} from './source.js';
import { CLOCK_WGSL, FADE_WGSL, TAKE_WGSL } from './timing.js';

/**
 * What a token of authored WGSL names: a `local` of the function it is in, a `module` declaration,
 * or neither, `free`. A token that names nothing by scope, as a member or an attribute, is
 * undefined.
 */
type Meaning = 'local' | 'module' | 'free' | undefined;

const MODULE = new Set(['fn', 'const', 'struct', 'alias', 'override', 'var']);
const VARIABLE = new Set(['var']);
const KEYWORD_ARGS = new Set(['builtin', 'diagnostic', 'interpolate']);

/** The names `words` declares at module scope, of the declarations `kinds` names. */
export function moduleNames(words: readonly string[], kinds = MODULE): Set<string> {
  const names = new Set<string>();
  let depth = 0;
  for (const [i, word] of words.entries()) {
    if (word === '{') depth++;
    else if (word === '}') depth--;
    if (depth !== 0 || !kinds.has(word)) continue;
    const name = words[declaredAt(words, i) ?? i + 1];
    if (name !== undefined && IDENTIFIER.test(name)) names.add(name);
  }
  return names;
}

/**
 * What each of `words` names, by WGSL's scopes: a declaration is in scope from its statement's end
 * to its block's, a `for`'s through its body, and a function's parameters through its own. The one
 * reading of scope every rewrite of a shader goes by. `body` is a function's statements rather than
 * a module's declarations.
 */
export function meanings(
  words: readonly string[],
  module: ReadonlySet<string>,
  body: boolean,
): Meaning[] {
  const out = new Array<Meaning>(words.length);
  const scopes: Set<string>[] = body ? [new Set()] : [];
  /** How many scopes each open brace closes. */
  const braces: number[] = [];
  let declared: string[] = [];
  let params: string[] | undefined;
  let structure = false;
  let loop = false;
  let keywords = false;
  const declarations = new Set<number>();
  for (const [i, word] of words.entries()) {
    const before = words[i - 1];
    if (word === '{') {
      if (words[i - 2] === 'struct') {
        structure = true;
        braces.push(0);
      } else {
        scopes.push(new Set(params));
        params = undefined;
        braces.push(loop ? 2 : 1);
        loop = false;
      }
    } else if (word === '}') {
      structure = false;
      scopes.length = Math.max(body ? 1 : 0, scopes.length - (braces.pop() ?? 0));
    } else if (word === ';') {
      for (const name of declared) scopes.at(-1)?.add(name);
      declared = [];
    } else if (word === '(') {
      if (words[i - 2] === '@' && KEYWORD_ARGS.has(before ?? '')) keywords = true;
    } else if (word === ')') keywords = false;
    if (!IDENTIFIER.test(word) || before === '.' || before === '@' || keywords) continue;
    if (word === 'fn') params = [];
    if (word === 'for') {
      loop = true;
      scopes.push(new Set());
    }
    const at = declaredAt(words, i);
    if (at !== undefined && scopes.length > 0) {
      declared.push(words[at] as string);
      declarations.add(at);
    }
    if (structure && words[i + 1] === ':') continue;
    if (params !== undefined && words[i + 1] === ':') {
      params.push(word);
      out[i] = 'local';
    } else if (declarations.has(i) || scopes.some((scope) => scope.has(word))) out[i] = 'local';
    else out[i] = module.has(word) ? 'module' : 'free';
  }
  return out;
}

/** What every kernel declares from fixed source, read from that source so no name falls behind. */
const KERNEL = moduleNames(
  wgslTokens([EASING_WGSL, CLOCK_WGSL, FADE_WGSL, TAKE_WGSL].join('\n')).map(([word]) => word),
);

/**
 * The names a kernel generates per build: its bindings, its per-runner structs and functions, and
 * the helpers of whichever channels and runners it takes, which are all `blits_` or `BLITS_`.
 */
const GENERATED =
  /^(?:blits_.*|BLITS_.*|subjects|table|values|frame|outv|persub|Subject|main|(?:Out|Subject|run|fold)_\d+)$/;

/** Whether the kernel declares `name` around a shader, so it is not the author's to read. */
const engine = (name: string) => KERNEL.has(name) || GENERATED.test(name);

const INPUTS = new Set(['out', 'subject', 'phase', 'pass_index', 'lag']);
const BOUND = new Set(['out', 'subject', 'params']);

function engines(name: string): never {
  throw new Error(
    `blits: a shader reads ${name}, which it does not declare and the kernel has for its own use; declare it in helpers, or give it in params, fields, or tables`,
  );
}

function outside(name: string): never {
  throw new Error(
    `blits: ${name} is readable only in the shader body; pass the value into the helper`,
  );
}

interface Edit {
  from: number;
  to: number;
  text: string;
}

/** `src` with each edit made; they do not overlap. */
function edited(src: string, edits: Edit[]): string {
  let out = '';
  let at = 0;
  for (const { from, to, text } of edits.sort((a, b) => a.from - b.from)) {
    out += src.slice(at, from) + text;
    at = to;
  }
  return out + src.slice(at);
}

/** `stem`, made longer until no source has it. */
export function unused(stem: string, sources: readonly string[]): string {
  let name = stem;
  while (sources.some((src) => src.includes(name))) name += '_';
  return name;
}

export interface PlacedTable {
  name: string;
  width: number;
  height: number;
  /** Where its contents start, from the voice's first value. */
  at: number;
}

/** What a body's `params.x` and `table_x(…)` become. */
interface Bindings {
  params: string;
  tables: ReadonlyMap<string, PlacedTable>;
  base: string;
  lookup: string;
  /** An alias of `f32`, whose own name a local may take. */
  number: string;
  fields: ReadonlySet<string>;
  memberPrefix: string;
}

/** The indices of the tokens that stand where WGSL takes a type. */
function typePlaces(words: readonly string[], lists: ReadonlyMap<number, number>): Set<number> {
  const types = new Set<number>();
  for (const [i, word] of words.entries()) {
    if (words[i - 1] === ':') types.add(i);
    if (word !== '<') continue;
    const close = lists.get(i) ?? -1;
    const typed = words[i - 2] === ':' || words[i - 2] === '>' || types.has(i);
    if (close >= 0 && (typed || words[close + 1] === '('))
      for (let t = i + 1; t < close; t++) types.add(t);
  }
  return types;
}

/** The edits that bind each `out.x`, `subject.x` and `params.x`, and the tokens that name those three. */
function boundMembers(
  tokens: readonly RegExpMatchArray[],
  words: readonly string[],
  params: string,
  lists: ReadonlyMap<number, number>,
  authored?: Pick<Bindings, 'fields' | 'memberPrefix'>,
): { edits: Edit[]; receivers: Set<number> } {
  const edits: Edit[] = [];
  const receivers = new Set<number>();
  for (const i of words.keys()) {
    const receiver = memberReceiver(words, i, lists);
    const field = words[i + 1];
    if (receiver === undefined || field === undefined || !IDENTIFIER.test(field)) continue;
    const { owner, start, nameAt } = receiver;
    if (!BOUND.has(owner)) continue;
    receivers.add(nameAt);
    if (owner === 'subject' && authored !== undefined && !authored.fields.has(field))
      throw new Error(`blits: subject field ${field} is not declared in shaderPatch fields`);
    const bound =
      owner === 'params'
        ? `${params}${field}`
        : `${owner}.${memberOf(field, authored?.memberPrefix)}`;
    const from = tokens[start]?.index as number;
    const to = (tokens[i + 1]?.index as number) + field.length;
    // Its parentheses stay, so the receiver never runs into the token before it, as `if(subject).x`.
    const groups = nameAt - start;
    edits.push({ from, to, text: `${'('.repeat(groups)}${bound}${')'.repeat(groups)}` });
  }
  return { edits, receivers };
}

/** A body with its helpers' names under `scope` and its inputs, outputs, and tables bound. */
function boundBody(
  src: string,
  module: ReadonlySet<string>,
  scope: string,
  bindings: Bindings,
): { body: string; readsPass: boolean } {
  const { params, tables, base, lookup, number } = bindings;
  const tokens = wgslTokens(src);
  const words = tokens.map(([word]) => word);
  const start = (i: number) => tokens[i]?.index as number;
  const end = (i: number) => start(i) + (words[i] as string).length;
  const named = meanings(words, module, true);
  const lists = templateLists(words);
  const types = typePlaces(words, lists);
  const { edits, receivers } = boundMembers(tokens, words, params, lists, bindings);
  let readsPass = false;
  for (const [i, word] of words.entries()) {
    const meaning = named[i];
    if (meaning === undefined || meaning === 'local' || receivers.has(i)) continue;
    const called = words[i + 1] === '(';
    const table = called ? tables.get(word) : undefined;
    if (table !== undefined) {
      const { commas, close } = callOf(words, i + 1, lists);
      // A trailing comma leaves the last argument empty.
      if (commas.at(-1) === close - 1) commas.pop();
      const [comma = close] = commas;
      const last = words[close - 1] === ',' ? close - 1 : close;
      if (commas.length !== 1 || comma === i + 2 || last === comma + 1)
        throw new Error(`blits: ${word} takes two arguments, x and y`);
      const at = `${base} + ${table.at}u, ${table.width}u, ${table.height}u`;
      edits.push(
        { from: start(i), to: start(i + 2), text: `${lookup}(${at}, ${number}(` },
        { from: end(comma - 1), to: start(comma + 1), text: `), ${number}(` },
        { from: end(last - 1), to: end(close), text: '))' },
      );
      // An input is a value, so where a function or a type goes its name is the helpers' own.
    } else if (INPUTS.has(word) && !called && !types.has(i)) {
      if (word === 'pass_index') readsPass = true;
    } else if (word === 'params' && meaning === 'free')
      throw new Error(
        'blits: a shader body reads params as a value; read each parameter by name, as params.<name>',
      );
    else if (meaning === 'module') edits.push({ from: start(i), to: start(i), text: scope });
    else if (engine(word)) engines(word);
  }
  return { body: edited(src, edits), readsPass };
}

/** Binds a stock runner's inputs and outputs, leaving fields of its own structs alone. */
export const prefixed = (wgsl: string): string => {
  const tokens = wgslTokens(wgsl);
  const words = tokens.map(([word]) => word);
  return edited(wgsl, boundMembers(tokens, words, 'params_', templateLists(words)).edits);
};

const tableHelper = (name: string) => `fn ${name}(at: u32, w: u32, h: u32, x: f32, y: f32) -> f32 {
  let column = u32(floor(x));
  let row = u32(floor(y));
  if (!(x >= 0.0 && y >= 0.0) || column >= w || row >= h) { return 0.0; }
  return values[at + row * w + column];
}`;

/**
 * Module declarations with their own names under `scope`, refusing what only a body may read. An
 * override's `@id` is dropped: it is one number across the whole module, which another patch may
 * have taken, and the kernel's pipeline sets no override by it.
 */
function scopedHelpers(
  src: string,
  module: ReadonlySet<string>,
  scope: string,
  params: readonly string[],
  tables: ReadonlyMap<string, PlacedTable>,
): string {
  const tokens = wgslTokens(src);
  const words = tokens.map(([word]) => word);
  const edits: Edit[] = [];
  const lists = templateLists(words);
  let dropped = -1;
  for (const [i, meaning] of meanings(words, module, false).entries()) {
    if (i <= dropped) continue;
    const word = words[i] as string;
    if (word === '@' && words[i + 1] === 'id' && words[i + 2] === '(') {
      dropped = callOf(words, i + 2, lists).close;
      const from = tokens[i]?.index as number;
      edits.push({ from, to: (tokens[dropped]?.index as number) + 1, text: '' });
      continue;
    }
    if (meaning === 'module') {
      const at = tokens[i]?.index as number;
      edits.push({ from: at, to: at, text: scope });
    } else if (meaning === 'free') {
      if (words[i + 1] === '(' && tables.has(word)) outside(word);
      if (word === 'params') {
        let dot = i + 1;
        while (words[dot] === ')') dot++;
        const field = words[dot + 1];
        if (words[dot] === '.' && field !== undefined && params.includes(field))
          outside(`params.${field}`);
      }
      if (engine(word)) engines(word);
    }
  }
  return edited(src, edits);
}

/** Assigns each invocation-private variable its declared initial value in module scope. */
function privateResets(src: string): string[] {
  const tokens = wgslTokens(src);
  const words = tokens.map(([word]) => word);
  const resets: string[] = [];
  let depth = 0;
  for (const [i, word] of words.entries()) {
    if (word === '{') depth++;
    else if (word === '}') depth--;
    if (depth !== 0 || word !== 'var' || words[i + 2] !== 'private') continue;
    const nameAt = declaredAt(words, i);
    if (nameAt === undefined) continue;
    const end = words.indexOf(';', nameAt + 1);
    if (end < 0) continue;
    const equals = words.indexOf('=', nameAt + 1);
    const explicit = equals >= 0 && equals < end;
    if (!explicit && words[nameAt + 1] !== ':') continue;
    const from = explicit ? equals + 1 : nameAt + 2;
    const value = src.slice(tokens[from]?.index, tokens[end]?.index).trim();
    resets.push(`${words[nameAt]} = ${value}${explicit ? '' : '()'};`);
  }
  return resets;
}

/** A shader an author wrote, read once and bound to the kernel under whatever scope it gives. */
export interface Authored {
  readonly directives: readonly (string | Diagnostic)[];
  /** The helpers without their directives, which patches with the same ones share unless `stateful`. */
  readonly helpers: string;
  /** Whether the helpers declare a module-scope `var`, which each patch has to have its own of. */
  readonly stateful: boolean;
  /** Whether the body reads the kernel pass index. */
  readonly readsPass: boolean;
  /** Everything the author wrote, which a generated name must not be in. */
  readonly source: string;
  readonly memberPrefix: string;
  /** The table lookup the body calls and the type it casts to, each a helper; none without tables. */
  readonly lookup: readonly string[];
  scoped(scope: string): { helpers: string; body: string };
}

/** Reads an author's `body` and `helpers`, comments already blanked, refusing what cannot be bound. */
export function authored(
  body: string,
  helpers: string,
  params: readonly string[],
  placed: readonly PlacedTable[],
  fields: readonly string[],
  writes: readonly string[],
): Authored {
  const { directives, declarations } = shaderDirectives(helpers);
  const declared = wgslTokens(declarations).map(([word]) => word);
  const module = moduleNames(declared);
  const words = wgslTokens(body).map(([word]) => word);
  const locals = words.flatMap((_, i) => words[declaredAt(words, i) ?? -1] ?? []);
  for (const name of BOUND)
    if (locals.includes(name))
      throw new Error(
        `blits: a shader body cannot declare ${name}; it is reserved for shader bindings`,
      );
  const sources = [body, declarations];
  const tables = new Map(placed.map((table) => [`table_${table.name}`, table]));
  for (const name of tables.keys())
    if (module.has(name))
      throw new Error(
        `blits: a shader's helpers declare ${name}, which its table ${name.slice(6)} takes; rename the helper or the table`,
      );
  const bindings: Bindings = {
    params: unused('params_', sources),
    fields: new Set(fields),
    memberPrefix: unused('blits_', [...sources, ...fields, ...writes]),
    tables,
    base: unused('blits_table_base', sources),
    // The helpers' names are scoped, so only a local can hide these two.
    lookup: unused('blits_table', locals),
    number: unused('blits_number', locals),
  };
  const bound = params.map(
    (name, i) => `let ${bindings.params}${name} = values[blits_base + ${i}u];`,
  );
  if (placed.length > 0) bound.push(`let ${bindings.base} = blits_base;`);
  const scoped = (scope: string) => {
    const helpers = scopedHelpers(declarations, module, scope, params, tables);
    const resets = privateResets(helpers);
    const written = boundBody(body, module, scope, bindings);
    const reset = unused(`${scope}reset`, [helpers, body]);
    return {
      readsPass: written.readsPass,
      helpers: resets.length === 0 ? helpers : `${helpers}\nfn ${reset}() { ${resets.join(' ')} }`,
      // In a block of its own, where a local may take the name of anything the kernel declares.
      body: [...(resets.length === 0 ? [] : [`${reset}();`]), ...bound, `{ ${written.body} }`].join(
        ' ',
      ),
    };
  };
  // Refuses a shader where it is made rather than at the first frame.
  const { readsPass } = scoped('');
  return {
    directives,
    helpers: declarations,
    readsPass,
    stateful: moduleNames(declared, VARIABLE).size > 0,
    source: `${body}\n${declarations}`,
    memberPrefix: bindings.memberPrefix,
    // Apart, as a kernel keeps one of each text, and two patches may share either name alone.
    lookup:
      placed.length === 0 ? [] : [`alias ${bindings.number} = f32;`, tableHelper(bindings.lookup)],
    scoped,
  };
}
