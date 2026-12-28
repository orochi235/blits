import { words } from '../nav';
import {
  arrow,
  body,
  call,
  generics,
  head,
  join,
  type Tok,
  tok,
  type as typeOf,
  width,
} from './print';
import {
  CONSTRUCTOR,
  type Comment,
  exports,
  KIND,
  type Node,
  type Part,
  type Signature,
} from './typedoc';

/** A doc comment for display, as paragraphs. */
export type DocPart = Part & { parameter?: true };
export type Doc = DocPart[][];

/** One row of a field or parameter table. */
export interface Row {
  name: string;
  /** A member's bare name, which its anchor `api-<Entry>.<key>` is built from. */
  key?: string;
  method?: boolean;
  type: Tok[];
  doc: Doc;
  deprecated: boolean;
  /** What a deprecated row says to use instead, from its `@deprecated` tag. */
  deprecation: Doc;
}

interface Overload {
  signature: Tok[];
  params: Row[];
  doc: Doc;
  deprecated: boolean;
  deprecation: Doc;
}

export interface Entry {
  name: string;
  kind: string;
  word: string;
  signature: Tok[];
  doc: Doc;
  deprecated: boolean;
  deprecation: Doc;
  members: Row[];
  params: Row[];
  overloads?: Overload[];
}

/** Breaks parts into paragraphs at blank lines, keeping code spans whole. */
export function paragraphs(parts: Part[], scope: Signature['parameters'] = []): Doc {
  const out: Doc = [[]];
  for (const part of parts) {
    if (part.kind !== 'text') {
      const label = part.text.replace(/^`+|`+$/g, '');
      const parameter = part.kind === 'code' && scope.some((p) => p.name === label);
      out[out.length - 1]?.push(parameter ? { ...part, parameter: true } : part);
      continue;
    }
    part.text.split(/\n\s*\n/).forEach((text, i) => {
      if (i) out.push([]);
      if (text) out[out.length - 1]?.push({ kind: 'text', text });
    });
  }
  return out.filter((para) => para.some((x) => x.text.trim()));
}

const deprecated = (c: Comment | undefined) => !!c?.blockTags?.some((b) => b.tag === '@deprecated');
const deprecation = (c: Comment | undefined, scope?: Signature['parameters']): Doc =>
  paragraphs(c?.blockTags?.find((b) => b.tag === '@deprecated')?.content ?? [], scope);

function wordOf(c: Comment | undefined): string | undefined {
  const tag = c?.blockTags?.find((b) => b.tag === '@category');
  return tag?.content
    .map((p) => p.text)
    .join('')
    .trim();
}

/** A member's rows: one for a field, one per overload for a method. */
function member(c: Node, outer?: Signature['parameters']): Row[] {
  const name = `${c.flags?.isReadonly ? 'readonly ' : ''}${c.name}${c.flags?.isOptional ? '?' : ''}`;
  const row = (comment: Comment | undefined, type: Tok[], method: boolean, scope = outer): Row => ({
    name,
    key: c.name,
    method,
    type,
    doc: paragraphs(comment?.summary ?? [], scope),
    deprecated: deprecated(comment),
    deprecation: deprecation(comment, scope),
  });
  const accessor = c.getSignature ?? c.setSignature;
  if (accessor) {
    const value = c.getSignature?.type ?? c.setSignature?.parameters?.[0]?.type;
    return [row(accessor.comment ?? c.comment, typeOf(value), false, accessor.parameters)];
  }
  if (!c.signatures?.length) return [row(c.comment, typeOf(c.type), false)];
  return c.signatures.map((sig) => row(sig.comment ?? c.comment, arrow(sig), true, sig.parameters));
}

/** A function's parameters worth a table, each overload adding those an earlier one didn't list. */
function params(sigs: Signature[]): Row[] {
  const out: Row[] = [];
  for (const sig of sigs) {
    const seen = new Set(out.map((r) => r.name));
    out.push(...paramsOf(sig).filter((r) => !seen.has(r.name)));
  }
  return out;
}

/** One signature's parameters worth a table: those with their own doc, and the fields of any inline object. */
function paramsOf(sig: Signature): Row[] {
  return (sig.parameters ?? []).flatMap((x): Row[] => {
    const opt = x.flags?.isOptional || x.defaultValue ? '?' : '';
    const own: Row[] = x.comment
      ? [
          {
            name: `${x.name}${opt}`,
            type: typeOf(x.type),
            doc: paragraphs(x.comment.summary ?? [], sig.parameters),
            deprecated: deprecated(x.comment),
            deprecation: deprecation(x.comment, sig.parameters),
          },
        ]
      : [];
    const fields = x.type?.type === 'reflection' ? (x.type.declaration?.children ?? []) : [];
    return [
      ...own,
      ...fields
        .flatMap((field) => member(field, sig.parameters))
        .map((r) => ({
          ...r,
          name: r.name.startsWith('readonly ')
            ? `readonly ${x.name}.${r.name.slice(9)}`
            : `${x.name}.${r.name}`,
          key: `${x.name}.${r.key}`,
        })),
    ];
  });
}

function signature(n: Node, kind: string): Tok[] {
  const intro = (kw: string) => [tok('kw', kw), tok('punct', ' '), tok('name', n.name)];
  if (kind === 'function' && n.signatures?.length) {
    const lead = intro('function');
    return join(
      n.signatures.map((sig) => [...lead, ...call(sig, width(lead))]),
      '\n',
    );
  }
  if (kind === 'type') {
    const lead = [...intro('type'), ...generics(n.typeParameters), tok('punct', ' = ')];
    return [...lead, ...body(n.type, width(lead))];
  }
  if (kind === 'const') return [...intro('const'), tok('punct', ': '), ...typeOf(n.type)];
  const ext = n.extendedTypes?.length
    ? [
        tok('punct', ' '),
        tok('kw', 'extends'),
        tok('punct', ' '),
        ...join(n.extendedTypes.map(typeOf), ', '),
      ]
    : [];
  const lines = calls(n, kind).map((line) => [
    tok('punct', '\n  '),
    ...line.map((t) => ({ ...t, text: t.text.replace(/\n/g, '\n  ') })),
    tok('punct', ';'),
  ]);
  return [
    ...intro(kind === 'class' ? 'class' : 'interface'),
    ...generics(n.typeParameters),
    ...ext,
    ...(lines.length ? [tok('punct', ' {'), ...lines.flat(), tok('punct', '\n}')] : []),
  ];
}

/** The ways to call or construct a class or interface, which its member rows don't show. */
function calls(n: Node, kind: string): Tok[][] {
  if (kind === 'interface')
    return [
      ...(n.signatures ?? []).map((s) => call(s, 2)),
      ...constructors(n).map((s) => [tok('kw', 'new'), tok('punct', ' '), ...call(s, 6)]),
    ];
  if (kind !== 'class') return [];
  return callable(n, kind).map((s) => [tok('kw', 'constructor'), ...head(s, 13)]);
}

const constructors = (n: Node): Signature[] =>
  n.children?.filter((c) => c.kind === CONSTRUCTOR).flatMap((c) => c.signatures ?? []) ?? [];

/** The signatures whose parameters an entry tables. */
function callable(n: Node, kind: string): Signature[] {
  if (kind === 'function') return n.signatures ?? [];
  if (kind === 'interface') return [...(n.signatures ?? []), ...constructors(n)];
  if (kind === 'class') return constructors(n);
  return [];
}

const paramName = (row: Row) => row.name.replace(/^readonly |\?$/g, '');

function splitParams(sigs: Signature[]): Set<string> {
  const seen = new Map<string, string>();
  const separate = new Set<string>();
  for (const sig of sigs)
    for (const row of paramsOf(sig)) {
      const name = paramName(row);
      const description = JSON.stringify(row);
      if (seen.has(name) && description !== seen.get(name)) separate.add(name);
      seen.set(name, description);
    }
  return separate;
}

function overloadsOf(n: Node, kind: string, split: ReadonlySet<string>): Overload[] | undefined {
  const signatures = n.signatures ?? [];
  if (kind !== 'function' || signatures.length < 2) return undefined;
  const comments = signatures.map((sig) => {
    const comment = sig.comment ?? n.comment;
    return {
      doc: paragraphs(comment?.summary ?? [], sig.parameters),
      deprecated: deprecated(comment),
      deprecation: deprecation(comment, sig.parameters),
    };
  });
  const first = JSON.stringify(comments[0]);
  if (split.size === 0 && comments.every((c) => JSON.stringify(c) === first)) return undefined;
  const lead = [tok('kw', 'function'), tok('punct', ' '), tok('name', n.name)];
  return signatures.map((sig, i) => ({
    ...(comments[i] as Omit<Overload, 'signature' | 'params'>),
    params: paramsOf(sig).filter((row) => split.has(paramName(row))),
    signature: [...lead, ...call(sig, width(lead))],
  }));
}

function entry(n: Node): Entry {
  const kind = KIND[n.kind] ?? 'export';
  const sig = n.signatures?.[0];
  const comment = kind === 'function' ? (sig?.comment ?? n.comment) : n.comment;
  const word = wordOf(n.comment) ?? wordOf(sig?.comment);
  if (!word) throw new Error(`site: ${n.name} has no @category, so the reference cannot file it`);
  if (!words.some((w) => w.slug === word))
    throw new Error(`site: ${n.name} is filed under ${word}, which is not a page`);
  const split = kind === 'function' ? splitParams(n.signatures ?? []) : new Set<string>();
  const overloads = overloadsOf(n, kind, split);
  const scope = kind === 'function' ? sig?.parameters : undefined;
  const doc = paragraphs(comment?.summary ?? [], scope);
  if (kind === 'interface') {
    const summary = JSON.stringify(doc);
    for (const s of callable(n, kind)) {
      const details = paragraphs(s.comment?.summary ?? [], s.parameters);
      if (JSON.stringify(details) !== summary) doc.push(...details);
    }
  }
  const members = membersOf(n)
    .filter((c) => !inheritedSources.has(c.id))
    .flatMap((child) => member(child));
  const seen = new Set<string>();
  return {
    name: n.name,
    kind,
    word,
    signature: signature(n, kind),
    doc: overloads === undefined ? doc : [],
    deprecated: overloads === undefined && deprecated(comment),
    deprecation: overloads === undefined ? deprecation(comment, scope) : [],
    ...(overloads === undefined ? {} : { overloads }),
    members:
      kind === 'type'
        ? members.filter((row) => {
            const key = JSON.stringify(row);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
        : members,
    params: params(callable(n, kind)).filter((row) => !split.has(paramName(row))),
  };
}

/** Documented fields defined in an alias's own object body or top-level arms. */
function aliasFields(type: Node['type']): Node[] {
  const arms =
    type?.type === 'union' || type?.type === 'intersection' ? (type.types ?? []) : [type];
  return arms.flatMap((arm) =>
    arm?.type === 'reflection'
      ? (arm.declaration?.children ?? []).filter((child) =>
          member(child).some((row) => row.doc.length || row.deprecation.length),
        )
      : [],
  );
}

export const membersOf = (n: Node): Node[] =>
  KIND[n.kind] === 'interface' || KIND[n.kind] === 'class'
    ? (n.children ?? []).filter((c) => c.kind !== CONSTRUCTOR)
    : KIND[n.kind] === 'const' && n.type?.type === 'reflection'
      ? (n.type.declaration?.children ?? [])
      : KIND[n.kind] === 'type'
        ? aliasFields(n.type)
        : [];

const exportById = new Map(exports.map((n) => [n.id, n]));
const memberIds = new Map(exports.flatMap(membersOf).map((c) => [c.id, c]));
const contract = (node: Node) =>
  member(node)
    .map((row) => row.type.map((t) => t.text).join(''))
    .join('\n');
const sameContract = (a: Node, b: Node) => contract(a) === contract(b);

/** A rendered base member to link to instead of duplicating it in the derived table. */
export const inheritedSources = new Map<number, number>();
for (const n of exports) {
  for (const child of membersOf(n)) {
    const from = child.inheritedFrom?.target;
    if (from === undefined) continue;
    const parent = memberIds.get(from);
    if (parent !== undefined && from !== child.id) {
      // TypeDoc resolves type arguments on the inherited reflection. Render it where that changes
      // the signature, so links name the concrete contract the derived interface exposes.
      if (sameContract(child, parent)) inheritedSources.set(child.id, from);
      continue;
    }
    for (const ext of n.extendedTypes ?? []) {
      const base = ext.name === 'Omit' ? ext.typeArguments?.[0] : undefined;
      const owner = typeof base?.target === 'number' ? exportById.get(base.target) : undefined;
      const source = owner && membersOf(owner).find((c) => c.name === child.name);
      if (source && source.id !== child.id && sameContract(child, source)) {
        inheritedSources.set(child.id, source.id);
        break;
      }
    }
  }
}

export const entries: Entry[] = exports.map(entry).sort((a, b) => a.name.localeCompare(b.name));

export const entriesFor = (word: string): Entry[] => entries.filter((e) => e.word === word);
