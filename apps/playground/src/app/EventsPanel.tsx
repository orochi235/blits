import type { Marked } from '@msb235/blits';
import type { Composition } from '@pg/blits/composition';
import { withAhead, withBookClock } from '@pg/blits/edit';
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

/** The most rows a list draws, newest first. */
const SHOWN = 60;

/** The last `n` of an earliest-first list, newest first. */
export const newest = <T,>(list: readonly T[], n = SHOWN): T[] =>
  n > 0 ? list.slice(-n).reverse() : [];
/** Keeps recent marks visible while also showing the next marks in the score. */
export function marksNear(marks: readonly Marked[], now: number, n = SHOWN * 2): Marked[] {
  const firstFuture = marks.findIndex((mark) => mark.timestamp > now);
  if (firstFuture < 0) return newest(marks, n);
  const next = Math.min(marks.length - firstFuture, Math.max(n - firstFuture, Math.floor(n / 2)));
  return [
    ...newest(marks.slice(0, firstFuture), n - next),
    ...marks.slice(firstFuture, firstFuture + next),
  ];
}

/** Whether `item` is made by a class and keeps nothing JSON can read, as a promise or an `ArrayBuffer` does. */
function isOpaque(item: object): boolean {
  const proto = Object.getPrototypeOf(item);
  if (proto === null || proto === Object.prototype || Array.isArray(item)) return false;
  return typeof item.valueOf() === 'object' && Object.keys(item).length === 0;
}

/** `value` as JSON can show it: what JSON leaves out or draws as `{}` or null, by its contents or its name. */
const eventValue = (value: unknown): unknown => {
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  if (value === undefined || typeof value === 'symbol' || typeof value === 'function')
    return String(value);
  if (typeof value !== 'object' || value === null) return value;
  if (value instanceof Map) return { Map: [...value] };
  if (value instanceof Set) return { Set: [...value] };
  if (value instanceof Error || value instanceof RegExp) return String(value);
  return isOpaque(value) ? `[${value.constructor?.name || 'object'}]` : value;
};

export function eventText(event: unknown): string {
  if (typeof event === 'string') return event;
  try {
    // Each object being drawn, with what is drawn in its place, which its children come under.
    const parents: { item: object; drawn: unknown }[] = [];
    const text = JSON.stringify(event, function (this: object, _key: string, item: unknown) {
      const drawn = eventValue(item);
      if (typeof item === 'object' && item !== null) {
        while (parents.length > 0 && parents.at(-1)?.drawn !== this) parents.pop();
        if (parents.some((parent) => parent.item === item)) return '[Circular]';
        parents.push({ item, drawn });
      }
      return drawn;
    });
    // An event drawn as one string needs no quotes.
    return text.startsWith('"') ? JSON.parse(text) : text;
  } catch {
    return '[Unserializable event]';
  }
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
      const text = path === 'tag' ? String(value) : '';
      player.setTag(value === false ? undefined : tagIn(comp, text));
      onActed();
    }
    // blits' default is kept as no value, so a composition goes on following it.
    if (path === 'ahead') onComp(withAhead(comp, value === AHEAD ? undefined : (value as number)));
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
            tag: events.tag ?? '',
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
                  disabled={name === ''}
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
          tags: m.tags.join(', '),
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
