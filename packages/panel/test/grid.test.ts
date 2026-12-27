// @vitest-environment happy-dom

import { kit, mix, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it } from 'vitest';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';
import { stepOf } from '../src/step.js';
import { gridsWith } from '../src/ui/Clock.js';
import { gridOption } from '../src/ui/time.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
/** x reads the voice's elapsed ms. */
const clock = patch<unknown, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const disposers: (() => void)[] = [];
afterEach(() => {
  for (const d of disposers.splice(0)) d();
});

function setup() {
  const a = agent();
  disposers.push(() => a.dispose());
  const events: Event[] = [];
  a.subscribe((e) => events.push(e));
  const last = <K extends Event['kind']>(kind: K) =>
    [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }> | undefined;
  return { a, events, last };
}

describe('the panel over a gridded mix', () => {
  it('lists the grid, reads the clock and samples at the rounded time, and sets the grid', () => {
    const m = mix<unknown, Pose>(K, { name: 'grid-a', grid: 100, history: { ms: 10_000, tape } });
    m.cue({ patch: clock, start: 0, subjects: ['s'] });
    const { a, last, events } = setup();
    const info = last('mixes')?.mixes.find((x) => x.name === 'grid-a');
    expect(info?.grid).toBe(100);
    a.send({ kind: 'mix', id: info?.id as number });
    a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
    m.sync(0);
    m.probe('s');
    m.sync(130);
    m.probe('s');
    m.sync(160);
    const samples = events.flatMap((e) => (e.kind === 'samples' ? e.samples : []));
    expect(samples.map((s) => s.now)).toEqual([0, 100]);
    const hold = last('hold')?.hold;
    expect([hold?.now, hold?.shown, hold?.grid]).toEqual([130, 100, 100]);

    a.send({ kind: 'grid', grid: 50 });
    expect(m.grid).toBe(50);
    expect(last('mixes')?.mixes.find((x) => x.name === 'grid-a')?.grid).toBe(50);

    // Held, a step moves one grid interval.
    a.send({ kind: 'hold', on: true });
    const held = last('hold')?.hold;
    expect(held?.state).toBe('held');
    expect(stepOf(held as NonNullable<typeof held>)).toBe(50);
    a.send({ kind: 'step', ms: 50 });
    // The grid of 50 was set at 160, so its cells count from there.
    expect(last('hold')?.hold.shown).toBe(210);
    a.send({ kind: 'hold', on: false });
  });

  it("sets only the picked mix's grid, held or free", () => {
    const t = transport();
    const picked = mix<unknown, Pose>(K, { name: 'grid-picked', transport: t });
    const other = mix<unknown, Pose>(K, { name: 'grid-other', transport: t, grid: 40 });
    t.sync(0);
    const { a, last } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'grid-picked')?.id as number;
    a.send({ kind: 'mix', id });
    a.send({ kind: 'grid', grid: 100 });
    expect([picked.grid, other.grid]).toEqual([100, 40]);
    a.send({ kind: 'hold', on: true });
    a.send({ kind: 'grid', grid: 50 });
    expect([picked.grid, other.grid]).toEqual([50, 40]);
    a.send({ kind: 'hold', on: false });
  });
});

it('offers a grid close to a preset beside it, under a name of its own', () => {
  const presets = gridsWith(0);
  for (const [grid, name] of [
    [33.334, '33.334 ms'],
    [33.333333, '33.333 ms'],
    [41.67, '41.67 ms'],
    [40, '25/s'],
  ] as const) {
    const grids = gridsWith(grid);
    expect(grids).toEqual(expect.arrayContaining([...presets, grid]));
    expect(gridOption(grid)).toBe(name);
    expect(new Set(grids.map(gridOption)).size).toBe(presets.length + 1);
  }
  expect(presets.map(gridOption)).toEqual(['no grid', '30/s', '24/s', '12/s', '8/s', '6/s']);
});
