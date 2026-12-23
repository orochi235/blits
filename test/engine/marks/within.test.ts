import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { HistoryMiss } from '../../../src/engine/history/paging.js';
import { watched } from '../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Mix, MixOptions, Watched } from '../../../src/types.js';
import { keys } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const line = (ms: number) =>
  keys<string, Pose>(ms, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 } },
  ]);

const entryOf = (m: Mix<string, Pose>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched;

function made(opts: MixOptions = { history: { ms: 20_000, tape } }) {
  const m = mix<string, Pose>(K, opts);
  /** Each mark in a window by its name, or `voice.mark`, with its mix time. */
  const marks = (from = -1e5, to = 1e5) =>
    entryOf(m)
      .marks?.(from, to)
      .map((k) => [k.mark === undefined ? k.name : `${k.name}.${k.mark}`, k.at]);
  return { m, marks };
}

// A debugger plots marks on the mix clock, where `marks` answers for a range of the host's.
describe('the marks between two mix times', () => {
  it('has those on both legs of a ramp through a rate of 0, up to where it runs out of history', () => {
    const { m, marks } = made();
    m.sync(0);
    m.ramp(-1, 1000);
    m.announce('out', { at: 250 });
    m.announce('back', { at: 750 });
    m.announce('past the start', { at: 1200 });
    expect(marks()).toEqual([
      ['out', 187.5],
      ['back', 187.5],
    ]);
    expect(marks(188, 300)).toEqual([]);
  });

  it('has those up to the end of a ramp to a pause, and none after', () => {
    const { m, marks } = made();
    m.rate = 0.1;
    m.sync(0);
    m.ramp(0, 100_000);
    m.announce('moving', { at: 40_000 });
    m.announce('at the stop', { at: 100_000 });
    m.announce('stopped', { at: 110_000 });
    expect(marks()).toEqual([
      ['moving', expect.closeTo(3200, 6)],
      ['at the stop', expect.closeTo(5000, 6)],
    ]);
  });

  it('keeps those already played as the clock turns back, and as it runs back', () => {
    const { m, marks } = made();
    m.sync(0);
    m.cue({ patch: line(900), name: 'v' });
    m.announce('early', { at: 500 });
    m.announce('late', { at: 950 });
    for (let t = 100; t <= 1000; t += 100) m.sync(t);
    const voice = [
      ['v.start', 0],
      ['v.in', 0],
      ['early', 500],
      ['v.coast', 900],
      ['v.out', 900],
      ['v.end', 900],
      ['late', 950],
    ];
    expect(marks()).toEqual(voice);
    m.rate = -1;
    expect(marks()).toEqual(voice);
    m.sync(1300);
    expect(m.now).toBe(700);
    expect(marks()).toEqual(voice);
    // Paused for good there, it gets to nothing ahead.
    m.rate = 0;
    m.sync(1400);
    expect(marks(701)).toEqual([]);
    expect(marks(0, 699)).toEqual(voice.slice(0, 3));
  });

  it('leaves out what lies ahead of a clock at rate 0 or running back', () => {
    const { m, marks } = made();
    m.sync(0);
    m.cue({ patch: line(900), name: 'v' });
    m.sync(100);
    m.announce('ahead', { at: 300 });
    const started = [
      ['v.start', 0],
      ['v.in', 0],
    ];
    m.rate = 0;
    m.announce('now');
    expect(marks()).toEqual([...started, ['now', 100]]);
    m.sync(400);
    m.rate = -1;
    expect(marks(0, 99)).toEqual(started);
    expect(marks(101)).toEqual([]);
  });

  it('leaves out an announced mark only the store has, until it is loaded', async () => {
    const { m, marks } = made({ history: { ms: 100, tape, store: memoryStore() } });
    m.sync(0);
    for (const at of [10, 20, 30]) m.announce('beat', { at });
    for (let t = 10; t <= 400; t += 10) m.sync(t);
    m.announce('ahead', { at: 500 });
    expect(() => m.marks(0, 600)).toThrow(HistoryMiss);
    expect(marks()).toEqual([
      ['beat', 10],
      ['beat', 30],
      ['ahead', 500],
    ]);
    await m.prepare(0);
    expect(marks()).toEqual([
      ['beat', 10],
      ['beat', 20],
      ['beat', 30],
      ['ahead', 500],
    ]);
  });

  it('has only what a dropped mix reached, and answers nothing before the first sync', () => {
    const t = transport({ history: { ms: 1000, tape } });
    const { m, marks } = made({ transport: t });
    m.announce('early');
    expect(marks()).toEqual([]);
    t.sync(0);
    m.cue({ patch: line(900), name: 'v' });
    m.announce('ahead', { at: 300 });
    t.sync(100);
    t.drop(m);
    t.sync(500);
    expect(marks()).toEqual([
      ['early', 0],
      ['v.start', 0],
      ['v.in', 0],
    ]);
  });

  it('has a named score of every mix on its transport, and only its own unnamed one', () => {
    const t = transport();
    const { marks } = made({ transport: t });
    const { m: other } = made({ transport: t });
    t.sync(0);
    t.announce('all', { score: 's', at: 10 });
    other.announce('shared', { score: 's', at: 20 });
    other.announce('own', { at: 30 });
    expect(marks()).toEqual([
      ['all', 10],
      ['shared', 20],
    ]);
  });

  it('goes by the rate the mix runs at under a hold, not the hold’s', () => {
    const { m, marks } = made();
    m.sync(0);
    m.rate = 2;
    m.cue({ patch: line(900), name: 'v' });
    m.sync(100);
    const hold = entryOf(m).hold();
    m.announce('ahead', { at: m.timestamp + 50 });
    m.sync(200);
    m.sync(300);
    expect(m.now).toBe(200);
    expect(marks(201)).toEqual([
      ['ahead', 300],
      ['v.coast', 900],
      ['v.out', 900],
      ['v.end', 900],
    ]);
    hold.free();
  });
});
