import ts from 'typescript';
import { type Entry, entries, inheritedSources, membersOf } from './entries';
import { exports } from './typedoc';

const declarations = new Map(exports.map((n) => [n.name, n]));
const byName = new Map(entries.map((e) => [e.name, e]));

/** Each export's reflection id, and each of its members', mapped to the entry and anchor it links to. */
const byId = new Map<number, { entry: Entry; anchor: string }>();
for (const n of exports) {
  const entry = byName.get(n.name);
  if (!entry) continue;
  byId.set(n.id, { entry, anchor: `api-${entry.name}` });
  for (const c of membersOf(n))
    if (entry.members.some((m) => m.key === c.name))
      byId.set(c.id, { entry, anchor: `api-${entry.name}.${c.name}` });
}
/** Each inherited member, `Glide.push`, mapped to the row of the member it copies, `Moving.push`. */
const inherited = new Map<string, { entry: Entry; anchor: string }>();
function inheritedRow(id: number): ReturnType<typeof byId.get> {
  const path = new Set<number>();
  let at = id;
  let hit = byId.get(at);
  while (hit === undefined) {
    const from = inheritedSources.get(at);
    if (from === undefined || path.has(at)) return undefined;
    path.add(at);
    at = from;
    hit = byId.get(at);
  }
  for (const copy of path) byId.set(copy, hit);
  return hit;
}

for (const n of exports)
  for (const c of membersOf(n)) {
    if (!inheritedSources.has(c.id)) continue;
    const hit = inheritedRow(c.id);
    if (hit !== undefined) inherited.set(`${n.name}.${c.name}`, hit);
  }

/** Each method name, mapped to the entries that have one by that name. */
const methods = new Map<string, Entry[]>();
for (const e of entries)
  for (const m of e.members)
    if (m.method && m.key && !methods.get(m.key)?.includes(e))
      methods.set(m.key, [...(methods.get(m.key) ?? []), e]);

/** An entry's member by name, its own row or the row of the member it inherits. */
const member = (entry: Entry, key: string) =>
  entry.members.some((m) => m.key === key)
    ? { entry, anchor: `api-${entry.name}.${key}` }
    : inherited.get(`${entry.name}.${key}`);

/**
 * What a code span names, if it names an export: `Mix`, `Mix.cue()`, `Mix.cue`, or `mix.cue` for an
 * instance. A bare member name resolves against `owner`, the entry whose doc it appears in, ahead
 * of an export by that name. Outside its owner, a name shared by an export and a method
 * requires an explicit link. A bare method name must belong to just one entry. Explicit links look like `{@link Mix.seek | seek}`
 * in a doc comment, ``[`seek`](Mix.seek)`` on a page.
 */
export function resolve(
  code: string,
  owner?: string,
): { entry: Entry; anchor: string } | undefined {
  const span = code.trim();
  const call = /^(\w+(?:\.\w+)?)\s*(?:<[\s\S]*>)?\([\s\S]*\)$/.exec(span);
  const text = call?.[1] ?? span;
  const bare = /^\w+$/.test(text);
  const own = bare && owner ? byName.get(owner) : undefined;
  const mine = own && member(own, text);
  if (mine) return mine;
  const whole = byName.get(text);
  if (whole) {
    if (methods.has(text)) return undefined;
    const signatures = declarations.get(text)?.signatures;
    if (call && whole.kind === 'function' && signatures?.length) {
      const source = ts.createSourceFile('span.ts', span, ts.ScriptTarget.Latest, false);
      const statement = source.statements[0];
      if (
        statement &&
        ts.isExpressionStatement(statement) &&
        ts.isCallExpression(statement.expression)
      ) {
        const args = statement.expression.arguments;
        if (
          !args.some(ts.isSpreadElement) &&
          !signatures.some(
            (sig) =>
              (sig.parameters?.length ?? 0) >= args.length ||
              sig.parameters?.some((p) => p.flags?.isRest),
          )
        )
          return undefined;
      }
    }
    return { entry: whole, anchor: `api-${whole.name}` };
  }
  if (bare) {
    const has = methods.get(text) ?? [];
    return has.length === 1 && has[0] ? member(has[0], text) : undefined;
  }
  const dotted = /^(\w+)\.(\w+)$/.exec(text);
  if (!dotted) return undefined;
  const [, name = '', key = ''] = dotted;
  for (const n of [name, name[0]?.toUpperCase() + name.slice(1)]) {
    const entry = byName.get(n);
    const hit = entry && member(entry, key);
    if (hit) return hit;
  }
  return undefined;
}

/** What a link names when its target is an export, `Mix`, or one of its members, `Mix.seek`. */
export function target(name: string): { entry: Entry; anchor: string } | undefined {
  const [owner = '', key] = name.split('.');
  const entry = byName.get(owner);
  if (!entry || name.split('.').length > 2) return undefined;
  return key === undefined ? { entry, anchor: `api-${owner}` } : member(entry, key);
}

/** Where a hit links from page `here`: its entry on this page, or on the page that files it. */
function href(hit: { entry: Entry; anchor: string }, here: string, base: string): string {
  const local = here === 'reference' || here === hit.entry.word;
  return local ? `#${hit.anchor}` : `${base}${hit.entry.word}/#${hit.anchor}`;
}

/** Where a signature token already identified as an exported type links. */
export function hrefForType(name: string, here: string, base: string): string | undefined {
  const entry = byName.get(name);
  return entry && href({ entry, anchor: `api-${name}` }, here, base);
}

/** Where a `{@link}` in a doc comment links, by its target's reflection id; a URL target is its own. */
export function hrefForLink(
  to: number | string,
  here: string,
  base: string,
  self?: string,
): string | undefined {
  if (typeof to === 'string') return self !== undefined && to === `#${self}` ? undefined : to;
  const hit = byId.get(to);
  if (!hit) throw new Error(`a {@link} targets reflection ${to}, which has no entry to link to`);
  return hit.anchor === self ? undefined : href(hit, here, base);
}

/**
 * Where a prose code span links: its entry on this page, or on the page that files it. `here`
 * is `reference`, a word's slug, or empty on a page with no entries. `self` is the anchor being
 * described, which never links to itself, and whose entry a bare member name resolves against.
 */
export function hrefFor(
  code: string,
  here: string,
  base: string,
  self?: string,
): string | undefined {
  const owner = self && /^api-(\w+)/.exec(self)?.[1];
  const hit = resolve(code, owner || undefined);
  if (!hit || hit.anchor === self) return undefined;
  return href(hit, here, base);
}
