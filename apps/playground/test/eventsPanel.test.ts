// @vitest-environment happy-dom
import { EventsPanel } from '@pg/app/EventsPanel';
import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { PRESETS } from '@pg/blits/presets';
import { subjectsOf } from '@pg/blits/stage';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { comp, play } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** The live panel over `c`, played to 600 ms. */
function shown(c: Composition, until = 600, onComp: (c: Composition) => void = () => {}) {
  const subjects = subjectsOf(c.stage);
  const player = new Player(() => compile(c, subjects), subjects);
  play(player, until);
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const nothing = () => {};
  const props = { player, comp: c, onComp, live: true, onActed: nothing };
  const render = () => act(() => root?.render(createElement(EventsPanel, props)));
  render();
  /** A table's rows, each by its column headers. */
  const rows = (label: string) => {
    const table = host.querySelector(`section[aria-label="${label}"]`);
    const heads = [...(table?.querySelectorAll('th') ?? [])].map((h) => h.textContent ?? '');
    return [...(table?.querySelectorAll('tbody tr') ?? [])].map((r) =>
      Object.fromEntries([...r.querySelectorAll('td')].map((d, i) => [heads[i], d.textContent])),
    );
  };
  return { player, host, rows, render };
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

it('tells no tags from the empty tag, and one tag with a comma from two', () => {
  const tagged = [[], [''], ['voice, group'], ['voice', 'group']];
  const { rows } = shown({
    ...comp([]),
    announced: tagged.map((tags, i) => ({ name: 'beat', at: 100 * (4 - i), tags })),
  });
  expect(rows('marks').map((r) => r.tags)).toEqual(['', '""', '"voice, group"', 'voice, group']);
});

it.each(['beat ', ''])('announces the name as typed, “%s”, as an authored mark does', (typed) => {
  const { player, host } = shown(comp([]));
  const field = [...host.querySelectorAll('input')].find((i) => i.value === 'beat');
  if (!field) throw new Error('missing announce field');
  act(() => {
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, typed);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  act(() => field.blur());
  const now = [...host.querySelectorAll('button')].find((b) => b.textContent === 'announce now');
  act(() => now?.click());
  const marks = player.built.mix.marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
  expect(marks.map((m) => m.name)).toEqual([typed]);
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

it('keeps the default read-ahead unset when what is typed rounds to it', () => {
  const typed = (c: Composition, text: string) => {
    const onComp = vi.fn();
    const { host } = shown(c, 20, onComp);
    const field = host.querySelector<HTMLInputElement>('input[aria-label="book ahead in ms"]');
    act(() => {
      field?.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, text);
      field?.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => field?.blur());
    return onComp.mock.lastCall?.[0].book;
  };
  expect(typed({ ...comp([]), book: { ahead: 250 } }, '99.6')).toBeUndefined();
  expect(typed(comp([]), '98.6')).toEqual({ ahead: 99 });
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

it('books and drains every voice, or only one tag, which can be the empty one', () => {
  const preset = PRESETS.find((x) => x.name === 'marks and hits')?.comp as Composition;
  // The voice that sends its pass number, tagged as only a file can tag it.
  const c = {
    ...preset,
    voices: preset.voices.map((v) => ({
      ...v,
      tags: v.tags?.map((tag) => (tag === 'count' ? '' : tag)),
    })),
  };
  const { player, host, render } = shown(c, 20);
  const field = (label: string) =>
    [...host.querySelectorAll('input')].find((i) => i.getAttribute('aria-label') === label);
  const { events } = player;
  const only = () => field('book and drain only one tag');
  const type = (text: string) => {
    const input = field('tag to book and drain') as HTMLInputElement;
    act(() => {
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => input.blur());
    render();
  };
  expect(field('tag to book and drain')).toBeUndefined();

  act(() => only()?.click());
  render();
  expect(events.tag).toBe('');
  act(() => play(player, 1300));
  expect(events.booked.length).toBeGreaterThan(0);
  expect(events.booked.every((b) => b.item.tags.includes(''))).toBe(true);
  expect(events.sent.length).toBeGreaterThan(0);

  type('sound');
  act(() => play(player, 2600));
  expect(events.booked.length).toBeGreaterThan(0);
  expect(events.booked.every((b) => b.item.tags.includes('sound'))).toBe(true);
  expect(events.sent).toEqual([]);

  act(() => only()?.click());
  render();
  expect(events.tag).toBeUndefined();
  act(() => only()?.click());
  render();
  expect(events.tag).toBe('sound');
  expect(field('tag to book and drain')?.value).toBe('sound');

  type('');
  expect(events.tag).toBe('');

  act(() => only()?.click());
  render();
  expect(events.tag).toBeUndefined();
  expect(field('tag to book and drain')).toBeUndefined();
  act(() => play(player, 3900));
  const tags = events.booked.map((b) => b.item.tags);
  expect(tags.some((t) => t.includes(''))).toBe(true);
  expect(tags.some((t) => !t.includes(''))).toBe(true);
  expect(events.sent.length).toBeGreaterThan(0);
});
