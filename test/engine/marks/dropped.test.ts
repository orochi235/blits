import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { HistoryMiss } from '../../../src/engine/history/paging.js';
import { watched } from '../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { memoryStore } from '../../store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });

/** Two mixes on a transport whose store takes what is over 60 ms old, one of them to be dropped. */
function pair() {
  const clock = transport({ history: { ms: 60, tape, store: memoryStore() } });
  const gone = mix<string, Pose>(K, { name: 'gone', transport: clock });
  const stays = mix<string, Pose>(K, { name: 'stays', transport: clock });
  const announce = (...at: number[]) => {
    for (const t of at) stays.announce('beat', { score: 's', at: t });
  };
  const run = (from: number, to: number) => {
    for (let t = from; t <= to; t += 10) clock.sync(t);
  };
  const beats = (from = -1e5, to = 1e5) => gone.marks(from, to).map((m) => m.timestamp);
  /** What a debugger plots of the dropped mix, which leaves out what `marks` would throw for. */
  const plotted = () =>
    watched()
      .entries()
      .find((e) => e.mix === (gone as unknown))
      ?.marks?.(-1e5, 1e5)
      .map((m) => m.at);
  return { clock, gone, announce, run, beats, plotted };
}

it('lists a mark a dropped mix still has once the running mixes let go of it', () => {
  const { clock, gone, announce, run, beats, plotted } = pair();
  run(0, 40);
  announce(10, 20, 30);
  clock.drop(gone);
  run(50, 200);
  expect(() => clock.marks(20, 20)).toThrow(HistoryMiss);
  expect(beats(20, 20)).toEqual([20]);
  expect(plotted()).toEqual([10, 20, 30]);
});

it('neither misses nor lists on a dropped mix what was announced after the drop', async () => {
  // In the frame of the drop, and in a later one.
  for (const later of [false, true]) {
    const { clock, gone, announce, run, beats, plotted } = pair();
    run(0, 40);
    clock.drop(gone);
    if (later) clock.sync(50);
    announce(10, 20, 30);
    run(60, 200);
    expect(beats()).toEqual([]);
    await clock.prepare(0);
    expect(clock.marks(20, 20)).toHaveLength(1);
    expect(beats()).toEqual([]);
    expect(plotted()).toEqual([]);
  }
});

it('misses a mark let go of before the drop until it is prepared, and finds it once restored', async () => {
  const { clock, gone, announce, run, beats, plotted } = pair();
  run(0, 40);
  announce(10, 20, 30);
  run(50, 200);
  clock.drop(gone);
  announce(11, 21, 31);
  run(210, 400);
  expect(() => beats()).toThrow(HistoryMiss);
  expect(plotted()).toEqual([10, 30]);
  await clock.prepare(250);
  expect(beats()).toEqual([10, 20, 30]);
  expect(plotted()).toEqual([10, 20, 30]);
  // The mix stays dropped, and what the store had goes back into the transport's memory.
  clock.seek(250);
  expect(gone.now).toBe(200);
  expect(beats()).toEqual([10, 20, 30]);
  expect(plotted()).toEqual([10, 20, 30]);
  run(clock.timestamp + 10, 800);
  expect(() => beats()).toThrow(HistoryMiss);
});

it('has a drop played again after a seek back hear the same marks', async () => {
  const { clock, gone, announce, run, beats, plotted } = pair();
  run(0, 40);
  announce(10, 20, 30);
  clock.drop(gone);
  clock.sync(50);
  announce(11, 21, 31);
  run(60, 200);
  await clock.prepare(20);
  clock.seek(20);
  expect(clock.has(gone)).toBe(true);
  clock.seek(200);
  expect(clock.has(gone)).toBe(false);
  expect(plotted()).toEqual([10, 20, 30]);
  run(clock.timestamp + 10, 600);
  expect(beats()).toHaveLength(3);
  expect(plotted()).toEqual([10, 20, 30]);
  await clock.prepare(0);
  expect(clock.marks(-1e5, 1e5)).toHaveLength(6);
  expect(beats()).toHaveLength(3);
  expect(plotted()).toEqual([10, 20, 30]);
});

it('takes back what was announced after a drop on a seek to the frame of it', async () => {
  const { clock, gone, announce, run, plotted } = pair();
  run(0, 100);
  const frame = gone.seq;
  announce(95);
  clock.drop(gone);
  // The middle ones leave memory while the frame stays in it.
  announce(10, 20, 30, 99);
  run(110, 130);
  clock.seek({ frame });
  expect(plotted()).toEqual([95]);
  run(clock.timestamp + 10, clock.timestamp + 60);
  expect(clock.has(gone)).toBe(false);
  expect(plotted()).toEqual([95]);
  await clock.prepare(0);
  expect(clock.marks(-1e5, 1e5)).toHaveLength(5);
});
