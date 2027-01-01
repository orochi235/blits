import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { HistoryMiss } from '../../../src/engine/history/paging.js';
import { watched } from '../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import type { Mix } from '../../../src/types.js';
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

/** A voice played from 0 to 150, and one to start at 300, on a mix synced to 200. */
function made() {
  const clock = transport({ history: { ms: 20_000, tape } });
  const m = mix<string, Pose>(K, { transport: clock });
  clock.sync(0);
  m.cue({ patch: line(150), name: 'played' });
  m.cue({ patch: line(100), name: 'ahead', start: 300 });
  for (const t of [100, 200]) clock.sync(t);
  return { clock, m };
}
const list = (m: Pick<Mix<string, Pose>, 'marks'>, from: number, to: number) =>
  m.marks(from, to).map((k) => [`${k.name}.${k.mark}`, k.timestamp]);

// Below a rate of 0, seeks move the clock, and its pace stays as it last ran forward.
it('lists no mark ahead that a clock running back moves away from', () => {
  const { clock, m } = made();
  expect(list(m, 250, 350)).toEqual([
    ['ahead.start', 300],
    ['ahead.in', 300],
  ]);
  clock.rate = -1;
  for (const at of [200, 250, 300]) {
    clock.sync(at);
    expect(list(m, at + 1, 1e5)).toEqual([]);
    expect(list(clock, at + 1, 1e5)).toEqual([]);
  }
  // At 100 now, it has turned back over the end of the first, which it played at 150.
  expect(clock.now).toBe(100);
  expect(list(m, 150, 150)).toEqual([
    ['played.coast', 150],
    ['played.out', 150],
    ['played.end', 150],
  ]);
  // Dropped, it lists what it did, whatever the clock it left does next.
  const before = list(m, -1e5, 1e5);
  clock.drop(m);
  expect(list(m, -1e5, 1e5)).toEqual(before);
  clock.rate = 1;
  expect(list(m, -1e5, 1e5)).toEqual(before);
});

it('lists marks ahead when a driven clock comes to them, once it runs forward again', () => {
  const { clock, m } = made();
  clock.rate = -1;
  clock.sync(300);
  clock.rate = 0;
  expect(list(m, 301, 1e5)).toEqual([]);
  clock.rate = 0.5;
  for (const [at, now] of [
    [300, 100],
    [340, 120],
  ] as const) {
    clock.sync(at);
    expect(clock.now).toBe(now);
    // 150 of mix time, at half speed.
    expect(list(m, 301, 450)).toEqual([
      ['played.coast', 400],
      ['played.out', 400],
      ['played.end', 400],
    ]);
  }
  const plotted = watched()
    .entries()
    .find((e) => e.mix === (m as unknown))
    ?.marks?.(121, 199);
  expect(plotted?.map((k) => k.timestamp)).toEqual([400, 400, 400]);
});

it('books nothing a clock running back does not come to, and nothing it played again', () => {
  const { clock, m } = made();
  const took: string[] = [];
  m.book({
    clock: () => clock.timestamp,
    ahead: 150,
    late: 300,
    take: (item, at) => {
      if (!('mark' in item)) return undefined;
      const name = `${item.name}.${item.mark}`;
      took.push(`${name} ${at}`);
      return { cancel: () => took.push(`cancel ${name}`) };
    },
  });
  clock.sync(210);
  expect(took).toContain('ahead.start 300');
  took.length = 0;
  clock.rate = -1;
  for (const at of [220, 260, 300, 340]) clock.sync(at);
  expect(took).toEqual(['cancel ahead.start', 'cancel ahead.in']);
  took.length = 0;
  clock.rate = 1;
  // From 80, the first ends at 150 again.
  for (const at of [350, 400, 450]) clock.sync(at);
  expect(took).toEqual(
    expect.arrayContaining(['played.coast 410', 'played.out 410', 'played.end 410']),
  );
  expect(took.filter((t) => t.startsWith('played'))).toHaveLength(3);
});

/** A mix with a voice ending at each mix time, and the host timestamp each end is listed at. */
function ending(...ends: number[]) {
  const clock = transport({ history: { ms: 20_000, tape } });
  const m = mix<string, Pose>(K, { transport: clock });
  clock.sync(0);
  for (const end of ends) m.cue({ patch: line(end), name: `at ${end}` });
  const at = (end: number) =>
    m.marks(-1e5, 1e5).find((k) => k.name === `at ${end}` && k.mark === 'end')?.timestamp;
  return { clock, m, at };
}

describe('a mark a drive played and ran back from', () => {
  it('keeps the time a reversing ramp played it at, before its turn', () => {
    const { clock, m, at } = ending(225, 260);
    for (const t of [100, 200]) clock.sync(t);
    clock.ramp(-1, 200);
    const played = 200 + 100 * (1 - Math.sqrt(1 - 25 / 50));
    clock.sync(300);
    expect(clock.now).toBe(250);
    clock.sync(400);
    expect(clock.now).toBe(200);
    expect(at(225)).toBeCloseTo(played, 6);
    expect(at(260)).toBeUndefined();
    clock.drop(m);
    expect(at(225)).toBeCloseTo(played, 6);
  });

  it('keeps it through more rates written as the drive runs, and a rebase', () => {
    const { clock, at } = ending(225, 235);
    for (const t of [100, 200]) clock.sync(t);
    clock.ramp(-1, 200);
    clock.sync(300);
    clock.rate = -1;
    clock.sync(400);
    expect(clock.now).toBe(150);
    // Up again, not steadily, so the drive goes on.
    clock.ramp(1, 100);
    clock.sync(480);
    clock.rate = -0.5;
    clock.sync(500);
    const played = 200 + 100 * (1 - Math.sqrt(1 - 25 / 50));
    expect(at(225)).toBeCloseTo(played, 6);
    clock.rebase();
    clock.sync(1500);
    expect(at(225)).toBeCloseTo(played + 1000, 6);
  });

  it('goes by the rate it was played at, once rewound past the change to it', () => {
    const { clock, at } = ending(80, 150);
    clock.sync(100);
    clock.rate = 2;
    clock.sync(150);
    expect(at(150)).toBe(125);
    clock.rate = -1;
    clock.sync(300);
    expect(clock.now).toBe(50);
    expect(at(150)).toBe(125);
    expect(at(80)).toBe(80);
  });

  it('is none that lies on an upswing the floor of history stops the drive short of', () => {
    const { clock, m, at } = ending(150);
    clock.sync(100);
    clock.rate = -1;
    clock.ramp(1, 800);
    expect(at(150)).toBeUndefined();
    clock.drop(m);
    expect(at(150)).toBeUndefined();
    const other = ending(150);
    other.clock.sync(100);
    other.clock.rate = -1;
    other.clock.ramp(1, 800);
    // Past where it stopped at 0, and where the ramp alone would have gone by 150.
    for (const t of [900, 1500]) {
      other.clock.sync(t);
      expect(other.clock.now).toBe(0);
      expect(other.at(150)).toBeUndefined();
    }
  });
});

describe('an announced mark under a clock running back', () => {
  /** Marks between two mix times, as a debugger plots them, by name. */
  const plotted = (m: Mix<string, Pose>) =>
    watched()
      .entries()
      .find((e) => e.mix === (m as unknown))
      ?.marks?.(-1e5, 1e5)
      .map((k) => [k.name, k.at, k.timestamp]);
  function announced(...at: number[]) {
    const clock = transport({ history: { ms: 20_000, tape } });
    const m = mix<string, Pose>(K, { transport: clock });
    clock.sync(0);
    for (const t of at) m.announce(`${t}`, { at: t });
    return { clock, m };
  }

  it('keeps when it was passed, and when it is to come', () => {
    const { clock, m } = announced(950, 1200, 1350);
    clock.sync(1000);
    clock.rate = -1;
    const stands = (of: Pick<Mix<string, Pose>, 'marks'>) =>
      of.marks(-1e5, 1e5).map((k) => k.timestamp);
    for (const t of [1000, 1100, 1300]) {
      clock.sync(t);
      expect(stands(m)).toEqual([950, 1200, 1350]);
      expect(stands(clock)).toEqual([950, 1200, 1350]);
      expect(m.marks(950, 950)).toHaveLength(1);
      // Mix time at each: before the turn, and on the way back.
      expect(plotted(m)).toEqual([
        ['1350', 650, 1350],
        ['1200', 800, 1200],
        ['950', 950, 950],
      ]);
    }
    clock.drop(m);
    expect(stands(m)).toEqual([950, 1200, 1350]);
    expect(plotted(m)?.map(([name]) => name)).toEqual(['1200', '950']);
  });

  it('stays where the forward half of a reversing ramp passed it', () => {
    const { clock, m } = announced();
    clock.sync(100);
    m.announce('on the way', { at: 115 });
    clock.ramp(-1, 200);
    const at = 100 + 15 - (15 * 15) / 200;
    for (const t of [200, 295]) {
      clock.sync(t);
      expect(plotted(m)).toEqual([['on the way', expect.closeTo(at, 6), 115]]);
    }
  });

  it('comes when the host said, announced while the clock runs back', () => {
    const { clock, m } = announced();
    clock.sync(1000);
    clock.rate = -1;
    clock.sync(1300);
    m.announce('later', { at: 1400 });
    m.announce('now');
    expect(m.marks(0, 1e5).map((k) => [k.name, k.timestamp])).toEqual([
      ['now', 1300],
      ['later', 1400],
    ]);
  });

  it('dates a backdated announcement by the drive that passed it', () => {
    const { clock, m } = announced();
    clock.sync(1000);
    clock.rate = -1;
    clock.sync(1300);
    m.announce('backdated', { at: 1200 });
    clock.sync(1500);
    expect(plotted(m)).toEqual([['backdated', 800, 1200]]);
  });

  it('keeps an announcement made as now on the forward leg of a reversing ramp', () => {
    const { clock, m } = announced();
    clock.sync(100);
    clock.ramp(-1, 200);
    clock.sync(150);
    m.announce('now');
    expect(plotted(m)).toEqual([['now', 137.5, 150]]);
    clock.sync(280);
    expect(plotted(m)).toEqual([['now', 137.5, 150]]);
  });

  it('keeps where a drive passed an announcement after handing off to the pace', () => {
    const { clock, m } = announced(150);
    clock.sync(100);
    clock.rate = -1;
    clock.sync(175);
    expect(plotted(m)).toEqual([['150', 50, 150]]);
    clock.rate = 0;
    clock.sync(175);
    expect(plotted(m)).toEqual([['150', 50, 150]]);
    clock.drop(m);
    expect(plotted(m)).toEqual([['150', 50, 150]]);
  });

  it('uses the same pace reading for a backdated announcement before and after paging', async () => {
    const clock = transport({ history: { ms: 100, tape, store: memoryStore() } });
    const m = mix<string, Pose>(K, { transport: clock, name: 'paged' });
    clock.sync(0);
    for (let t = 20; t <= 400; t += 20) clock.sync(t);
    clock.rate = -1;
    clock.sync(450);
    await clock.prepare(0);
    m.announce('backdated', { at: 200 });
    const reading = () => plotted(m)?.find(([name]) => name === 'backdated');
    expect(reading()).toEqual(['backdated', 100, 200]);
    clock.rate = 1;
    clock.sync(750);
    await clock.prepare(0);
    expect(reading()).toEqual(['backdated', 100, 200]);
  });

  it('is missed or found where it is dated, once only a store has it', async () => {
    const clock = transport({ history: { ms: 100, tape, store: memoryStore() } });
    const m = mix<string, Pose>(K, { transport: clock, name: 'paged' });
    clock.sync(0);
    for (const at of [40, 50, 60]) m.announce('beat', { at });
    for (let t = 20; t <= 400; t += 20) clock.sync(t);
    clock.rate = -1;
    clock.sync(450);
    // Behind the clock at 350, it goes by the offset, which has moved by 100.
    expect(m.marks(50, 50)).toEqual([]);
    expect(() => m.marks(150, 150)).toThrow(HistoryMiss);
    await clock.prepare(0);
    expect(m.marks(150, 150)).toHaveLength(1);
  });
});

it('dates a stretch across the reversing playhead by the run that played it', () => {
  const { clock, m } = made();
  const voice = m.cue({ patch: line(100), start: 250 });
  clock.sync(400);
  clock.rate = -1;
  clock.sync(500);
  const stretch = { from: 250, to: 350 };
  expect(m.timing(voice)).toMatchObject({ plays: stretch, shows: stretch });
  clock.drop(m);
  expect(m.timing(voice)).toMatchObject({ plays: stretch, shows: stretch });
});

it('uses the forward pace at an opening reached after a reversing ramp', () => {
  const { clock, m } = made();
  const voice = m.cue({ patch: line(100), start: 500 });
  clock.rate = -1;
  clock.sync(250);
  clock.ramp(2, 100);
  expect(m.timing(voice)).toMatchObject({ rate: 2, pass: 50 });
});

it('does not date a cue on a run from before it was made', () => {
  const clock = transport({ history: { ms: 20_000, tape } });
  const m = mix<string, Pose>(K, { transport: clock });
  clock.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: line(50), loop: true });
  clock.sync(300);
  clock.rate = -1;
  clock.sync(500);
  m.cue({ owner, patch: line(50), name: 'new', start: 150 });
  expect(list(m, 150, 150)).not.toContainEqual(['new.start', 150]);
  clock.rate = 1;
  expect(list(m, 550, 550)).toContainEqual(['new.start', 550]);
});

it('does not use a past run to date a fade scheduled while rewinding', () => {
  const clock = transport({ history: { ms: 20_000, tape } });
  const m = mix<string, Pose>(K, { transport: clock });
  clock.sync(0);
  const voice = m.cue({ patch: line(250), name: 'faded' });
  clock.sync(300);
  clock.rate = -1;
  clock.sync(500);
  voice.fade({ at: 150, over: 50 });
  expect(list(m, 150, 200)).toEqual([]);
  clock.rate = 1;
  expect(list(m, 550, 600)).toEqual([
    ['faded.out', 550],
    ['faded.end', 600],
  ]);
});
