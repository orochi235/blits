import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../src/engine/mix/mixer.js';
import type { Voice } from '../src/engine/voice/voice.js';
import { gpu, gpuOf, mixerOf } from '../src/gpu/engine.js';
import { shaderPatch } from '../src/gpu/shader-patch.js';
import { kit, mix, spring, sum } from '../src/index.js';
import { fakeDevice } from './gpu-device.js';

interface C {
  x: number;
}
interface P {
  y: number;
}

/** A gpu mix with history whose spring, cued at 100 over `cells`, the side has folded at 200. */
async function folded(count = 4) {
  const d = fakeDevice();
  const cells = Array.from({ length: 4 }, (_, x) => ({ x }));
  const m = mix<C, P>(kit<P>({ y: sum() }), {
    engine: gpu({ device: d.device }),
    history: { ms: 1e5, tape: createHistory },
  });
  m.sync(0);
  m.sync(100);
  const s = spring<C, P>('y', { to: (c) => c.x });
  const h = m.cue({ patch: s, subjects: cells });
  const side = gpuOf(m);
  side.subjects(cells.slice(0, count), () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(200);
  side.channel('y');
  const mixer = mixerOf(m) as unknown as Mixer<C, unknown>;
  const voice = mixer.cued[0] as Voice<C, unknown>;
  const unheld = (c: C) => mixer.unheld?.(voice, c);
  return { m, s, side, cells, voice, unheld, h };
}

describe('gpu met voices', () => {
  it('count a folded voice met for every registered subject it reaches', async () => {
    const { cells, unheld } = await folded();
    expect(cells.map(unheld)).toEqual([0, 0, 0, 0]);
  });

  it('forget a voice parked by a seek back before its cue, and after it is cued again', async () => {
    const { m, cells, unheld } = await folded();
    m.seek(50);
    expect(unheld(cells[0] as C)).toBeUndefined();
    m.sync(400);
    expect(unheld(cells[0] as C)).toBeUndefined();
  });

  it("let a motion's read answer on a fold alone as it does on the CPU after a probe", async () => {
    const d = fakeDevice();
    const cells = Array.from({ length: 4 }, (_, x) => ({ x }));
    const make = (gpuSide: boolean) => {
      const m = mix<C, P>(
        kit<P>({ y: sum() }),
        gpuSide ? { engine: gpu({ device: d.device }) } : {},
      );
      const s = spring<C, P>('y', { to: (c) => c.x, stiffness: 40, damping: 12 });
      m.sync(0);
      m.cue({ patch: s, subjects: cells, stagger: (c) => c.x * 10 });
      return { m, s };
    };
    const g = make(true);
    const c = make(false);
    const side = gpuOf(g.m);
    side.subjects(cells, () => ({}));
    side.channel('y');
    await side.ready;
    const frame = (t: number) => {
      g.m.sync(t);
      side.channel('y');
      c.m.sync(t);
      for (const cell of cells) c.m.probe(cell);
    };
    frame(16);
    for (const cell of cells) {
      g.s.to(cell, 9);
      c.s.to(cell, 9);
    }
    for (let t = 32; t <= 160; t += 16) {
      frame(t);
      for (const cell of cells) expect(g.s.read(cell)).toEqual(c.s.read(cell));
    }
  });

  it('forget a dropped subject until the next fold meets it again', async () => {
    const { m, side, cells, unheld } = await folded();
    m.drop(cells[1] as C);
    expect(cells.map(unheld)).toEqual([0, undefined, 0, 0]);
    m.sync(216);
    side.channel('y');
    expect(cells.map(unheld)).toEqual([0, 0, 0, 0]);
  });
});

it('does not take a faded-out subject’s clock from an earlier fold', async () => {
  const { h, cells, unheld } = await folded();
  const a = cells[0] as C;
  expect(unheld(a)).toBe(0);
  h.fade({ subject: a, over: 0 });
  expect(unheld(a)).toBeUndefined();
});

it('does not meet a dropped or newly registered subject until the next fold', async () => {
  const { m, side, cells, unheld } = await folded(1);
  const [a, b] = cells as [C, C];
  m.drop(a);
  side.subjects([a, b], () => ({}));
  expect([unheld(a), unheld(b)]).toEqual([undefined, undefined]);
  side.channel('y');
  await side.ready;
  m.sync(216);
  side.channel('y');
  expect([unheld(a), unheld(b)]).toEqual([0, 0]);
});

it('forgets a GPU fold before it happened and a later drop on a seek back', async () => {
  const { m, cells, unheld } = await folded();
  const a = cells[0] as C;
  const frame = m.seq;
  m.sync(250);
  m.drop(a);
  expect(unheld(a)).toBeUndefined();
  m.seek({ frame });
  expect(unheld(a)).toBe(0);
  m.seek(150);
  expect(unheld(a)).toBeUndefined();
});

it('keeps an earlier meeting when seeking back between two GPU folds', async () => {
  const { m, side, cells, unheld } = await folded();
  const frame = m.seq;
  m.sync(250);
  m.touch();
  expect(side.channel('y')).not.toBeNull();
  m.seek({ frame });
  expect(unheld(cells[0] as C)).toBe(0);
});

it('keeps the earlier drop when seeking back from a second drop', async () => {
  const { m, cells, unheld } = await folded();
  const subject = cells[0] as C;
  m.sync(240);
  m.drop(subject);
  const dropped = m.seq;
  m.sync(260);
  m.drop(subject);
  m.seek({ frame: dropped });
  expect(unheld(subject)).toBeUndefined();
});

it('meets registered subjects in a zero-weight spring when a fold is submitted', async () => {
  const d = fakeDevice();
  const cell = { x: 1 };
  const outside = { x: 2 };
  const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu(d) });
  m.sync(0);
  const s = spring<C, P>('y', { to: (c) => c.x });
  m.cue({ patch: s, subjects: [cell], stagger: () => 10, weight: 0 });
  const side = gpuOf(m);
  side.subjects([cell, outside], () => ({}));
  side.channel('y');
  await side.ready;
  m.sync(100);
  expect(side.channel('y')).not.toBeNull();
  const raw = mixerOf(m);
  const voice = raw.cued[0];
  if (voice === undefined) throw new Error('missing spring voice');
  expect(raw.unheld?.(voice, cell)).toBe(10);
  expect(raw.unheld?.(voice, outside)).toBeUndefined();
});

it('coalesces paged meetings, rewinds to a prior fold and releases all marks on close', async () => {
  const d = fakeDevice();
  const cell = { x: 1 };
  const m = mix<C, P>(kit({ y: sum() }), {
    engine: gpu(d),
    history: { ms: 200, tape: createHistory, store: { page() {}, cut() {}, load: async () => [] } },
  });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({ patch: spring<C, P>('y', { to: 10 }), subjects: [cell] });
  side.subjects([cell], () => ({}));
  side.channel('y');
  await side.ready;
  for (let t = 20; t <= 120; t += 20) {
    m.sync(t);
    side.channel('y');
  }
  const mixer = mixerOf(m);
  const voice = mixer.cued[0] as Voice<C, P>;
  const met = (side as unknown as { met: { marks: WeakMap<object, { takes: unknown[] }> } }).met;
  expect(met.marks.get(voice)?.takes).toHaveLength(1);
  const frame = m.seq;
  m.drop(cell);
  side.subjects([cell], () => ({}));
  side.channel('y');
  expect(m.seq).toBe(frame);
  expect(met.marks.get(voice)?.takes).toHaveLength(2);
  m.seek(100);
  expect(mixer.unheld?.(voice, cell)).toBe(0);
  side.close();
  expect(met.marks.has(voice)).toBe(false);
  m.close();
});

it('keeps earlier paged meetings across a same-frame refold', async () => {
  const d = fakeDevice();
  const cell = { x: 1 };
  const m = mix<C, P>(kit({ y: sum() }), {
    engine: gpu(d),
    history: { ms: 200, tape: createHistory, store: { page() {}, cut() {}, load: async () => [] } },
  });
  const side = gpuOf(m);
  m.sync(0);
  m.cue({ patch: spring<C, P>('y', { to: 10 }), subjects: [cell] });
  side.subjects([cell], () => ({}));
  side.channel('y');
  await side.ready;
  for (let t = 20; t <= 120; t += 20) {
    m.sync(t);
    side.channel('y');
  }
  const mixer = mixerOf(m);
  const voice = mixer.cued[0] as Voice<C, P>;
  const met = (
    side as unknown as {
      met: { marks: WeakMap<object, { takes: unknown[] }>; mark(voices: Voice<C, P>[]): void };
    }
  ).met;
  expect(met.marks.get(voice)?.takes).toHaveLength(1);
  met.mark([voice]);
  mixer.unmet?.(cell);
  met.mark([voice]);
  expect(met.marks.get(voice)?.takes).toHaveLength(2);
  m.seek(100);
  expect(mixer.unheld?.(voice, cell)).toBe(0);
  met.mark([voice]);
  m.seek(80);
  expect(mixer.unheld?.(voice, cell)).toBe(0);
  side.close();
  expect(met.marks.has(voice)).toBe(false);
  m.close();
});

it('ends a voice met at weight 0 when the CPU does, by the delays its stagger gives', async () => {
  const cell = { x: 1 };
  const run = async (side: boolean) => {
    const m = mix<C, P>(kit<P>({ y: sum() }), side ? { engine: gpu(fakeDevice()) } : {});
    m.sync(0);
    const h = m.cue({
      patch: shaderPatch<C, P>(1000, { wgsl: 'out.y = 1.0;', at: () => ({ y: 1 }), writes: ['y'] }),
      stagger: () => 800,
      loop: false,
      weight: 0,
    });
    // A host probes a channel the GPU does not fold.
    const show = () => (side && gpuOf(m).channel('y') !== null ? 'gpu' : m.probe(cell).y);
    if (side) {
      gpuOf(m).subjects([cell], () => ({}));
      // Compiled first, as a probe while it is would meet the subject.
      gpuOf(m).channel('y');
      await gpuOf(m).ready;
    }
    m.sync(100);
    show();
    m.sync(1100);
    h.weight = 1;
    return show();
  };
  expect(await run(false)).toBe(1);
  expect(await run(true)).toBe(1);
});

it.each([false, true])(
  'reads an established GPU meeting after a relist (stagger %s)',
  async (staggered) => {
    const d = fakeDevice();
    const a = { x: 1 };
    const b = { x: 2 };
    const m = mix<C, P>(kit<P>({ y: sum() }), { engine: gpu({ device: d.device }) });
    const s = spring<C, P>('y', { to: (c) => c.x });
    const seen: C[] = [];
    m.sync(0);
    m.cue({
      patch: s,
      target: (c) => {
        seen.push(c);
        if (c === b) s.read(a);
        return true;
      },
      ...(staggered ? { stagger: () => 0 } : {}),
    });
    const side = gpuOf(m);
    side.subjects([a], () => ({}));
    side.channel('y');
    await side.ready;
    m.sync(16);
    side.channel('y');
    seen.length = 0;
    side.subjects([a, b], () => ({}));
    s.to(a, 10);
    expect(seen).toEqual([]);
    m.sync(32);
    side.channel('y');
    expect(seen).toContain(b);
  },
);

it('forgets GPU meetings in expired pause frames', async () => {
  const { m, side, voice, cells } = await folded();
  const subject = cells[0] as C;
  m.historyMs = 40;
  m.rate = 0;
  for (let t = 216; t < 4000; t += 16) {
    m.sync(t);
    m.drop(subject);
    side.channel('y');
  }
  const { met } = side as unknown as {
    met: {
      marks: WeakMap<object, { takes: unknown[] }>;
      registrations: { get: (subject: C) => { dropped: unknown[] } | undefined };
    };
  };
  expect(met.marks.get(voice)?.takes.length).toBeLessThan(70);
  expect(met.registrations.get(subject)?.dropped.length).toBeLessThan(70);
});

it('restores the meeting before a subject left and rejoined the GPU list', async () => {
  const { m, side, cells, unheld } = await folded();
  const a = cells[0] as C;
  const before = m.seq;
  m.sync(216);
  side.subjects(cells.slice(1), () => ({}));
  const gap = m.seq;
  m.sync(232);
  side.subjects(cells, () => ({}));
  expect(unheld(a)).toBeUndefined();
  m.seek({ frame: gap });
  expect(unheld(a)).toBeUndefined();
  m.seek({ frame: before });
  expect(unheld(a)).toBe(0);
});

it('waits for a fresh fold after reviving a parted GPU spring subject', async () => {
  const { m, h, s, side, cells, unheld } = await folded();
  const a = cells[0] as C;
  const before = m.seq;
  m.sync(216);
  h.fade({ subject: a, over: 0 });
  s.to(a, 9);
  expect(unheld(a)).toBeUndefined();
  m.sync(232);
  side.channel('y');
  expect(unheld(a)).toBe(0);
  m.seek({ frame: before });
  expect(unheld(a)).toBe(0);
});
