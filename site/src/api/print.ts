import {
  CONSTRUCTOR,
  exported,
  exportedIds,
  type Node,
  type Param,
  type Signature,
  type Type,
  type TypeParam,
} from './typedoc';

/** A run of signature text, kinded so the page can color it and link the names that have entries. */
export interface Tok {
  kind: 'kw' | 'name' | 'type' | 'ref' | 'lit' | 'param' | 'punct';
  text: string;
}

/** Past this many characters a signature puts each parameter, or each union arm, on its own line. */
const WIDE = 72;

export const tok = (kind: Tok['kind'], text: string): Tok => ({ kind, text });
const p = (text: string): Tok => tok('punct', text);

export const width = (ts: Tok[]): number => ts.reduce((n, t) => n + t.text.length, 0);

export function join(parts: Tok[][], sep: string): Tok[] {
  return parts.flatMap((part, i) => (i ? [p(sep), ...part] : part));
}

/** Prints a TypeDoc type back as TypeScript, closely enough to read. */
export function type(t: Type | undefined): Tok[] {
  if (!t) return [tok('type', 'unknown')];
  switch (t.type) {
    case 'intrinsic':
      return [tok('type', t.name ?? 'unknown')];
    case 'reference': {
      const name = t.name ?? '?';
      const args = t.typeArguments?.length
        ? [p('<'), ...join(t.typeArguments.map(type), ', '), p('>')]
        : [];
      const linked =
        !t.refersToTypeParameter &&
        typeof t.target === 'number' &&
        exportedIds.has(t.target) &&
        exported.has(name);
      return [tok(linked ? 'ref' : 'type', name), ...args];
    }
    case 'union':
      return join(
        (t.types ?? []).map((u) => at(u, 1)),
        ' | ',
      );
    case 'intersection':
      return join(
        (t.types ?? []).map((u) => at(u, 2)),
        ' & ',
      );
    case 'array':
      return [...at(t.elementType, 4), p('[]')];
    case 'literal':
      return [tok('lit', literal(t.value))];
    case 'tuple':
      return [p('['), ...join((t.elements ?? []).map(type), ', '), p(']')];
    case 'namedTupleMember':
      return [tok('param', `${t.name}${t.isOptional ? '?' : ''}`), p(': '), ...type(t.element)];
    case 'typeOperator':
      return [tok('kw', t.operator ?? ''), p(' '), ...at(t.target as Type, 3)];
    case 'indexedAccess':
      return [...at(t.objectType, 4), p('['), ...type(t.indexType), p(']')];
    case 'reflection':
      return t.declaration ? object(t.declaration) : [p('{}')];
    case 'mapped':
      return [
        p(`{ ${modifier(t.readonlyModifier, 'readonly ')}[`),
        tok('param', t.parameter ?? ''),
        p(' in '),
        ...type(t.parameterType),
        ...(t.nameType ? [p(' '), tok('kw', 'as'), p(' '), ...type(t.nameType)] : []),
        p(`]${modifier(t.optionalModifier, '?')}: `),
        ...type(t.templateType),
        p(' }'),
      ];
    case 'query':
      return [tok('kw', 'typeof'), p(' '), ...type(t.queryType)];
    case 'conditional':
      return [
        ...at(t.checkType, 1),
        p(' '),
        tok('kw', 'extends'),
        p(' '),
        ...at(t.extendsType, 1),
        p(' ? '),
        ...type(t.trueType),
        p(' : '),
        ...type(t.falseType),
      ];
    case 'inferred':
      return [
        tok('kw', 'infer'),
        p(' '),
        tok('type', t.name ?? '?'),
        ...(t.constraint ? [p(' '), tok('kw', 'extends'), p(' '), ...type(t.constraint)] : []),
      ];
    case 'rest':
      return [p('...'), ...at(t.elementType, 1)];
    case 'optional':
      return [...at(t.elementType, 4), p('?')];
    case 'templateLiteral': {
      const raw = (s: string) => s.replace(/[`\\]|\$\{/g, '\\$&');
      return [
        tok('lit', `\`${raw(t.head ?? '')}`),
        ...(t.tail ?? []).flatMap(([at, s]) => [
          tok('lit', '${'),
          ...type(at),
          tok('lit', `}${raw(s)}`),
        ]),
        tok('lit', '`'),
      ];
    }
    case 'predicate':
      return [
        ...(t.asserts ? [tok('kw', 'asserts'), p(' ')] : []),
        tok('param', t.name ?? ''),
        ...(t.targetType ? [p(' '), tok('kw', 'is'), p(' '), ...type(t.targetType)] : []),
      ];
    default:
      return [tok('type', t.name ?? t.type)];
  }
}

/** A literal type's value as TypeScript source; TypeDoc gives a bigint as `{ value, negative }`. */
function literal(v: unknown): string {
  if (typeof v === 'string')
    return `'${v.replace(/[\\']/g, '\\$&').replace(/\n/g, '\\n').replace(/\r/g, '\\r')}'`;
  if (v && typeof v === 'object' && 'value' in v) {
    const big = v as { value: string; negative?: boolean };
    return `${big.negative ? '-' : ''}${big.value}n`;
  }
  return String(v);
}

/** A function type with nothing else in its object: printed as an arrow. */
const isArrow = (d: Node | undefined): boolean =>
  d?.signatures?.length === 1 && !d.children?.length && !d.indexSignatures?.length;

/** How tightly a printed type binds: 0 for arrows and conditionals, up to 4 for postfix and primary types. */
function binding(t: Type): number {
  switch (t.type) {
    case 'conditional':
    case 'predicate':
      return 0;
    case 'reflection':
      return isArrow(t.declaration) ? 0 : 4;
    case 'union':
      return 1;
    case 'intersection':
      return 2;
    case 'typeOperator':
    case 'query':
    case 'inferred':
      return 3;
    default:
      return 4;
  }
}

/** `t`, parenthesized where it sits somewhere that binds tighter than it does. */
function at(t: Type | undefined, min: number): Tok[] {
  const inner = type(t);
  return t && binding(t) < min ? [p('('), ...inner, p(')')] : inner;
}

/** A mapped type's `+`/`-` modifier on `readonly` or `?`, as TypeScript writes it. */
const modifier = (m: string | undefined, text: string): string =>
  m === '+' ? text : m === '-' ? `-${text}` : '';

function object(d: Node): Tok[] {
  if (isArrow(d)) {
    const signature = d.signatures?.[0] as Signature;
    return d.kind === CONSTRUCTOR
      ? [...newHead(signature), ...arrow(signature)]
      : arrow(signature);
  }
  const indexes = (d.indexSignatures ?? []).map((s) => [
    p(s.flags?.isReadonly ? 'readonly [' : '['),
    ...join((s.parameters ?? []).map(param), ', '),
    p(']: '),
    ...type(s.type),
  ]);
  const fields = (d.children ?? []).flatMap((c) => {
    const ro = c.flags?.isReadonly ? 'readonly ' : '';
    const opt = c.flags?.isOptional ? '?' : '';
    if (c.kind === CONSTRUCTOR)
      return c.signatures?.map((s) => construct(s)) ?? [];
    if (c.signatures?.length) return c.signatures.map((s) => [tok('param', c.name), ...call(s)]);
    return [[p(ro), tok('param', `${c.name}${opt}`), p(': '), ...type(c.type)]];
  });
  const calls = (d.signatures ?? []).map((s) => call(s));
  return [p('{ '), ...join([...calls, ...indexes, ...fields], '; '), p(' }')];
}

export function generics(tp: TypeParam[] | undefined): Tok[] {
  if (!tp?.length) return [];
  const each = tp.map((t) => [
    ...[t.flags?.isConst && 'const', t.flags?.isIn && 'in', t.flags?.isOut && 'out']
      .filter((kw): kw is string => !!kw)
      .flatMap((kw) => [tok('kw', kw), p(' ')]),
    tok('type', t.name),
    ...(t.type ? [p(' '), tok('kw', 'extends'), p(' '), ...type(t.type)] : []),
    ...(t.default ? [p(' = '), ...type(t.default)] : []),
  ]);
  return [p('<'), ...join(each, ', '), p('>')];
}

function param(x: Param): Tok[] {
  const opt = x.flags?.isOptional || x.defaultValue ? '?' : '';
  return [
    p(x.flags?.isRest ? '...' : ''),
    tok('param', `${x.name}${opt}`),
    p(': '),
    ...type(x.type),
  ];
}

/** `<T>(a: A, b: B)`, broken one parameter per line when `lead` plus the flat form runs wide. */
export function head(s: Signature, lead = 0, suffix = 0): Tok[] {
  const ps = (s.parameters ?? []).map(param);
  const flat = [...generics(s.typeParameters), p('('), ...join(ps, ', '), p(')')];
  if (ps.length < 2 || lead + width(flat) + suffix <= WIDE) return flat;
  return [...generics(s.typeParameters), p('(\n  '), ...join(ps, ',\n  '), p(',\n)')];
}

/** A method's call shape: `(a: A): R`. */
export function call(s: Signature, lead = 0): Tok[] {
  const result = [p(': '), ...type(s.type)];
  return [...head(s, lead, width(result)), ...result];
}

/** The keyword prefix of a construct signature or constructor type. */
const newHead = (s: Signature): Tok[] => [
  ...(s.flags?.isAbstract ? [tok('kw', 'abstract'), p(' ')] : []),
  tok('kw', 'new'),
  p(' '),
];

function construct(s: Signature): Tok[] {
  const lead = newHead(s);
  return [...lead, ...call(s, width(lead))];
}

/** A function type: `(a: A) => R`. */
export function arrow(s: Signature): Tok[] {
  const result = [p(' => '), ...type(s.type)];
  return [...head(s, 0, width(result)), ...result];
}

/** A type alias's body, one union arm per line when it runs wide. */
export function body(t: Type | undefined, lead: number): Tok[] {
  const flat = type(t);
  if (t?.type !== 'union' || lead + width(flat) <= WIDE) return flat;
  return (t.types ?? []).flatMap((arm) => [p('\n  | '), ...at(arm, 1)]);
}
