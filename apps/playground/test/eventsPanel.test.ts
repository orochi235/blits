// @vitest-environment happy-dom
import { EventsPanel } from '@pg/app/EventsPanel';
import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp, play, subjects } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** The live panel over `c`, played to 600 ms. */
function shown(c: Composition, until = 600, onComp: (c: Composition) => void = () => {}) {
  const player = new Player(() => compile(c, subjects), subjects);
  play(player, until);
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const nothing = () => {};
  const props = { player, comp: c, onComp, live: true, onActed: nothing };
  act(() => root?.render(createElement(EventsPanel, props)));
  /** A table's rows, each by its column headers. */
  const rows = (label: string) => {
    const table = host.querySelector(`section[aria-label="${label}"]`);
    const heads = [...(table?.querySelectorAll('th') ?? [])].map((h) => h.textContent ?? '');
    return [...(table?.querySelectorAll('tbody tr') ?? [])].map((r) =>
      Object.fromEntries([...r.querySelectorAll('td')].map((d, i) => [heads[i], d.textContent])),
    );
  };
  return { player, host, rows };
}

it('tells announcements of one name on different scores apart, in the marks and the bookings', () => {
  const { rows } = shown({
    ...comp([]),
    announced: [
      { name: 'beat', at: 500, score: 'A' },
      { name: 'beat', at: 500, score: 'B' },
    ],
  });
  expect(rows('marks').map((r) => [r.of, r.score])).toEqual([
    ['beat', 'B'],
    ['beat', 'A'],
  ]);
  expect(rows('booked').map((r) => [r.of, r.score])).toEqual([
    ['beat', 'B'],
    ['beat', 'A'],
  ]);
});

it('announces the name as typed, as an authored mark does, so an anchor on it hears it', () => {
  const { player, host } = shown(comp([]));
  const field = [...host.querySelectorAll('input')].find((i) => i.value === 'beat');
  if (!field) throw new Error('missing announce field');
  act(() => {
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, 'beat ');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  act(() => field.blur());
  const now = [...host.querySelectorAll('button')].find((b) => b.textContent === 'announce now');
  act(() => now?.click());
  const marks = player.built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
  expect(marks.map((m) => m.name)).toEqual(['beat ']);
});

it('turns the booker’s own clock on and off by a checkbox', () => {
  const set = (c: Composition) => {
    const onComp = vi.fn();
    const { host } = shown(c, 20, onComp);
    const name = 'input[type=checkbox][aria-label="book on a clock of its own"]';
    act(() => host.querySelector<HTMLInputElement>(name)?.click());
    return onComp.mock.calls.map(([next]) => next.book?.clock);
  };
  expect(set(comp([]))).toEqual([{ rate: 1 }]);
  expect(set({ ...comp([]), book: { clock: { rate: 2 } } })).toEqual([undefined]);
});

it.each([
  [undefined, 'timed on the host’s clock'],
  [{ rate: 2 }, 'timed on its own clock at 2×'],
])('names the clock bookings are timed on, and the host ms they are late by', (clock, says) => {
  const { host, rows } = shown({
    ...comp([]),
    announced: [{ name: 'beat', at: 500 }],
    book: { clock },
  });
  const heads = [...host.querySelectorAll('h3')].map((h) => h.textContent ?? '');
  expect(heads.find((h) => h.startsWith('booked'))).toContain(says);
  expect(rows('booked')[0]).toHaveProperty('late by, host ms');
});
