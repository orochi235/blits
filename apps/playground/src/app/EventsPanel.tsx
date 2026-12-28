import type { Marked } from '@msb235/blits';
import type { Composition } from '@pg/blits/composition';
import { heldAhead, withAhead, withBookClock } from '@pg/blits/edit';
import { AHEAD, JUMP } from '@pg/blits/events';
import type { Player } from '@pg/blits/player';
import { ControlPanel, f, resolveConfigSchema } from '@weasel-js/labkit';
import { Button, DataGrid, type DataGridColumn, PropertyRow } from '@weasel-js/ui';
import { useState } from 'react';
import { AnnouncedFields } from './AnnouncedFields';
import s from './App.module.css';
import { fieldRow } from './CompositionControls';
import { docOf } from './docs';
import { useDraft } from './drafting';
import e from './Events.module.css';
import { ms } from './ms';

const BOOKER = resolveConfigSchema(
  f.schema({
    only: f
      .boolean(false)
      .label('only one tag')
      .describe('Books and drains only the voices, groups and announced marks carrying one tag')
      .render(fieldRow({ layout: 'inline', name: 'book and drain only one tag' })),
    // The empty tag is a tag like any other, which an imported composition can carry.
    tag: f
      .string('')
      .label('tag')
      .placeholder('the empty tag')
      .describe(docOf('Mix.drain') ?? '')
      .showIf((c) => c.only === true)
      .render(fieldRow({ layout: 'block', span: true, name: 'tag to book and drain' })),
    ahead: f
      .number(AHEAD)
      .label('book ahead')
      .suffix('ms')
      .step(10)
      .describe(docOf('BookOptions.ahead') ?? '')
      .render(fieldRow({ layout: 'inline', name: 'book ahead in ms' })),
    own: f
      .boolean(false)
      .label('own clock')
      .describe("Books on a clock of the booker's own, which runs at its rate and can jump")
      .render(fieldRow({ layout: 'inline', name: 'book on a clock of its own' })),
    rate: f
      .number(1)
      .label('clock rate')
      .suffix('×')
      .step(0.01)
      .showIf((c) => c.own === true)
      .render(fieldRow({ layout: 'inline', name: "the booker's clock rate" })),
    jump: f.custom('jump', null).showIf((c) => c.own === true),
    name: f
      .string('beat')
      .label('announce')
      .describe(docOf('Mix.announce') ?? '')
      .section('live')
      .showIf((c) => c.live === true),
    now: f
      .custom('now', null)
      .section('live')
      .showIf((c) => c.live === true),
  }),
);

/** The most rows a list draws; the marks draw twice as many. */
const SHOWN = 60;

/** The last `n` of an earliest-first list, newest first. */
export const newest = <T,>(list: readonly T[], n = SHOWN): T[] =>
  n > 0 ? list.slice(-n).reverse() : [];
/**
 * The marks around `now`, at most `n`: those reached, newest first, then those to come, soonest
 * first. A mark just announced stays on top, however many the score still holds.
 */
export function marksNear(marks: readonly Marked[], now: number, n = SHOWN * 2): Marked[] {
  const firstFuture = marks.findIndex((mark) => mark.timestamp > now);
  if (firstFuture < 0) return newest(marks, n);
  const next = Math.min(marks.length - firstFuture, Math.max(n - firstFuture, Math.floor(n / 2)));
  return [
    ...newest(marks.slice(0, firstFuture), n - next),
    ...marks.slice(firstFuture, firstFuture + next),
  ];
}

/** What marks an object in place of the value it could not give, as where a getter throws. */
const UNREAD = '[Unserializable]';

/** What a boxed primitive holds, read by its built-in prototype; undefined for any other object. */
function unboxed(item: object): unknown {
  if (item instanceof Number) return Number.prototype.valueOf.call(item);
  if (item instanceof String) return String.prototype.valueOf.call(item);
  if (item instanceof Boolean) return Boolean.prototype.valueOf.call(item);
  if (item instanceof BigInt) return BigInt.prototype.valueOf.call(item);
  if (item instanceof Symbol) return Symbol.prototype.valueOf.call(item);
  return undefined;
}

/** A primitive or a function as JSON text: one JSON has no form for is a string that names it. */
function plainText(value: unknown): string {
  if (typeof value === 'bigint') return `"${value}n"`;
  if (typeof value === 'function') return JSON.stringify(Function.prototype.toString.call(value));
  const own =
    typeof value === 'number'
      ? Number.isFinite(value)
      : value !== undefined && typeof value !== 'symbol';
  return JSON.stringify(own ? value : String(value));
}

/**
 * What an object is beside its fields: the label and the text of an error, a pattern, or a
 * collection's entries. `above` is as `fieldText` takes it, and holds `item`.
 */
function bodyOf(item: object, above: object[]): { label: string; text: string } | undefined {
  if (item instanceof Error)
    return { label: 'Error', text: JSON.stringify(Error.prototype.toString.call(item)) };
  if (item instanceof RegExp)
    return { label: 'RegExp', text: JSON.stringify(RegExp.prototype.toString.call(item)) };
  if (item instanceof Map)
    return { label: 'Map', text: listText([...Map.prototype.entries.call(item)], above) };
  if (item instanceof Set)
    return { label: 'Set', text: listText([...Set.prototype.values.call(item)], above) };
  return undefined;
}

const listText = (list: readonly unknown[], above: object[]) =>
  `[${Array.from(list, (_, i) => fieldText(list, i, above)).join(',')}]`;

/** An object as JSON text, `above` holding it last: its body, then the fields of its own. */
function objectText(item: object, above: object[]): string {
  const inner = unboxed(item);
  if (inner !== undefined) return plainText(inner);
  if (Array.isArray(item)) return listText(item, above);
  const body = bodyOf(item, above);
  const fields = [
    ...Object.keys(item),
    ...Object.getOwnPropertySymbols(item).filter((key) =>
      Object.prototype.propertyIsEnumerable.call(item, key),
    ),
    // An error's text already gives its name and message, which its class may have set as fields.
  ].filter((key) => !(item instanceof Error && (key === 'name' || key === 'message')));
  if (fields.length === 0) {
    if (body) return body.text.startsWith('"') ? body.text : `{"${body.label}":${body.text}}`;
    const proto = Object.getPrototypeOf(item);
    if (proto === null || proto === Object.prototype) return '{}';
    const name = proto.constructor?.name;
    return JSON.stringify(`[${typeof name === 'string' && name !== '' ? name : 'object'}]`);
  }
  const drawn = fields.map(
    (key) => `${JSON.stringify(String(key))}:${fieldText(item, key, above)}`,
  );
  if (body) drawn.unshift(`"${body.label}":${body.text}`);
  return `{${drawn.join(',')}}`;
}

/**
 * `holder[key]` as JSON text that leaves nothing out, or a mark where reading it throws. `above` is
 * every object being drawn, outermost first, which one met again inside itself is told by.
 */
function fieldText(holder: object, key: PropertyKey, above: object[]): string {
  const depth = above.length;
  try {
    const value: unknown = Reflect.get(holder, key);
    if (typeof value !== 'object' || value === null) return plainText(value);
    if (above.includes(value)) return '"[Circular]"';
    above.push(value);
    const { toJSON } = value as { toJSON?: unknown };
    if (typeof toJSON !== 'function') return objectText(value, above);
    const given: unknown = toJSON.call(value, String(key));
    if (typeof given !== 'object' || given === null) return plainText(given);
    if (given !== value) {
      if (above.includes(given)) return '"[Circular]"';
      above.push(given);
    }
    return objectText(given, above);
  } catch {
    return `"${UNREAD}"`;
  } finally {
    above.length = depth;
  }
}

/** A sent or booked event's payload on one line, as JSON that also shows what JSON leaves out. */
export function eventText(event: unknown): string {
  if (typeof event === 'string') return event;
  const text = fieldText([event], 0, []);
  // An event drawn as one string needs no quotes.
  return text.startsWith('"') ? JSON.parse(text) : text;
}

/**
 * The tag `text` books: itself where something in `c` carries it exactly, as an imported tag may
 * hold outer spaces, or else trimmed where something carries that, as the tags editor writes one.
 */
export function tagIn(c: Composition, text: string): string {
  const carried = new Set(
    [...c.voices, ...(c.groups ?? []), ...(c.announced ?? [])].flatMap((x) => x.tags ?? []),
  );
  const trimmed = text.trim();
  return !carried.has(text) && carried.has(trimmed) ? trimmed : text;
}

/** `tags` in a list, each that would not read as one tag there, such as the empty one, in quotes. */
const tagsText = (tags: readonly string[]): string =>
  tags.map((tag) => (/^$|[,"]|^\s|\s$/.test(tag) ? JSON.stringify(tag) : tag)).join(', ');

type Cells = { id: string; canceled?: boolean } & Record<
  string,
  string | number | boolean | undefined
>;

const column = (id: string, header: string, numeric = false): DataGridColumn<Cells> => ({
  id,
  header,
  numeric,
  sortable: false,
  render: (row) => String(row[id] ?? ''),
});

function Table({
  label,
  columns,
  rows,
}: {
  label: string;
  columns: DataGridColumn<Cells>[];
  rows: Cells[];
}) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: rows hold no tab stop, so the keyboard scrolls from here
    <section className={e.list} aria-label={label} tabIndex={0}>
      <DataGrid
        className={e.table}
        columns={columns}
        rows={rows}
        rowClassName={(row) => (row.canceled ? e.canceled : undefined)}
      />
    </section>
  );
}

const MARKS = [
  column('ms', 'ms', true),
  column('mark', 'mark'),
  column('of', 'of'),
  column('score', 'score'),
  column('tags', 'tags'),
];
const BOOKED = [
  column('when', 'when', true),
  column('late', 'late by, host ms', true),
  column('item', 'item'),
  column('of', 'of'),
  column('score', 'score'),
];
const SENT = [
  column('ms', 'ms', true),
  column('voice', 'voice'),
  column('subject', 'subject', true),
  column('event', 'event'),
];

export interface EventsPanelProps {
  player: Player;
  comp: Composition;
  onComp(c: Composition): void;
  live: boolean;
  /** Called after a change to the running mixes, so the panel redraws. */
  onActed(): void;
}

/** What the score knows and reports: `announce`, `marks`, `book`, and `drain`. */
export function EventsPanel({ player, comp, onComp, live, onActed }: EventsPanelProps) {
  const [name, setName] = useState('beat');
  const { built, events } = player;
  const names = new Map<number, string>();
  const groups = new Set<number>();
  for (const x of [...comp.voices, ...(comp.groups ?? [])]) {
    const h = player.handleOf(x.id);
    if (h) names.set(h.id, x.name);
    if (h && !('patch' in x)) groups.add(h.id);
  }
  const who = (voice: number | undefined, fallback?: string) =>
    (voice === undefined ? undefined : names.get(voice)) ?? fallback ?? '';
  const marks = built.mix
    .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
    .filter((mark) => mark.score === undefined || !built.soloScores.has(mark.score));
  const write = (path: string, value: unknown) => {
    if (path === 'name') setName(String(value));
    if (path === 'only' || path === 'tag') {
      const text = path === 'tag' ? String(value) : events.chosen;
      player.setTag(value === false ? undefined : tagIn(comp, text));
      onActed();
    }
    // blits' default is kept as no value, so a composition goes on following it.
    if (path === 'ahead') {
      const ahead = heldAhead(value as number);
      onComp(withAhead(comp, ahead === AHEAD ? undefined : ahead));
    }
    if (path === 'own') onComp(withBookClock(comp, value === true ? 1 : undefined));
    if (path === 'rate') onComp(withBookClock(comp, value as number));
  };
  const draft = useDraft(write);
  return (
    <div className={s.voiceColumn}>
      <AnnouncedFields comp={comp} onChange={onComp} />
      <section className={s.panel} aria-label="booker">
        <ControlPanel
          title="booker"
          pack="one-up"
          layout="inline"
          schema={BOOKER}
          config={{
            only: events.tag !== undefined,
            tag: events.chosen,
            ahead: comp.book?.ahead ?? AHEAD,
            own: comp.book?.clock !== undefined,
            rate: comp.book?.clock?.rate ?? 1,
            name,
            live,
          }}
          setConfig={write}
          draftConfig={draft}
          renderers={{
            jump: () => (
              <PropertyRow group layout="inline" label="">
                <Button
                  size="sm"
                  onClick={() => {
                    events.jump();
                    onActed();
                  }}
                >
                  jump {JUMP} ms
                </Button>
              </PropertyRow>
            ),
            now: () => (
              <PropertyRow group layout="inline" label="">
                <Button
                  size="sm"
                  onClick={() => {
                    player.liveMix((m) => m.announce(name));
                    onActed();
                  }}
                >
                  announce now
                </Button>
              </PropertyRow>
            ),
          }}
        />
      </section>
      <h3 className={s.heading} title={docOf('Mix.marks')}>
        marks · mix.marks, on the host’s clock
      </h3>
      <Table
        label="marks"
        columns={MARKS}
        rows={marksNear(marks, built.transport.timestamp).map((m, i) => ({
          id: String(i),
          ms: ms(m.timestamp),
          mark: m.mark ?? 'announced',
          of: who(m.voice, m.name),
          score: m.score,
          tags: tagsText(m.tags),
        }))}
      />
      <h3 className={s.heading} title={docOf('Mix.book')}>
        booked · mix.book, {built.ahead} ms ahead, timed on{' '}
        {built.bookRate === null ? 'the host’s clock' : `its own clock at ${built.bookRate}×`}
      </h3>
      <Table
        label="booked"
        columns={BOOKED}
        rows={newest(events.booked).map((b, i) => ({
          id: String(i),
          canceled: b.canceled,
          when: ms(b.when),
          late: ms(b.lateBy),
          item:
            'hit' in b.item
              ? `hit ${eventText(b.item.event)}${groups.has(b.item.voice) ? '' : `, pass ${b.item.pass + 1}`}`
              : (b.item.mark ?? 'announced'),
          of: who(b.item.voice, b.item.name),
          score: b.item.score,
        }))}
      />
      <h3 className={s.heading} title={docOf('Mix.drain')}>
        sent · mix.drain, on the mix’s clock
      </h3>
      <Table
        label="sent"
        columns={SENT}
        rows={newest(events.sent).map((x, i) => ({
          id: String(i),
          ms: ms(x.timestamp),
          voice: who(x.voice),
          subject: x.subject.index,
          event: eventText(x.event),
        }))}
      />
    </div>
  );
}
