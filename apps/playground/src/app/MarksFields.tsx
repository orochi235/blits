import { MARKS } from '@pg/blits/anchor';
import { blendMarkPass } from '@pg/blits/blend';
import { blendOf } from '@pg/blits/blendSpec';
import {
  type Group,
  inPass,
  MAX_HITS,
  MAX_MARKS,
  MAX_TAGS,
  passOf,
  type Voice,
} from '@pg/blits/composition';
import { withKey } from '@pg/blits/keyed';
import { f } from '@weasel-js/labkit';
import { type LeafContext, ListEditor, PropertyControl } from '@weasel-js/ui';
import g from './Group.module.css';
import { useSpec } from './SpecFields';

type Hit = NonNullable<Voice['hits']>[number];
type Mark = [name: string | null, at: number];

/** Tags as written: trimmed, each once, none empty, at most `MAX_TAGS`; none is undefined. */
function tagsIn(list: readonly string[]): string[] | undefined {
  const tags = [...new Set(list.map((t) => t.trim()))].filter(Boolean);
  return tags.length > 0 ? tags.slice(0, MAX_TAGS) : undefined;
}

/** Comma-separated words as tags; none is undefined. */
export const tagsOf = (text: string): string[] | undefined => tagsIn(text.split(','));

/** Why a mark cannot take `name`, or null when it can. */
function markFault(marks: readonly Mark[], i: number, n: string | null): string | null {
  if (n === null) return 'needs a name';
  if (MARKS.includes(n)) return `“${n}” is one of a voice's own marks`;
  if (marks.some(([m], k) => k < i && m === n)) return `“${n}” is taken`;
  return null;
}

/** What a hit's or mark's `at` takes in a pass `pass` long, which blits refuses one past; any time 0 or on without one. */
export function atIn(pass: number | undefined) {
  const last = pass === undefined ? undefined : Math.max(0, pass - 1);
  return {
    max: pass,
    clamp: (at: number) => (inPass(at, pass) ? at : at > 0 ? (last ?? 0) : 0),
    fault: (at: number) => (inPass(at, pass) ? null : `past its ${pass} ms pass`),
  };
}

const usePass = () => atIn(passOf(useSpec().x));

/** The first `mark<n>` no mark in `marks` is named, after trimming outer spaces. */
export function freeMarkName(marks: readonly Mark[]): string {
  for (let n = marks.length + 1; ; n++)
    if (!marks.some(([m]) => m?.trim() === `mark${n}`)) return `mark${n}`;
}

function TagsDialog({ row }: { row: LeafContext }) {
  return (
    <ListEditor
      aria-label="tags"
      value={(row.value as string[] | undefined) ?? []}
      onChange={row.setValue}
      maxItems={MAX_TAGS}
      placeholder="lead"
      empty="no tags"
      addLabel="add tag"
    />
  );
}

function HitsDialog({ row, note }: { row: LeafContext; note: string }) {
  const draft = (row.value as Hit[] | undefined) ?? [];
  const pass = usePass();
  return (
    <div className={g.dialog}>
      <ListEditor<Hit>
        aria-label="hits"
        value={draft}
        onChange={row.setValue}
        maxItems={MAX_HITS}
        empty="no hits"
        addLabel="add hit"
        newEntry={() => ({ at: 0, event: `hit ${draft.length + 1}` })}
        renderEntry={(h, set, name) => {
          const fault = pass.fault(h.at);
          return (
            <span className={`${g.entry} ${g.hit}`}>
              at
              <span>
                <PropertyControl
                  kind="number"
                  name={`${name} at`}
                  min={0}
                  max={pass.max}
                  step={10}
                  value={h.at}
                  onChange={(at) => set({ ...h, at: pass.clamp(at) })}
                />
              </span>
              ms sends
              <PropertyControl
                kind="string"
                name={`${name} event`}
                value={h.event}
                onChange={(event) => set({ ...h, event })}
              />
              {fault && <span className={g.error}>{fault}</span>}
            </span>
          );
        }}
      />
      <p className={g.note}>{note}</p>
    </div>
  );
}

/** The marks dialog's draft: the saved record until the first edit, then the list as typed. */
const marksIn = (value: unknown): Mark[] =>
  Array.isArray(value)
    ? value
    : Object.entries((value as Record<string, number> | undefined) ?? {});

/** The typed list as the spec's `marks`, leaving out each mark with a fault. */
export function marksOf(draft: unknown): Record<string, number> | undefined {
  const marks = marksIn(draft);
  const kept = marks.flatMap(([name, at], i) =>
    name !== null && markFault(marks, i, name) === null ? [[name, at] as const] : [],
  );
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

function MarksDialog({ row, note }: { row: LeafContext; note: string }) {
  const draft = marksIn(row.value);
  const { x, comp } = useSpec();
  const blend = 'patch' in x ? blendOf(comp, x) : undefined;
  const pass = atIn(blend === undefined ? passOf(x) : blendMarkPass(blend.members));
  return (
    <div className={g.dialog}>
      <ListEditor<Mark>
        aria-label="marks"
        value={draft}
        onChange={row.setValue}
        maxItems={MAX_MARKS}
        empty="no marks"
        addLabel="add mark"
        newEntry={() => [freeMarkName(draft), 0]}
        renderEntry={([markName, at], set, name, i) => {
          const fault = markFault(draft, i, markName);
          const late = pass.fault(at);
          return (
            <span className={`${g.entry} ${g.mark}`}>
              <PropertyControl
                kind="string"
                name={`${name} name`}
                value={markName ?? ''}
                onChange={(next) => set([next.trim() || null, at])}
              />
              at
              <span>
                <PropertyControl
                  kind="number"
                  name={`${name} at`}
                  min={0}
                  max={pass.max}
                  step={10}
                  value={at}
                  onChange={(ms) => set([markName, pass.clamp(ms)])}
                />
              </span>
              ms
              {fault && <span className={g.error}>{fault}: left out</span>}
              {!fault && late && <span className={g.error}>{late}</span>}
            </span>
          );
        }}
      />
      <p className={g.note}>{note}</p>
    </div>
  );
}

const none = (n: number, text: string) => (n === 0 ? 'none' : text);

/**
 * A voice's or group's `tags`, `score`, `hits`, and `marks`: what marks, queries, bookers, and
 * drains know it by. The lists open in a dialog, which Done writes and Cancel or Escape drops. A
 * group's hits are booked once, since it does not loop.
 */
export function marksNodes(voice: boolean, doc: (member: string) => string | undefined) {
  const d = (member: string) => doc(member) ?? '';
  return {
    tags: f
      .list([])
      .describe(d('tags'))
      .dialog((row) => <TagsDialog row={row} />, {
        summary: (v) => none((v as string[]).length, (v as string[]).join(', ')),
        commit: (draft) => tagsIn(draft as string[]),
      }),
    score: f.string('').describe(d('score')).placeholder("none: the mix's unnamed score"),
    hits: f
      .list<Hit>([], f.object({ at: f.number(0), event: f.string('') }))
      .describe(d('hits'))
      .dialog(
        (row) => (
          <HitsDialog
            row={row}
            note={
              voice
                ? 'Booked once per pass, in voice ms; see the Events tab.'
                : 'Booked once, in ms on its clock; see the Events tab.'
            }
          />
        ),
        {
          summary: (v) => {
            const hits = v as Hit[];
            return none(hits.length, hits.map((h) => `${h.event} at ${h.at} ms`).join(', '));
          },
          commit: (draft) => ((draft as Hit[]).length > 0 ? draft : undefined),
        },
      ),
    marks: f
      .map<number>({}, f.number(0))
      .describe(d('marks'))
      .dialog(
        (row) => (
          <MarksDialog
            row={row}
            note={
              voice
                ? 'Named for anchors, in voice ms; reached once, the first time a pass plays through it.'
                : 'Named for anchors, in ms on its clock.'
            }
          />
        ),
        {
          summary: (v) => {
            const marks = Object.entries(v as Record<string, number>);
            return none(marks.length, marks.map(([n, at]) => `${n} at ${at} ms`).join(', '));
          },
          commit: marksOf,
        },
      ),
  };
}

/** The rows' values for `x`. */
export const marksConfig = (x: Voice | Group) => ({
  tags: x.tags ?? [],
  score: x.score ?? '',
  hits: x.hits ?? [],
  marks: x.marks ?? {},
});

/** The paths these rows write, and how each lands on the spec. */
export function writtenMarks(x: Voice, path: string, value: unknown): Voice | undefined;
export function writtenMarks(x: Group, path: string, value: unknown): Group | undefined;
export function writtenMarks(
  x: Voice | Group,
  path: string,
  value: unknown,
): Voice | Group | undefined;
export function writtenMarks(
  x: Voice | Group,
  path: string,
  value: unknown,
): Voice | Group | undefined {
  switch (path) {
    case 'tags':
      return withKey(x, 'tags', value as string[] | undefined);
    case 'score':
      return withKey(x, 'score', (value as string).trim() || undefined);
    case 'hits':
      return withKey(x, 'hits', value as Hit[] | undefined);
    case 'marks':
      return withKey(x, 'marks', value as Record<string, number> | undefined);
    default:
      return undefined;
  }
}
