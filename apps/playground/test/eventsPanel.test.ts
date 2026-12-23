// @vitest-environment happy-dom
import { EventsPanel } from '@pg/app/EventsPanel';
import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { comp, play, subjects } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** The live panel over `c`, played to 600 ms. */
function shown(c: Composition) {
  const player = new Player(() => compile(c, subjects), subjects);
  play(player, 600);
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const nothing = () => {};
  const props = { player, comp: c, onComp: nothing, live: true, onActed: nothing };
  act(() => root?.render(createElement(EventsPanel, props)));
  /** A table's rows, each by its column headers. */
  const rows = (label: string) => {
    const table = host.querySelector(`section[aria-label="${label}"]`);
    const heads = [...(table?.querySelectorAll('th') ?? [])].map((h) => h.textContent ?? '');
    return [...(table?.querySelectorAll('tbody tr') ?? [])].map((r) =>
      Object.fromEntries([...r.querySelectorAll('td')].map((d, i) => [heads[i], d.textContent])),
    );
  };
  return { rows };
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
