/**
 * Runs WGSL in Node, so a twin comparison needs no GPU. A module becomes JS that rounds to f32 after
 * every float operation and wraps every integer one, with WGSL's own scoping and value semantics.
 * Only the part of WGSL the gpu engine and its tests write is here; anything else throws.
 *
 * What a run shows: the shader parses, its types agree, and its arithmetic, branches and constants
 * give what the CPU gives once rounded to f32. A result WGSL leaves open (a division by 0, a log or
 * root out of its domain) comes out NaN, so a shader that uses one fails. What only a real GPU
 * shows: that a driver compiles the module, how far its `sin`, `exp` and `pow` stray, whether it
 * fuses or reorders operations, and whether it flushes subnormals.
 */

type Type =
  | { k: 'f32' | 'i32' | 'u32' | 'bool' | 'int' | 'float' | 'void' }
  | { k: 'vec'; n: number; of: Type }
  | { k: 'array'; of: Type; n: number | null }
  | { k: 'atomic'; of: Type }
  | { k: 'struct'; name: string; fields: { name: string; type: Type }[] };

const F32: Type = { k: 'f32' };
const I32: Type = { k: 'i32' };
const U32: Type = { k: 'u32' };
const BOOL: Type = { k: 'bool' };
/** The types of a literal with no suffix: worked out whole, then rounded where it meets a real one. */
const INT: Type = { k: 'int' };
const FLOAT: Type = { k: 'float' };
const VOID: Type = { k: 'void' };
const vec = (n: number, of: Type): Type => ({ k: 'vec', n, of });

const show = (t: Type): string =>
  t.k === 'vec'
    ? `vec${t.n}<${show(t.of)}>`
    : t.k === 'array'
      ? `array<${show(t.of)}, ${t.n}>`
      : t.k === 'struct'
        ? t.name
        : t.k === 'atomic'
          ? `atomic<${show(t.of)}>`
          : t.k;
const same = (a: Type, b: Type) => show(a) === show(b);
const loose = (t: Type) => t.k === 'int' || t.k === 'float';
const scalarOf = (t: Type): Type => (t.k === 'vec' ? t.of : t);
const composite = (t: Type) => t.k === 'vec' || t.k === 'array' || t.k === 'struct';

// Parsing

interface TypeName {
  name: string;
  args: (TypeName | Expr)[];
}
type Expr =
  | { e: 'num'; text: string; type: Type; value: number }
  | { e: 'bool'; value: boolean }
  | { e: 'name'; name: string }
  | { e: 'member'; on: Expr; name: string }
  | { e: 'index'; on: Expr; at: Expr }
  | { e: 'call'; to: TypeName; args: Expr[] }
  | { e: 'unary'; op: string; on: Expr }
  | { e: 'binary'; op: string; a: Expr; b: Expr };
type Stmt =
  | { s: 'declare'; how: string; name: string; type?: TypeName; init?: Expr }
  | { s: 'assign'; to: Expr | null; op: string; value: Expr }
  | { s: 'if'; on: Expr; then: Stmt[]; other?: Stmt[] }
  | { s: 'for'; init?: Stmt; on?: Expr; step?: Stmt; body: Stmt[] }
  | { s: 'switch'; on: Expr; cases: { at: (Expr | null)[]; body: Stmt[] }[] }
  | { s: 'block'; body: Stmt[] }
  | { s: 'return'; value?: Expr }
  | { s: 'break' | 'continue' }
  | { s: 'call'; call: Expr };
interface Param {
  name: string;
  type: TypeName;
  builtin?: string;
}
interface Fn {
  name: string;
  params: Param[];
  returns?: TypeName;
  body: Stmt[];
  size?: number;
}
interface Global {
  name: string;
  how: string;
  space: string;
  binding?: number;
  type?: TypeName;
  init?: Expr;
}
interface Module {
  structs: { name: string; fields: { name: string; type: TypeName }[] }[];
  aliases: { name: string; type: TypeName }[];
  globals: Global[];
  fns: Fn[];
}

const TOKEN =
  /\s+|\/\/[^\n]*|0[xX](?:[0-9a-fA-F]+\.[0-9a-fA-F]*|\.[0-9a-fA-F]+)(?:[pP][+-]?\d+[fh]?)?|0[xX][0-9a-fA-F]+(?:[pP][+-]?\d+[fh]?|[iu])?|(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?[fh]?|\d+[eE][+-]?\d+[fh]?|\d+[iufh]?|[_\p{XID_Start}][_\p{XID_Continue}]*|->|<<=?|<=|==|!=|&&|\|\||\+\+|--|[-+*/%&|^]=|[^\s]/uy;

function lex(src: string): { text: string; at: number }[] {
  const out: { text: string; at: number }[] = [];
  // Comments nest, so a regex cannot find their ends.
  let text = src;
  for (let open = text.indexOf('/*'); open >= 0; open = text.indexOf('/*')) {
    let depth = 1;
    let i = open + 2;
    while (depth > 0 && i < text.length) {
      const two = text.slice(i, i + 2);
      if (two === '/*') depth++;
      if (two === '*/') depth--;
      i += two === '/*' || two === '*/' ? 2 : 1;
    }
    text = `${text.slice(0, open)}${' '.repeat(i - open)}${text.slice(i)}`;
  }
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(text);
    if (m === null) throw new Error(`no token at ${text.slice(at, at + 20)}`);
    if (!/^(?:\s|\/\/)/.test(m[0])) out.push({ text: m[0], at });
  }
  return out;
}

/** A literal less its suffix; JS reads no hex float. */
function numberOf(text: string): number {
  const hex = /^0[xX]([0-9a-fA-F]*)\.?([0-9a-fA-F]*)(?:[pP]([+-]?\d+))?$/.exec(text);
  if (hex === null) return Number(text);
  const [, whole = '', part = '', power = '0'] = hex;
  return Number.parseInt(whole + part, 16) * 2 ** (Number(power) - 4 * part.length);
}

const TEMPLATES = /^(?:array|atomic|vec[234]|bitcast)$/;
const BINDS: string[][] = [
  ['||'],
  ['&&'],
  ['|'],
  ['^'],
  ['&'],
  ['==', '!='],
  ['<', '>', '<=', '>='],
  ['<<', '>>'],
  ['+', '-'],
  ['*', '/', '%'],
];

function parse(src: string): Module {
  const toks = lex(src);
  let p = 0;
  const peek = (k = 0) => toks[p + k]?.text ?? '';
  const fail = (what: string): never => {
    const at = toks[p]?.at ?? src.length;
    throw new Error(
      `WGSL: ${what}, at line ${src.slice(0, at).split('\n').length}: ${src.slice(Math.max(0, at - 60), at)}«${peek()}»${src.slice(at + peek().length, at + 40)}`,
    );
  };
  const take = (want?: string): string => {
    const t = peek();
    if (want !== undefined && t !== want) fail(`wanted ${want}`);
    p++;
    return t;
  };
  const on = (t: string) => {
    if (peek() !== t) return false;
    p++;
    return true;
  };
  const touching = () => toks[p + 1]?.at === (toks[p]?.at ?? 0) + 1;
  /** The binary operator here. `>` is lexed alone, since a template may end in two of them. */
  const operator = (): string => {
    if (peek() !== '>') return peek();
    if (touching() && peek(1) === '>') return toks[p + 2]?.text === '=' ? '>>=' : '>>';
    return touching() && peek(1) === '='
      ? '>='
      : touching() && peek(1) === '=='
        ? fail('>==')
        : '>';
  };
  const name = () => {
    if (!/^[_\p{XID_Start}]/u.test(peek())) fail('wanted a name');
    return take();
  };
  const typeName = (): TypeName => {
    const t: TypeName = { name: name(), args: [] };
    if (TEMPLATES.test(t.name) && on('<')) {
      do {
        if (peek() === '>') break;
        t.args.push(/^\d/.test(peek()) ? expr(8) : typeName());
      } while (on(','));
      take('>');
    }
    return t;
  };
  const args = (): Expr[] => {
    const out: Expr[] = [];
    take('(');
    while (peek() !== ')') {
      out.push(expr());
      if (!on(',')) break;
    }
    take(')');
    return out;
  };
  const primary = (): Expr => {
    const t = peek();
    let e: Expr;
    if (on('(')) {
      e = expr();
      take(')');
    } else if (/^[.\d]/.test(t)) {
      take();
      const hex = /^0[xX]/.test(t);
      const real = hex ? /[.pP]/.test(t) : /[.eE]/.test(t);
      const suffix = (hex ? (/[pP]/.test(t) ? /[fh]$/ : /[iu]$/) : /[iufh]$/).exec(t)?.[0];
      const value = numberOf(suffix === undefined ? t : t.slice(0, -1));
      const type =
        suffix === 'u'
          ? U32
          : suffix === 'i'
            ? I32
            : suffix !== undefined
              ? F32
              : real
                ? FLOAT
                : INT;
      e = { e: 'num', text: t, type, value };
    } else if (t === 'true' || t === 'false') {
      take();
      e = { e: 'bool', value: t === 'true' };
    } else {
      const to = typeName();
      e = peek() === '(' ? { e: 'call', to, args: args() } : { e: 'name', name: to.name };
    }
    for (;;) {
      if (on('.')) e = { e: 'member', on: e, name: name() };
      else if (on('[')) {
        e = { e: 'index', on: e, at: expr() };
        take(']');
      } else return e;
    }
  };
  const unary = (): Expr =>
    /^[-!~&*]$/.test(peek()) ? { e: 'unary', op: take(), on: unary() } : primary();
  const expr = (level = 0): Expr => {
    if (level === BINDS.length) return unary();
    let a = expr(level + 1);
    for (;;) {
      const op = operator();
      if (!(BINDS[level] as string[]).includes(op)) return a;
      p += op === '>>' || op === '>=' ? 2 : 1;
      a = { e: 'binary', op, a, b: expr(level + 1) };
    }
  };
  const declare = (): Stmt => {
    const how = take();
    if (how === 'var' && on('<')) {
      while (!on('>')) take();
    }
    const n = name();
    const type = on(':') ? typeName() : undefined;
    const init = on('=') ? expr() : undefined;
    return { s: 'declare', how, name: n, type, init };
  };
  const simple = (): Stmt => {
    if (/^(?:let|var|const)$/.test(peek())) return declare();
    if (peek() === '_' && peek(1) === '=') {
      p += 2;
      return { s: 'assign', to: null, op: '=', value: expr() };
    }
    const to = unary();
    const op = peek();
    if (op === '++' || op === '--') {
      take();
      const one: Expr = { e: 'num', text: '1', type: INT, value: 1 };
      return { s: 'assign', to, op: op === '++' ? '+=' : '-=', value: one };
    }
    if (op === '=' || /^(?:[-+*/%&|^]|<<)=$/.test(op)) {
      take();
      return { s: 'assign', to, op, value: expr() };
    }
    if (to.e !== 'call') fail('wanted a statement');
    return { s: 'call', call: to };
  };
  const block = (): Stmt[] => {
    const out: Stmt[] = [];
    take('{');
    while (!on('}')) if (!on(';')) out.push(statement());
    return out;
  };
  const ended = (s: Stmt): Stmt => {
    take(';');
    return s;
  };
  const statement = (): Stmt => {
    switch (peek()) {
      case '{':
        return { s: 'block', body: block() };
      case 'if': {
        take();
        const cond = expr();
        const then = block();
        if (!on('else')) return { s: 'if', on: cond, then };
        return { s: 'if', on: cond, then, other: peek() === 'if' ? [statement()] : block() };
      }
      case 'for': {
        take();
        take('(');
        const init = peek() === ';' ? undefined : simple();
        take(';');
        const cond = peek() === ';' ? undefined : expr();
        take(';');
        const step = peek() === ')' ? undefined : simple();
        take(')');
        return { s: 'for', init, on: cond, step, body: block() };
      }
      case 'while':
        take();
        return { s: 'for', on: expr(), body: block() };
      case 'switch': {
        take();
        const value = expr();
        const cases: { at: (Expr | null)[]; body: Stmt[] }[] = [];
        take('{');
        while (!on('}')) {
          const at: (Expr | null)[] = [];
          if (on('default')) at.push(null);
          else {
            take('case');
            while (peek() !== '{' && peek() !== ':') {
              at.push(on('default') ? null : expr());
              if (!on(',')) break;
            }
          }
          on(':');
          cases.push({ at, body: block() });
        }
        return { s: 'switch', on: value, cases };
      }
      case 'return':
        take();
        return ended(peek() === ';' ? { s: 'return' } : { s: 'return', value: expr() });
      case 'break':
      case 'continue':
        return ended({ s: take() as 'break' });
      default:
        return ended(simple());
    }
  };
  const module: Module = { structs: [], aliases: [], globals: [], fns: [] };
  const ids = new Set<string>();
  /** Attributes, as each name's argument text. */
  const attributes = () => {
    const out = new Map<string, string>();
    while (on('@')) {
      const n = name();
      const given: string[] = [];
      if (on('(')) while (!on(')')) given.push(take());
      out.set(n, given.join(''));
    }
    return out;
  };
  const list = (close: string): { name: string; type: TypeName; builtin?: string }[] => {
    const out: { name: string; type: TypeName; builtin?: string }[] = [];
    while (!on(close)) {
      const builtin = attributes().get('builtin');
      const n = name();
      take(':');
      out.push({ name: n, type: typeName(), ...(builtin === undefined ? {} : { builtin }) });
      if (!on(',')) {
        take(close);
        break;
      }
    }
    return out;
  };
  while (p < toks.length) {
    if (on(';')) continue;
    const attrs = attributes();
    const t = peek();
    if (t === 'enable' || t === 'requires' || t === 'diagnostic') while (!on(';')) take();
    else if (t === 'struct') {
      take();
      const n = name();
      take('{');
      module.structs.push({ name: n, fields: list('}') });
    } else if (t === 'alias') {
      take();
      const n = name();
      take('=');
      module.aliases.push({ name: n, type: typeName() });
    } else if (t === 'fn') {
      take();
      const n = name();
      take('(');
      const params = list(')');
      const returns = on('->') ? typeName() : undefined;
      const size = attrs.get('workgroup_size');
      module.fns.push({
        name: n,
        params,
        returns,
        body: block(),
        ...(size === undefined ? {} : { size: Number.parseInt(size, 10) }),
      });
    } else if (t === 'var' || t === 'const' || t === 'override') {
      take();
      const id = attrs.get('id');
      if (id !== undefined && ids.has(id)) fail(`two overrides have the id ${id}`);
      if (id !== undefined) ids.add(id);
      let space = t === 'var' ? 'handle' : 'const';
      if (on('<')) {
        space = take();
        while (!on('>')) take();
      }
      const n = name();
      const type = on(':') ? typeName() : undefined;
      const init = on('=') ? expr() : undefined;
      take(';');
      const binding = attrs.get('binding');
      module.globals.push({
        name: n,
        how: t === 'var' ? 'var' : 'const',
        space,
        type,
        init,
        ...(binding === undefined ? {} : { binding: Number.parseInt(binding, 10) }),
      });
    } else fail('wanted a declaration');
  }
  return module;
}

// The values JS runs on: a number or a boolean, an array for a `vec` or an `array`, an object for a struct.

const f = Math.fround;
const floats = new Float32Array(1);
const uints = new Uint32Array(floats.buffer);
const ints = new Int32Array(floats.buffer);
const open = Number.NaN;

type V = number | boolean | V[] | { [k: string]: V };
type Nums = number | number[];

const copy = (v: V): V => {
  if (Array.isArray(v)) return typeof v[0] === 'object' ? v.map(copy) : v.slice();
  if (typeof v !== 'object') return v;
  const out: { [k: string]: V } = {};
  for (const k in v) out[k] = copy(v[k] as V);
  return out;
};
/** `op` on each axis, a number standing for every axis. */
const each = (op: (...xs: number[]) => number | boolean, ...vs: Nums[]): Nums => {
  const n = (vs.find((v) => typeof v !== 'number' && typeof v !== 'boolean') as number[])?.length;
  if (n === undefined) return op(...(vs as number[])) as number;
  return Array.from(
    { length: n },
    (_, i) => op(...vs.map((v) => (Array.isArray(v) ? (v[i] as number) : v))) as number,
  );
};
const ties = (x: number) => {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
};
const clampInt = (x: number, lo: number, hi: number) =>
  Number.isNaN(x) ? 0 : Math.trunc(Math.max(lo, Math.min(hi, x)));
const at = (a: ArrayLike<V>, i: number): V => {
  if (!(i >= 0 && i < a.length)) throw new Error(`WGSL: index ${i} of ${a.length}`);
  return a[i] as V;
};

/** One axis of each builtin taking and giving numbers of one type, for f32; `int` marks those an integer also takes. */
const BUILTINS: Record<string, { run: (...xs: number[]) => number; int?: true }> = {
  abs: { run: Math.abs, int: true },
  min: { run: Math.min, int: true },
  max: { run: Math.max, int: true },
  clamp: {
    run: (x, lo, hi) => Math.min(Math.max(x as number, lo as number), hi as number),
    int: true,
  },
  sign: { run: Math.sign, int: true },
  floor: { run: Math.floor },
  ceil: { run: Math.ceil },
  trunc: { run: Math.trunc },
  round: { run: ties as (x: number) => number },
  fract: { run: (x) => f((x as number) - Math.floor(x as number)) },
  sqrt: { run: (x) => ((x as number) < 0 ? open : f(Math.sqrt(x as number))) },
  exp: { run: (x) => f(Math.exp(x as number)) },
  exp2: { run: (x) => f(2 ** (x as number)) },
  log: { run: (x) => ((x as number) > 0 ? f(Math.log(x as number)) : open) },
  log2: { run: (x) => ((x as number) > 0 ? f(Math.log2(x as number)) : open) },
  pow: {
    run: (x, y) =>
      (x as number) < 0 || (x === 0 && (y as number) <= 0)
        ? open
        : f((x as number) ** (y as number)),
  },
  sin: { run: (x) => f(Math.sin(x as number)) },
  cos: { run: (x) => f(Math.cos(x as number)) },
  tan: { run: (x) => f(Math.tan(x as number)) },
  atan: { run: (x) => f(Math.atan(x as number)) },
  atan2: { run: (y, x) => (y === 0 && x === 0 ? open : f(Math.atan2(y as number, x as number))) },
  mix: {
    run: (x, y, u) => f(f((x as number) * f(1 - (u as number))) + f((y as number) * (u as number))),
  },
  fma: { run: (a, b, c) => f((a as number) * (b as number) + (c as number)) },
  step: { run: (edge, x) => ((edge as number) <= (x as number) ? 1 : 0) },
};
const dot = (a: number[], b: number[]) =>
  a.reduce((sum, x, i) => f(sum + f(x * (b[i] as number))), 0);

const RUNTIME = {
  f,
  copy,
  each,
  at,
  open,
  clampInt,
  dot,
  length: (v: Nums) => (Array.isArray(v) ? f(Math.sqrt(dot(v, v))) : Math.abs(v)),
  builtins: Object.fromEntries(Object.entries(BUILTINS).map(([k, b]) => [k, b.run])),
  /** An exponent past 128 is open in WGSL, whatever it scales. */
  ldexp: (x: number, e: number) => (e > 128 ? open : f(x * 2 ** e)),
  over: (a: number, b: number) => (b === 0 ? open : f(a / b)),
  bits: {
    f32: (x: number) => {
      uints[0] = x;
      return floats[0] as number;
    },
    u32: (x: number) => {
      uints[0] = x;
      return uints[0] as number;
    },
    i32: (x: number) => {
      uints[0] = x;
      return ints[0] as number;
    },
    from: (x: number) => {
      floats[0] = x;
      return uints[0] as number;
    },
  },
};

// Emitting

interface Js {
  t: Type;
  js: string;
  /** The value, for a literal expression not yet given a real type. */
  value?: number;
  /** Nothing else holds this value, so storing it needs no copy. */
  fresh?: boolean;
}

/** A module's blocks by function, for telling which a run has been through. */
export interface Coverage {
  /** Each function's blocks, the function's own body first, as the source it was read from. */
  readonly blocks: Map<string, number>;
  readonly ran: Set<string>;
}
export const coverage = (): Coverage => ({ blocks: new Map(), ran: new Set() });

/** A compiled module: `bind` gives it its buffers by binding, `dispatch` runs an entry point. */
export interface Program {
  readonly bindings: readonly number[];
  bind(buffers: ReadonlyMap<number, ArrayBuffer>): void;
  dispatch(entry: string, x: number, y: number): void;
}

const SCALARS: Record<string, Type> = { f32: F32, i32: I32, u32: U32, bool: BOOL };

export function compile(src: string, seen: Coverage = coverage()): Program {
  const module = parse(src);
  const types = new Map<string, Type>();
  const constants = new Map<string, number>();
  const fail = (what: string): never => {
    throw new Error(`WGSL: ${what}`);
  };

  const typeOf = (n: TypeName): Type => {
    const known = SCALARS[n.name] ?? types.get(n.name);
    if (known !== undefined) return known;
    const short = /^vec([234])([fiu])$/.exec(n.name);
    if (short !== null)
      return vec(Number(short[1]), ({ f: F32, i: I32, u: U32 } as const)[short[2] as 'f']);
    const of = n.args[0] as TypeName | undefined;
    const long = /^vec([234])$/.exec(n.name);
    if (long !== null && of !== undefined) return vec(Number(long[1]), typeOf(of));
    if (n.name === 'atomic' && of !== undefined) return { k: 'atomic', of: typeOf(of) };
    if (n.name === 'array' && of !== undefined) {
      const count = n.args[1];
      if (count === undefined) return { k: 'array', of: typeOf(of), n: null };
      const size =
        'e' in count ? emit(count, new Map()).value : constants.get((count as TypeName).name);
      return { k: 'array', of: typeOf(of), n: size ?? fail('an array size it cannot work out') };
    }
    return fail(`no type ${n.name}`);
  };

  const zero = (t: Type): string => {
    switch (t.k) {
      case 'bool':
        return 'false';
      case 'vec':
        return `[${Array(t.n).fill(zero(t.of)).join(',')}]`;
      case 'array':
        return composite(t.of)
          ? `Array.from({length:${t.n}},()=>(${zero(t.of)}))`
          : `Array(${t.n}).fill(${zero(t.of)})`;
      case 'struct':
        return `({${t.fields.map((x) => `${x.name}:${zero(x.type)}`).join(',')}})`;
      default:
        return '0';
    }
  };

  type Scope = Map<string, { js: string; t: Type; value?: number; writes: boolean }>;
  const globals: Scope = new Map();
  const fns = new Map<string, { js: string; params: Type[]; returns: Type }>();
  let made = 0;
  const fresh = (n: string) => `${n.replace(/[^\w]/gu, '_')}$${made++}`;

  /** `x` as a `t`: a literal takes a real type here, and any other mismatch is an error. */
  const as = (x: Js, t: Type): Js => {
    if (same(x.t, t)) return x;
    if (loose(x.t) && !composite(t)) {
      const v = x.value as number;
      if (t.k === 'f32') return { t, js: num(f(v)), fresh: true };
      if (x.t.k === 'float' && t.k !== 'float') fail(`the float ${v} as ${show(t)}`);
      if ((t.k === 'i32' || t.k === 'u32') && Number.isInteger(v)) {
        if (t.k === 'u32' ? v < 0 || v > 0xffffffff : Math.abs(v) > 2 ** 31)
          fail(`${v} is out of range of ${show(t)}`);
        return { t, js: num(v), fresh: true };
      }
      if (t.k === 'float') return { t, js: num(v), value: v };
    }
    if (x.t.k === 'vec' && t.k === 'vec' && x.t.n === t.n && loose(x.t.of))
      return { t, js: t.of.k === 'f32' ? `R.each(R.f,${x.js})` : x.js, fresh: true };
    if (x.t.k === 'array' && t.k === 'array' && x.t.n === t.n && loose(x.t.of))
      return { t, js: t.of.k === 'f32' ? `R.each(R.f,${x.js})` : x.js, fresh: true };
    return fail(`${show(x.t)} where ${show(t)} is wanted: ${x.js}`);
  };
  const num = (v: number) => (Object.is(v, -0) ? '(-0)' : v < 0 ? `(${v})` : `${v}`);
  /** A literal nothing has typed takes f32 or i32. */
  const settled = (x: Js): Js =>
    x.t.k === 'float'
      ? as(x, F32)
      : x.t.k === 'int'
        ? as(x, I32)
        : x.t.k === 'vec' && loose(x.t.of)
          ? as(x, vec(x.t.n, x.t.of.k === 'float' ? F32 : I32))
          : x;
  const stored = (x: Js) => (composite(x.t) && x.fresh !== true ? `R.copy(${x.js})` : x.js);

  /** The scalar type several operands share, each literal taking the others'. */
  const joined = (xs: Js[]): Type => {
    const real = xs.map((x) => scalarOf(x.t)).find((t) => !loose(t));
    if (real !== undefined) return real;
    return xs.some((x) => scalarOf(x.t).k === 'float') ? FLOAT : INT;
  };
  const shaped = (x: Js, s: Type): Js => as(x, x.t.k === 'vec' ? vec(x.t.n, s) : s);

  const ARITH: Record<string, (t: Type, a: string, b: string) => string> = {
    '+': (t, a, b) => wrap(t, `${a}+${b}`),
    '-': (t, a, b) => wrap(t, `${a}-${b}`),
    '*': (t, a, b) =>
      t.k === 'f32'
        ? `R.f(${a}*${b})`
        : t.k === 'u32'
          ? `(Math.imul(${a},${b})>>>0)`
          : `Math.imul(${a},${b})`,
    '/': (t, a, b) => (t.k === 'f32' ? `R.over(${a},${b})` : wrap(t, `Math.trunc(${a}/${b})`)),
    '%': (t, a, b) => wrap(t, `${a}%${b}`),
    '&': (t, a, b) => (t.k === 'bool' ? `(${a}&&${b})` : wrap(t, `${a}&${b}`)),
    '|': (t, a, b) => (t.k === 'bool' ? `(${a}||${b})` : wrap(t, `${a}|${b}`)),
    '^': (t, a, b) => wrap(t, `${a}^${b}`),
    '<<': (t, a, b) => wrap(t, `${a}<<${b}`),
    '>>': (t, a, b) => (t.k === 'u32' ? `(${a}>>>${b})` : `(${a}>>${b})`),
  };
  const wrap = (t: Type, js: string) =>
    t.k === 'f32'
      ? `R.f(${js})`
      : t.k === 'u32'
        ? `((${js})>>>0)`
        : t.k === 'i32'
          ? `((${js})|0)`
          : fail(`arithmetic on ${show(t)}`);

  const binary = (op: string, a: Js, b: Js): Js => {
    if (op === '&&' || op === '||')
      return { t: BOOL, js: `(${as(a, BOOL).js}${op}${as(b, BOOL).js})` };
    const test = /^(?:==|!=|<=|>=|<|>)$/.test(op);
    if (a.value !== undefined && b.value !== undefined && !test) {
      const t = joined([a, b]);
      const x = a.value;
      const y = b.value;
      const v =
        op === '+'
          ? x + y
          : op === '-'
            ? x - y
            : op === '*'
              ? x * y
              : op === '/'
                ? t.k === 'int'
                  ? Math.trunc(x / y)
                  : x / y
                : op === '<<'
                  ? x * 2 ** y
                  : fail(`${op} on literals`);
      return { t, js: num(v), value: v };
    }
    const shift = op === '<<' || op === '>>';
    const s = shift ? settled(a).t : joined([a, b]);
    const x = shaped(a, shift ? scalarOf(s) : s);
    const y = shift ? shaped(b, U32) : shaped(b, s);
    const n = x.t.k === 'vec' ? x.t.n : y.t.k === 'vec' ? y.t.n : 0;
    if (x.t.k === 'vec' && y.t.k === 'vec' && x.t.n !== y.t.n)
      fail(`${show(x.t)} ${op} ${show(y.t)}`);
    const scalar = scalarOf(x.t);
    const run = (l: string, r: string) =>
      test
        ? `(${l}${op === '==' ? '===' : op === '!=' ? '!==' : op}${r})`
        : (ARITH[op] as (t: Type, a: string, b: string) => string)(scalar, l, r);
    const out = test ? BOOL : scalar;
    if (n === 0) return { t: out, js: run(x.js, y.js) };
    return { t: vec(n, out), js: `R.each((x,y)=>${run('x', 'y')},${x.js},${y.js})`, fresh: true };
  };

  const convert = (t: Type, x: Js): string => {
    const from = x.t;
    if (from.k === 'bool') return `(${x.js}?1:0)`;
    if (t.k === 'f32') return `R.f(${x.js})`;
    if (t.k === 'bool') return `(${x.js}!==0)`;
    if (from.k === 'f32')
      return t.k === 'u32'
        ? `R.clampInt(${x.js},0,4294967295)`
        : `R.clampInt(${x.js},-2147483648,2147483647)`;
    return t.k === 'u32' ? `(${x.js}>>>0)` : `(${x.js}|0)`;
  };

  const construct = (t: Type, args: Js[]): Js => {
    if (args.length === 0) return { t, js: zero(t), fresh: true };
    if (t.k === 'vec') {
      if (args.length === 1 && args[0]?.t.k === 'vec') {
        const x = args[0] as Js;
        if (loose(t.of)) fail('a vec of literals');
        const one = convert(t.of, { t: (x.t as { of: Type }).of, js: 'x' });
        return { t, js: `R.each((x)=>${one},${x.js})`, fresh: true };
      }
      const parts = args.map((x) => shaped(x, t.of));
      if (parts.length === 1) return { t, js: `Array(${t.n}).fill(${parts[0]?.js})`, fresh: true };
      const n = parts.reduce((sum, x) => sum + (x.t.k === 'vec' ? x.t.n : 1), 0);
      if (n !== t.n) fail(`${n} numbers for ${show(t)}`);
      return {
        t,
        js: `[${parts.map((x) => (x.t.k === 'vec' ? `...${x.js}` : x.js)).join(',')}]`,
        fresh: true,
      };
    }
    if (t.k === 'array') {
      if (args.length !== t.n) fail(`${args.length} values for ${show(t)}`);
      return { t, js: `[${args.map((x) => stored(as(x, t.of))).join(',')}]`, fresh: true };
    }
    if (t.k === 'struct') {
      if (args.length !== t.fields.length) fail(`${args.length} values for ${t.name}`);
      const given = t.fields.map((x, i) => `${x.name}:${stored(as(args[i] as Js, x.type))}`);
      return { t, js: `({${given.join(',')}})`, fresh: true };
    }
    const x = args[0] as Js;
    if (loose(x.t) && (t.k !== 'f32' || x.value !== undefined) && t.k !== 'bool')
      return as(
        x.t.k === 'float' && t.k !== 'f32'
          ? { t: INT, js: '', value: Math.trunc(x.value as number) }
          : x,
        t,
      );
    return { t, js: convert(t, settled(x)) };
  };

  const call = (to: TypeName, given: Expr[], scope: Scope): Js => {
    const own = fns.get(to.name);
    if (scope.has(to.name) && own === undefined) fail(`${to.name} is a value, not a function`);
    if (to.name === 'atomicStore') {
      const [place, value] = given;
      if (place?.e !== 'unary' || place.op !== '&' || value === undefined)
        return fail('atomicStore takes &place');
      return { t: VOID, js: `${emit(place.on, scope).js}=${as(emit(value, scope), U32).js}` };
    }
    const args = given.map((x) => emit(x, scope));
    if (own !== undefined) {
      if (args.length !== own.params.length)
        fail(`${to.name} takes ${own.params.length} arguments, not ${args.length}`);
      const js = args.map((x, i) => as(x, own.params[i] as Type).js).join(',');
      return { t: own.returns, js: `${own.js}(${js})`, fresh: true };
    }
    const builtin = BUILTINS[to.name];
    if (builtin !== undefined) {
      const j = joined(args);
      const s = builtin.int ? (loose(j) ? settled({ t: j, js: '0', value: 0 }).t : j) : F32;
      if (args.length !== builtin.run.length && !builtin.int) fail(`${to.name} of ${args.length}`);
      const xs = args.map((x) => shaped(x, s));
      const wide = xs.find((x) => x.t.k === 'vec');
      const list = xs.map((x) => x.js).join(',');
      if (wide === undefined) return { t: s, js: `B.${to.name}(${list})` };
      return { t: wide.t, js: `R.each(B.${to.name},${list})`, fresh: true };
    }
    const [x, y, z] = args as [Js, Js, Js];
    switch (to.name) {
      case 'select': {
        const s = joined([x, y]);
        const a = composite(x.t) && x.t.k !== 'vec' ? x : settled(shaped(x, s));
        const b = composite(y.t) && y.t.k !== 'vec' ? y : settled(shaped(y, s));
        if (!same(a.t, b.t)) fail(`select of ${show(a.t)} and ${show(b.t)}`);
        // Both sides are worked out either way, as a GPU may.
        if (z.t.k !== 'vec') return { t: a.t, js: `((x,y,c)=>c?y:x)(${a.js},${b.js},${z.js})` };
        return { t: a.t, js: `R.each((x,y,c)=>c?y:x,${a.js},${b.js},${z.js})`, fresh: true };
      }
      case 'all':
        return { t: BOOL, js: `${x.js}.every(Boolean)` };
      case 'any':
        return { t: BOOL, js: `${x.js}.some(Boolean)` };
      case 'length':
        return { t: F32, js: `R.length(${shaped(x, F32).js})` };
      case 'distance':
        return { t: F32, js: `R.length(${binary('-', x, y).js})` };
      case 'dot':
        return { t: F32, js: `R.dot(${shaped(x, F32).js},${shaped(y, F32).js})` };
      case 'ldexp': {
        if (args.length !== 2) fail(`ldexp of ${args.length}`);
        const on = shaped(x, F32);
        const by = shaped(y, I32);
        const widths = [on, by].map(({ t }) => (t.k === 'vec' ? t.n : 1));
        if (widths[0] !== widths[1]) fail(`ldexp of ${show(on.t)} by ${show(by.t)}`);
        if (on.t.k !== 'vec') return { t: F32, js: `R.ldexp(${on.js},${by.js})` };
        return { t: on.t, js: `R.each(R.ldexp,${on.js},${by.js})`, fresh: true };
      }
      case 'bitcast': {
        const t = typeOf(to.args[0] as TypeName);
        const from = settled(x);
        const axis = scalarOf(t);
        if ((t.k === 'vec' ? t.n : 1) !== (from.t.k === 'vec' ? from.t.n : 1))
          fail(`bitcast of ${show(from.t)} to ${show(t)}`);
        const cast = (js: string) =>
          `R.bits.${axis.k}(${scalarOf(from.t).k === 'f32' ? `R.bits.from(${js})` : js})`;
        if (t.k !== 'vec') return { t, js: cast(from.js) };
        return { t, js: `R.each((x)=>${cast('x')},${from.js})`, fresh: true };
      }
    }
    // `vec3(…)` and `array(…)` take the type of what they are given.
    const bare = /^vec([234])$/.exec(to.name);
    if (bare !== null && to.args.length === 0)
      return construct(
        vec(Number(bare[1]), settled({ t: joined(args), js: '0', value: 0 }).t),
        args,
      );
    if (to.name === 'array' && to.args.length === 0) {
      const items = args.map(settled);
      return construct({ k: 'array', of: (items[0] as Js).t, n: items.length }, items);
    }
    return construct(typeOf(to), args);
  };

  const emit = (e: Expr, scope: Scope): Js => {
    switch (e.e) {
      case 'num':
        if (loose(e.type)) return { t: e.type, js: num(e.value), value: e.value };
        return { t: e.type, js: num(e.type.k === 'f32' ? f(e.value) : e.value) };
      case 'bool':
        return { t: BOOL, js: `${e.value}` };
      case 'name': {
        const found = scope.get(e.name) ?? globals.get(e.name) ?? fail(`no name ${e.name}`);
        return { t: found.t, js: found.js, value: found.value };
      }
      case 'member': {
        const on = emit(e.on, scope);
        if (on.t.k === 'struct') {
          const field = on.t.fields.find((x) => x.name === e.name);
          if (field === undefined) return fail(`${on.t.name} has no ${e.name}`);
          return { t: field.type, js: `${on.js}.${e.name}` };
        }
        if (on.t.k !== 'vec') return fail(`${show(on.t)} has no ${e.name}`);
        const axes = [...e.name].map((c) => ('xyzw'.includes(c) ? 'xyzw' : 'rgba').indexOf(c));
        if (axes.some((a) => a < 0 || a >= (on.t as { n: number }).n)) fail(`swizzle ${e.name}`);
        if (axes.length === 1) return { t: on.t.of, js: `${on.js}[${axes[0]}]` };
        return {
          t: vec(axes.length, on.t.of),
          js: `((v)=>[${axes.map((a) => `v[${a}]`).join(',')}])(${on.js})`,
          fresh: true,
        };
      }
      case 'index': {
        const on = emit(e.on, scope);
        const i = settled(emit(e.at, scope));
        if (i.t.k !== 'i32' && i.t.k !== 'u32') fail(`an index of ${show(i.t)}`);
        if (on.t.k !== 'array' && on.t.k !== 'vec') return fail(`an index into ${show(on.t)}`);
        return { t: on.t.of, js: `${on.js}[I(${i.js},${on.js}.length)]` };
      }
      case 'call':
        return call(e.to, e.args, scope);
      case 'unary': {
        const on = emit(e.on, scope);
        if (e.op === '!') return { t: BOOL, js: `(!${as(on, BOOL).js})` };
        if (e.op === '-') {
          if (on.value !== undefined) return { t: on.t, js: num(-on.value), value: -on.value };
          if (on.t.k === 'vec') return { t: on.t, js: `R.each((x)=>-x,${on.js})`, fresh: true };
          return { t: on.t, js: on.t.k === 'i32' ? `((-${on.js})|0)` : `(-${on.js})` };
        }
        if (e.op === '~') return { t: on.t, js: wrap(on.t, `~${on.js}`) };
        return fail(`the operator ${e.op}`);
      }
      case 'binary':
        return binary(e.op, emit(e.a, scope), emit(e.b, scope));
    }
  };

  /** A function's statements, marking each block as run. */
  const body = (fn: string, returns: Type) => {
    let blocks = 0;
    const block = (list: Stmt[], outer: Scope, marks = true): string => {
      const scope: Scope = new Map(outer);
      const here = new Set<string>();
      const mark = marks ? `H.add(${JSON.stringify(`${fn}#${blocks++}`)});` : '';
      return `{${mark}${list.map((s) => statement(s, scope, here)).join('')}}`;
    };
    const statement = (s: Stmt, scope: Scope, here: Set<string>): string => {
      switch (s.s) {
        case 'declare': {
          if (here.has(s.name)) fail(`${s.name} is declared twice in one scope of ${fn}`);
          here.add(s.name);
          const want = s.type === undefined ? undefined : typeOf(s.type);
          const raw = s.init === undefined ? undefined : emit(s.init, scope);
          const js = fresh(s.name);
          if (s.how === 'const' && want === undefined && raw?.value !== undefined) {
            scope.set(s.name, { js: raw.js, t: raw.t, value: raw.value, writes: false });
            return '';
          }
          const init =
            raw === undefined ? undefined : want === undefined ? settled(raw) : as(raw, want);
          const t = want ?? init?.t ?? fail(`${s.name} has no type`);
          if (t.k === 'void') fail(`${s.name} takes a call that gives nothing`);
          scope.set(s.name, { js, t, writes: s.how === 'var' });
          return `let ${js}=${init === undefined ? zero(t) : stored(init)};`;
        }
        case 'assign': {
          if (s.to === null) return `${emit(s.value, scope).js};`;
          let root: Expr = s.to;
          while (root.e === 'member' || root.e === 'index') root = root.on;
          if (root.e !== 'name') return fail('an assignment to no variable');
          if ((scope.get(root.name) ?? globals.get(root.name))?.writes !== true)
            fail(`${root.name} cannot be assigned`);
          const to = emit(s.to, scope);
          const value = emit(s.value, scope);
          const next = s.op === '=' ? value : binary(s.op.slice(0, -1), to, value);
          return `${to.js}=${stored(as(next, to.t))};`;
        }
        case 'if': {
          const other = s.other === undefined ? '' : `else ${block(s.other, scope)}`;
          return `if(${as(emit(s.on, scope), BOOL).js})${block(s.then, scope)}${other}`;
        }
        case 'for': {
          const inner: Scope = new Map(scope);
          const init = s.init === undefined ? '' : statement(s.init, inner, new Set());
          const cond = s.on === undefined ? '' : as(emit(s.on, inner), BOOL).js;
          const step = s.step === undefined ? '' : statement(s.step, inner, new Set());
          return `{${init}for(;${cond};${step.replace(/;$/, '')})${block(s.body, inner)}}`;
        }
        case 'switch': {
          const on = settled(emit(s.on, scope));
          const arms = s.cases.map(({ at, body }) => {
            const labels = at.map((x) =>
              x === null ? 'default:' : `case ${as(emit(x, scope), on.t).js}:`,
            );
            // WGSL asks every switch for a default; one that only fills that rule is not a block to reach.
            const marks = !at.includes(null) || at.length > 1;
            return `${labels.join('')}${block(body, scope, marks)}break;`;
          });
          return `switch(${on.js}){${arms.join('')}}`;
        }
        case 'block':
          return block(s.body, scope);
        case 'return':
          if (s.value === undefined) return 'return;';
          return `return ${stored(as(emit(s.value, scope), returns))};`;
        case 'break':
        case 'continue':
          return `${s.s};`;
        case 'call':
          return `${emit(s.call, scope).js};`;
      }
    };
    return { block, count: () => blocks };
  };

  for (const a of module.aliases) types.set(a.name, typeOf(a.type));
  for (const s of module.structs) {
    const fields = s.fields.map((x) => ({ name: x.name, type: typeOf(x.type) }));
    types.set(s.name, { k: 'struct', name: s.name, fields });
  }
  const bindings: { at: number; js: string; t: Type }[] = [];
  const lines: string[] = [];
  const privates: string[] = [];
  const declared = new Set<string>();
  const once = (n: string) => {
    if (declared.has(n)) fail(`${n} is declared twice in the module`);
    declared.add(n);
  };
  for (const s of [...module.structs, ...module.aliases]) once(s.name);
  for (const g of module.globals) {
    once(g.name);
    const js = fresh(g.name);
    const init = g.init === undefined ? undefined : emit(g.init, new Map());
    if (g.how === 'const') {
      const x = g.type === undefined ? (init as Js) : as(init as Js, typeOf(g.type));
      lines.push(`const ${js}=${x.js};`);
      globals.set(g.name, {
        js,
        t: x.t,
        value: g.type === undefined ? x.value : undefined,
        writes: false,
      });
      if (init?.value !== undefined) constants.set(g.name, init.value);
      continue;
    }
    const t = g.type === undefined ? settled(init as Js).t : typeOf(g.type);
    lines.push(`let ${js};`);
    globals.set(g.name, { js, t, writes: true });
    if (g.binding !== undefined) bindings.push({ at: g.binding, js, t });
    else privates.push(`${js}=${init === undefined ? zero(t) : stored(as(init, t))};`);
  }
  for (const fn of module.fns) {
    once(fn.name);
    fns.set(fn.name, {
      js: fresh(fn.name),
      params: fn.params.map((x) => typeOf(x.type)),
      returns: fn.returns === undefined ? VOID : typeOf(fn.returns),
    });
  }
  const entries: string[] = [];
  for (const fn of module.fns) {
    const own = fns.get(fn.name) as { js: string; params: Type[]; returns: Type };
    const scope: Scope = new Map();
    const params = fn.params.map((x, i) => {
      const js = fresh(x.name);
      scope.set(x.name, { js, t: own.params[i] as Type, writes: false });
      return js;
    });
    const b = body(fn.name, own.returns);
    // A function's parameters and its body's declarations share one scope.
    const clash = fn.body.find((s) => s.s === 'declare' && scope.has(s.name));
    if (clash?.s === 'declare') fail(`${clash.name} is declared twice in ${fn.name}`);
    lines.push(`function ${own.js}(${params.join(',')})${b.block(fn.body, scope)}`);
    seen.blocks.set(fn.name, Math.max(b.count(), seen.blocks.get(fn.name) ?? 0));
    if (fn.size !== undefined) {
      const given = fn.params.map((x) =>
        x.builtin === 'global_invocation_id'
          ? 'id'
          : x.builtin === 'num_workgroups'
            ? 'groups'
            : fail(`the builtin ${x.builtin}`),
      );
      entries.push(
        `${JSON.stringify(fn.name)}:(gx,gy)=>{const groups=[gx,gy,1];const size=${fn.size};for(let y=0;y<gy;y++)for(let x=0;x<gx*size;x++){const id=[x,y,0];${privates.join('')}${own.js}(${given.join(',')});}}`,
      );
    }
  }
  const views = bindings.map(({ at, js, t }) => `${at}:(b)=>{${js}=${view(t, fail)};}`);
  const made_ = new Function(
    'R',
    'B',
    'H',
    'L',
    'I',
    `"use strict";${lines.join('\n')}\nreturn {bind:{${views.join(',')}},run:{${entries.join(',')}}};`,
  )(RUNTIME, RUNTIME.builtins, seen.ran, laid, (i: number, n: number) => {
    if (i >= 0 && i < n) return i;
    throw new Error(`WGSL: index ${i} of ${n}`);
  }) as {
    bind: Record<number, (b: ArrayBuffer) => void>;
    run: Record<string, (x: number, y: number) => void>;
  };
  return {
    bindings: bindings.map((b) => b.at),
    bind(buffers) {
      for (const { at } of bindings) {
        const buffer = buffers.get(at);
        if (buffer === undefined) throw new Error(`WGSL: nothing is bound at ${at}`);
        made_.bind[at]?.(buffer);
      }
    },
    dispatch(entry, x, y) {
      const run = made_.run[entry];
      if (run === undefined) throw new Error(`WGSL: no entry point ${entry}`);
      run(x, y);
    },
  };
}

const VIEWS: Record<string, string> = {
  f32: 'Float32Array',
  u32: 'Uint32Array',
  i32: 'Int32Array',
};

/** JS viewing the buffer `b` as a binding of type `t`. */
function view(t: Type, fail: (what: string) => never): string {
  if (t.k === 'vec') return `new ${VIEWS[t.of.k]}(b,0,${t.n})`;
  if (t.k !== 'array') return fail(`a binding of ${show(t)}`);
  const of = t.of.k === 'atomic' ? t.of.of : t.of;
  if (VIEWS[of.k] !== undefined) return `new ${VIEWS[of.k]}(b,0,Math.floor(b.byteLength/4))`;
  if (of.k === 'vec') return `L(new ${VIEWS[of.of.k]}(b),${of.n === 2 ? 2 : 4},${of.n},null)`;
  if (of.k === 'struct' && of.fields.every((x) => x.type.k === 'f32'))
    return `L(new Float32Array(b),${of.fields.length},0,${JSON.stringify(of.fields.map((x) => x.name))})`;
  return fail(`a binding of ${show(t)}`);
}

/** A buffer of vecs or of structs of f32s, read and written an element at a time. */
function laid(
  data: Float32Array,
  stride: number,
  n: number,
  fields: string[] | null,
): { readonly length: number } {
  const length = Math.floor(data.length / stride);
  return new Proxy({ length } as { length: number } & Record<string, unknown>, {
    get(_, key) {
      if (key === 'length') return length;
      const o = Number(key) * stride;
      if (fields === null) return Array.from(data.subarray(o, o + n));
      return Object.fromEntries(fields.map((name, i) => [name, data[o + i]]));
    },
    set(_, key, value) {
      if (fields !== null) return false;
      data.set(value as number[], Number(key) * stride);
      return true;
    },
  });
}
