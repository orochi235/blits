import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import { conclude, type Fit, lax, pipe } from '../src/engine/time/fit.js';
import { MOST } from '../src/engine/time/limits.js';
import { endLength } from '../src/engine/time/place.js';
import { refit } from '../src/engine/time/spans.js';
import { VoiceHandle } from '../src/engine/voice/handle.js';
import type { Mix } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';
import { memoryStore } from './store.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Row {
  id: string;
}
type M = Mix<Row, Pose>;

/** Writes x as the phase, so a probe reads how far through its pass a voice is. */
const write = (ms: number) => patch<Row, Pose>(ms, (phase) => ({ x: phase }), { writes: ['x'] });

const ends = (m: M, name: string) =>
  m
    .marks(0, 100_000)
    .filter((e) => e.name === name && e.mark === 'end')
    .map((e) => Math.round(e.timestamp * 1000) / 1000);
const startOf = (m: M, name: string) =>
  m
    .marks(0, 100_000)
    .filter((e) => e.name === name && e.mark === 'start')
    .map((e) => Math.round(e.timestamp * 1000) / 1000);

describe('spans', () => {
  it('jumps an instant spill before a queued sibling without moving later siblings', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500 });
    m.cue({ patch: write(400), owner: s, priority: 'required' });
    const skip = m.cue({ patch: write(400), owner: s, name: 'spill' });
    m.cue({ patch: write(100), owner: s, name: 'keep', priority: 'required' });
    expect(s.result.skipped).toBe(1);
    expect(startOf(m, 'spill')).toEqual([0]);
    expect(startOf(m, 'keep')).toEqual([400]);
    expect(skip.elapsed).toBe(400);
  });

  it('does not keep an instant spill waiting at a floor outside the budget', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 100 });
    m.cue({ patch: write(50), owner: s, name: 'skip', earliest: 500 });
    expect(s.result).toMatchObject({ length: 0, over: 0, skipped: 1 });
    expect(startOf(m, 'skip')).toEqual([0]);
  });

  it.each([false, true])(
    'fits a cue into a span still held to a mark as one that has yet to run (nested %s)',
    (nested) => {
      const cued = (sought: boolean) => {
        const m = mix<Row, Pose>(K);
        m.sync(0);
        const owner = m.owns({});
        m.cue({ patch: write(1000), start: 300, name: 'bell', score: 's' });
        m.sync(100);
        owner.rate = 0;
        const start = { with: { name: 'bell', score: 's' } };
        const held = m.span({ duration: 200, owner, anchor: { start } });
        const s = nested ? m.span({ duration: 200, owner: held }) : held;
        m.sync(200);
        if (sought) owner.seek(180, { state: 'keep' });
        // Run on in the same frame, before a sync places the span again.
        owner.rate = 1;
        m.cue({ patch: write(150), owner: s, priority: 'required', name: 'late' });
        m.sync(210);
        return [s.result, startOf(m, 'late'), ends(m, 'late')];
      };
      expect(cued(false)[1]).toEqual([300]);
      expect(cued(true)).toEqual(cued(false));
    },
  );

  it('keeps a nested span in the layout when a sibling cannot fit', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500 });
    m.span({ owner: s, duration: 600 });
    m.cue({ patch: write(100), owner: s, name: 'required', priority: 'required' });
    expect(s.result).toMatchObject({ length: 700, over: 200, skipped: 0 });
    expect(startOf(m, 'required')).toEqual([600]);
  });

  it('places an empty zero-budget nested span after its predecessor', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500 });
    m.cue({ patch: write(100), owner: s });
    const child = m.span({ owner: s, duration: 0, name: 'empty' });
    expect(startOf(m, 'empty')).toEqual([100]);
    m.sync(100);
    expect(child.state).toBe('done');
  });

  it('lays out children from a span’s initial seek before the first sync', () => {
    const m = mix<Row, Pose>(K);
    const s = m.span({ duration: 500, seek: 200 });
    const child = m.cue({ patch: write(400), owner: s, faster: 2 });
    m.sync(0);
    expect(child.elapsed).toBe(0);
    expect(child.rate).toBeCloseTo(4 / 3);
  });

  it('keeps a waiting child’s initial seek and fits only what remains', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 1000 });
    m.cue({ patch: write(200), owner: s });
    const child = m.cue({ patch: write(1000), owner: s, seek: 400 });
    expect(s.result.length).toBe(800);
    m.sync(200);
    expect(child.elapsed).toBe(400);
  });

  it('queues behind a playing child’s observed stagger', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({});
    m.cue({ patch: write(300), owner: s, stagger: () => 150 });
    m.probe({ id: 'late' });
    m.sync(100);
    m.cue({ patch: write(50), owner: s, name: 'after' });
    expect(startOf(m, 'after')).toEqual([450]);
  });

  it('does not spill a sibling because a reversing child has forward time left', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 1000, order: 'together' });
    const reverse = m.cue({ patch: write(1200), owner: s, priority: 'required' });
    m.sync(200);
    reverse.rate = -1;
    m.sync(300);
    const child = m.cue({ patch: write(100), owner: s });
    expect(s.result.skipped).toBe(0);
    expect(child.elapsed).toBe(0);
  });

  it('fits new siblings after a child is kept quiet by its own reversal', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 2000, tape } });
    m.sync(0);
    const s = m.span({ duration: 1000 });
    const child = m.cue({ patch: write(200), owner: s });
    m.sync(100);
    child.rate = -1;
    m.sync(225);
    m.sync(300);
    m.cue({ patch: write(100), owner: s, name: 'next' });
    expect(startOf(m, 'next')).toEqual([300]);
  });

  it('preserves manual pauses and ramps when siblings are fitted', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ order: 'together' });
    const child = m.cue({ patch: write(1000), owner: s });
    m.sync(100);
    child.rate = 0;
    m.sync(200);
    m.cue({ patch: write(50), owner: s });
    expect(child.rate).toBe(0);
    expect(s.result.length).toBe(Infinity);
    child.ramp(2, 200);
    m.sync(250);
    m.cue({ patch: write(50), owner: s });
    expect(child.rate).toBeCloseTo(0.5);
    m.sync(300);
    expect(child.elapsed).toBeCloseTo(150);
  });

  it('refuses a cue whose span fit throws, leaving nothing of it behind', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } }) as Mixer<Row, Pose>;
    m.sync(0);
    let calls = 0;
    const s = m.span({
      duration: 1000,
      fit: (_span, kids, plan) => {
        calls++;
        if (kids.length > 1) throw new Error('two is too many');
        return plan;
      },
    });
    const before = calls;
    const first = m.cue({ patch: write(400), owner: s });
    expect(calls - before).toBe(1);
    const cued = m.cued.length;
    expect(() => m.cue({ patch: write(400), owner: s })).toThrow('two is too many');
    expect(m.cued.length).toBe(cued);
    m.sync(100);
    expect(first.elapsed).toBeCloseTo(100);
  });

  it('bounds the clocks kept through repeated fits', () => {
    const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
    m.sync(0);
    let rate = 1;
    const s = m.span({ fit: (_span, _kids, plan) => ({ ...plan, rate: [rate] }) });
    const child = m.cue({ patch: write(1000), owner: s });
    m.sync(100);
    const owner = VoiceHandle.voiceOf(s as unknown as VoiceHandle<Row, Pose>);
    const voice = VoiceHandle.voiceOf(child as VoiceHandle<Row, Pose>);
    if (owner === null || voice === null) throw new Error('missing voices');
    for (let i = 0; i < MOST * 2; i++) {
      rate = rate === 1 ? 2 : 1;
      refit(m, owner);
    }
    expect(voice.stints?.length).toBeLessThanOrEqual(MOST);
  });

  it('queues its children, a late one after the last', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'seq' });
    m.cue({ patch: write(300), loop: false, owner: s, name: 'a' });
    m.cue({ patch: write(200), loop: false, owner: s, name: 'b' });
    expect(startOf(m, 'b')).toEqual([300]);
    m.sync(100);
    m.cue({ patch: write(100), loop: false, owner: s, name: 'c' });
    expect(startOf(m, 'c')).toEqual([500]);
  });

  it('keeps every child skipped at cue skipped as they leave', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'seq', duration: 1500 });
    m.cue({ patch: write(1000), loop: false, owner: s, name: 'a' });
    m.cue({ patch: write(1000), loop: false, owner: s, name: 'b' });
    m.cue({ patch: write(1000), loop: false, owner: s, name: 'c', faster: 2 });
    expect(s.result).toMatchObject({ skipped: 3, fell: true });
    const read = [16, 500, 1000].map((t) => {
      m.sync(t);
      return m.probe({ id: 'r' }).x;
    });
    expect(read).toEqual([0, 0, 0]);
    expect(s.result).toMatchObject({ skipped: 3, fell: true });
  });

  it("fits astv's phase: twelve changes into 2s, each allowed four times faster", () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ name: 'phase', duration: 2000 });
    for (let i = 0; i < 12; i++)
      m.cue({ patch: write(400), loop: false, owner: phase, name: `c${i}`, faster: 4 });
    expect(ends(m, 'c11')).toEqual([2000]);
    expect(ends(m, 'phase')).toEqual([2000]);
    expect(phase.result).toMatchObject({ budget: 2000, over: 0, skipped: 0, fell: false });
  });

  it('collapses children that cannot give way, by default, and the budget holds', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ name: 'phase', duration: 500 });
    m.cue({ patch: write(400), loop: false, owner: phase, name: 'a' });
    m.cue({ patch: write(400), loop: false, owner: phase, name: 'b' });
    expect(phase.result).toMatchObject({ skipped: 2, fell: true, over: 0 });
    expect(ends(m, 'phase')).toEqual([500]);
    m.sync(1);
    expect(m.probe({ id: 'r' }).x).toBe(0);
  });

  it('runs long instead under overrun, and says by how much', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ name: 'phase', duration: 500, spill: 'overrun' });
    m.cue({ patch: write(400), loop: false, owner: phase });
    m.cue({ patch: write(400), loop: false, owner: phase });
    expect(phase.result).toMatchObject({ over: 300, fell: true, skipped: 0 });
    expect(ends(m, 'phase')).toEqual([800]);
  });

  it('runs long without saying so where its budget is weak', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ duration: 500, priority: 'weak' });
    m.cue({ patch: write(400), loop: false, owner: phase });
    m.cue({ patch: write(400), loop: false, owner: phase });
    expect(phase.result).toMatchObject({ over: 300, fell: false });
  });

  it('fits late arrivals into what is left, speeding up the one playing without a jump', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ duration: 2000 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'a', faster: 4 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'b', faster: 4 });
    m.sync(500);
    const before = m.probe({ id: 'r' }).x;
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'c', faster: 4 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'd', faster: 4 });
    m.sync(500);
    expect(m.probe({ id: 'r' }).x).toBeCloseTo(before);
    // 3500 ms left of them into 1500: each 7/3 times as fast.
    expect(ends(m, 'a')[0]).toBeCloseTo(500 + 500 / (7 / 3));
    expect(ends(m, 'd')[0]).toBeCloseTo(2000);
  });

  it('plays children shorter than a frame, each from where the one before it ended', () => {
    const build = () => {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      const s = m.span({ duration: 2000 });
      for (let i = 0; i < 200; i++) m.cue({ patch: write(10), loop: false, owner: s });
      return { m, s };
    };
    const { m, s } = build();
    const ahead = build().m;
    for (let t = 16; t < 2000; t += 16) {
      m.sync(t);
      expect(m.probe({ id: 'r' }).x, `at ${t}`).toBeCloseTo((t % 10) / 10);
      expect(m.probe({ id: 'r' }).x, `ahead to ${t}`).toBe(ahead.project(t).probe({ id: 'r' }).x);
    }
    expect(s.result).toMatchObject({ skipped: 0, fell: false });
  });

  it('gives the rest more room when a child leaves early', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ duration: 2000 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'a', faster: 4 });
    const b = m.cue({ patch: write(1000), loop: false, owner: phase, name: 'b', faster: 4 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'c', faster: 4 });
    m.cue({ patch: write(1000), loop: false, owner: phase, name: 'd', faster: 4 });
    expect(ends(m, 'a')).toEqual([500]);
    b.fade({ over: 0 });
    m.sync(0);
    expect(ends(m, 'a')[0]).toBeCloseTo(2000 / 3);
  });

  it('stays until its budget has passed, so a late child joins and an anchor waits for it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ name: 'phase', duration: 1000 });
    m.cue({ patch: write(100), loop: false, owner: phase });
    m.cue({ patch: write(50), loop: false, name: 'next', anchor: { start: { after: 'phase' } } });
    m.sync(500);
    expect(phase.state).toBe('live');
    m.cue({ patch: write(100), loop: false, owner: phase, name: 'late' });
    expect(startOf(m, 'late')).toEqual([500]);
    expect(startOf(m, 'next')).toEqual([1000]);
    m.sync(1000);
    expect(phase.state).toBe('done');
  });

  it('under history, leaves at its budget with the children it keeps quiet', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 10_000 } });
    m.sync(0);
    const phase = m.span({ name: 'phase', duration: 1000 });
    const child = m.cue({ patch: write(100), loop: false, owner: phase });
    m.sync(500);
    expect([child.state, phase.state]).toEqual(['live', 'live']);
    m.sync(1000);
    expect([child.state, phase.state]).toEqual(['done', 'done']);
  });

  it('fits a span held by a span through its own rate', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const outer = m.span({ name: 'outer', duration: 500, fit: pipe() });
    const inner = m.span({ owner: outer, order: 'together', faster: 2, name: 'inner' });
    m.cue({ patch: write(600), loop: false, owner: inner, name: 'a' });
    expect(ends(m, 'a')).toHaveLength(1);
    m.cue({ patch: write(400), loop: false, owner: outer, name: 'b', faster: 2 });
    expect(ends(m, 'b')[0]).toBeCloseTo(500);
    expect(ends(m, 'a')[0]).toBeCloseTo(300);
  });

  it('lets lenient overrun only once retiming is spent', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const phase = m.span({ duration: 500, fit: lax({ cap: 2 }), spill: 'overrun' });
    m.cue({ patch: write(1500), loop: false, owner: phase, faster: 2 });
    expect(phase.result.length).toBeCloseTo(750);
    expect(phase.result.fell).toBe(false);
  });

  it('refuses a child with a start of its own, one that never ends, and a plain owner', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({});
    expect(() => m.cue({ patch: write(100), owner: s, start: 50, loop: false })).toThrow(
      /no start of its own/,
    );
    expect(() => m.cue({ patch: write(100), owner: s, loop: true })).toThrow(/never ends/);
    expect(() => m.owns({ owner: s })).toThrow(/not owners/);
  });

  it('refuses a rate below 0 at its cue, and takes one on its handle once it plays', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    expect(() => m.span({ rate: -1, seek: 500, duration: 500 })).toThrow(/backward/);
    const s = m.span({ duration: 500 });
    const c = m.cue({ patch: write(100), owner: s, loop: false });
    m.sync(50);
    s.rate = -1;
    m.sync(120);
    expect(c.state).toBe('done');
  });

  it('refuses a child cued at a rate below 0, which its handle turns once it plays', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ name: 'seq' });
    expect(() => m.cue({ patch: write(300), owner: s, loop: false, rate: -1 })).toThrow(/backward/);
    expect(() => m.blend([write(300)], () => 1, { owner: s, loop: false, rate: -1 })).toThrow(
      /backward/,
    );
    const c = m.cue({ patch: write(300), owner: s, loop: false });
    m.sync(100);
    c.rate = -1;
    m.sync(150);
    expect(c.state).toBe('live');
    expect(c.elapsed).toBe(50);
  });

  it('cued with a seek, starts that far into its budget', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500, seek: 200 });
    const c = m.cue({ patch: write(100), owner: s, loop: false });
    const at = (id: number, mark: string) =>
      m.marks(0, 2000).find((k) => k.voice === id && k.mark === mark)?.timestamp;
    expect(at(c.id, 'start')).toBe(0);
    expect(at(s.id, 'coast')).toBe(300);
  });

  it('seeks back through a late arrival and plays it again the same', () => {
    const opts = { history: { ms: 10_000, tape: tape } };
    const scene = (m: M, upTo: number) => {
      const phase = m.span({ name: 'phase', duration: 2000 });
      m.cue({ patch: write(1000), loop: false, owner: phase, name: 'a', faster: 4 });
      m.cue({ patch: write(1000), loop: false, owner: phase, name: 'b', faster: 4 });
      const probes: number[] = [];
      for (let t = 0; t <= upTo; t += 50) {
        m.sync(t);
        if (t === 500) {
          m.cue({ patch: write(1000), loop: false, owner: phase, name: 'c', faster: 4 });
          m.cue({ patch: write(1000), loop: false, owner: phase, name: 'd', faster: 4 });
        }
        probes.push(m.probe({ id: 'r' }).x);
      }
      return probes;
    };
    const live = mix<Row, Pose>(K, opts);
    live.sync(0);
    const straight = scene(live, 1500);
    const m = mix<Row, Pose>(K, opts);
    m.sync(0);
    scene(m, 1500);
    m.seek(300);
    // Marks are host time, which now reads 1200 ahead of the mix.
    expect(ends(m, 'a')).toEqual([2200]);
    const again: number[] = [];
    for (let t = 300; t <= 1500; t += 50) {
      m.sync(1500 + (t - 300));
      again.push(m.probe({ id: 'r' }).x);
    }
    expect(again.map((x) => x.toFixed(9))).toEqual(straight.slice(6).map((x) => x.toFixed(9)));
  });
});

describe.each([true, false])('a span’s played, lanes %s', (lanes) => {
  const tick = () => new Promise((res) => setTimeout(res, 0));
  const coast = (m: M, id: number) =>
    m.marks(0, 100_000).find((k) => k.voice === id && k.mark === 'coast')?.timestamp;

  it('resolves where its budget ends, its coast, not where its first child does', async () => {
    const m = mix<Row, Pose>(K, { lanes });
    m.sync(0);
    const s = m.span({ duration: 1000 });
    m.cue({ patch: write(100), loop: false, owner: s });
    let at: number | undefined;
    void s.played.then(() => {
      at = m.now;
    });
    for (let t = 50; t <= 1200; t += 50) {
      m.sync(t);
      await tick();
      if (t === 500) expect(coast(m, s.id)).toBe(1000);
    }
    expect(at).toBe(1000);
  });

  it('resolves at its coast when it and its children freeze after their passes', async () => {
    const m = mix<Row, Pose>(K, { lanes });
    m.sync(0);
    const s = m.span({ duration: 1000, freeze: 'after' });
    for (let i = 0; i < 2; i++) m.cue({ patch: write(200), loop: false, owner: s });
    let at: number | undefined;
    void s.played.then(() => {
      at = m.now;
    });
    for (let t = 50; t <= 1200; t += 50) {
      m.sync(t);
      await tick();
    }
    expect([at, s.state]).toEqual([1000, 'live']);
  });

  it.each([undefined, 'after'] as const)(
    'keeps a loop that sleeps on inert awake to its coast, freeze %s, then lets it sleep',
    async (freeze) => {
      const m = mix<Row, Pose>(K, { lanes });
      m.sync(0);
      const s = m.span({ duration: 1000, freeze });
      for (let i = 0; i < 2; i++) m.cue({ patch: write(200), loop: false, owner: s });
      let at: number | undefined;
      void s.played.then(() => {
        at = m.now;
      });
      let t = 0;
      while (t < 3000 && (t === 0 || !m.inert)) {
        t += 70;
        m.sync(t);
        await tick();
      }
      expect([at, m.inert]).toEqual([1050, true]);
    },
  );

  it('lets a loop sleep while its own clock stands still short of its coast', () => {
    const m = mix<Row, Pose>(K, { lanes });
    m.sync(0);
    const s = m.span({ duration: 1000, freeze: 'after' });
    m.cue({ patch: write(200), loop: false, owner: s });
    for (let t = 50; t <= 500; t += 50) m.sync(t);
    expect(m.inert).toBe(false);
    s.rate = 0;
    m.sync(550);
    expect(m.inert).toBe(true);
  });

  it('settles false when a child joins late and is faded before its passes end', async () => {
    const m = mix<Row, Pose>(K, { lanes });
    m.sync(0);
    const s = m.span({ duration: 1000 });
    m.cue({ patch: write(100), loop: false, owner: s });
    m.sync(200);
    const late = m.cue({ patch: write(300), loop: false, owner: s });
    m.sync(250);
    late.fade({ over: 0 });
    expect(await late.played).toBe(false);
    m.sync(1100);
    expect(await s.played).toBe(false);
  });

  for (const history of [false, true])
    it(`settles true when faded before its coast after every child it held played (history ${history})`, async () => {
      const m = mix<Row, Pose>(K, { lanes, ...(history ? { history: { ms: 10_000, tape } } : {}) });
      m.sync(0);
      const s = m.span({ duration: 1000 });
      m.cue({ patch: write(100), loop: false, owner: s });
      for (let t = 50; t <= 500; t += 50) m.sync(t);
      s.fade({ over: 0 });
      for (let t = 550; t <= 1200; t += 50) m.sync(t);
      expect(await s.played).toBe(true);
    });

  it('settles once, again after a seek back past it', async () => {
    const m = mix<Row, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    m.sync(0);
    const s = m.span({ duration: 500 });
    m.cue({ patch: write(100), loop: false, owner: s });
    for (let t = 50; t <= 600; t += 50) m.sync(t);
    expect(await s.played).toBe(true);
    m.seek(300);
    let n = 0;
    let got: boolean | undefined;
    void s.played.then((p) => {
      n++;
      got = p;
    });
    await tick();
    expect(n).toBe(0);
    for (let t = 650; t <= 900; t += 50) m.sync(t);
    await tick();
    expect([n, got]).toEqual([1, true]);
  });
});

describe('a sibling cued in the frame a child that had run out is put back in its passes', () => {
  const made = (freeze?: 'after' | 'both') => {
    const m = mix<Row, Pose>(K, { history: { ms: 5000, tape } });
    m.sync(0);
    const s = m.span({ duration: 1000 });
    const h = m.cue({ patch: write(200), owner: s, ...(freeze ? { freeze } : {}) });
    m.sync(100);
    return { m, s, h };
  };

  it.each(['after', undefined] as const)('waits for what it has left (freeze %s)', (freeze) => {
    const { m, s, h } = made(freeze);
    m.sync(250);
    m.sync(260);
    h.seek(50);
    m.cue({ patch: write(100), owner: s, name: 'next' });
    expect(startOf(m, 'next')).toEqual([410]);
    m.sync(270);
    expect(h.state).toBe('live');
    expect(h.elapsed).toBe(60);
    expect(startOf(m, 'next')).toEqual([410]);
    m.seek(100);
    m.sync(100);
    m.sync(420);
    expect(startOf(m, 'next')[0]).toBeCloseTo(410, 2);
  });

  it('waits for one frozen at its start and turned on again', () => {
    const { m, s, h } = made('both');
    h.rate = -1;
    m.sync(250);
    expect(h.state).toBe('frozen');
    m.sync(300);
    m.cue({ patch: write(10), owner: s, name: 'early' });
    expect(startOf(m, 'early')).toEqual([300]);
    m.sync(320);
    h.seek(0);
    h.rate = 1;
    m.cue({ patch: write(100), owner: s, name: 'next' });
    expect(startOf(m, 'next')).toEqual([520]);
  });

  it('takes one still frozen for done', () => {
    const { m, s } = made('after');
    m.sync(250);
    m.cue({ patch: write(100), owner: s, name: 'next' });
    expect(startOf(m, 'next')).toEqual([250]);
  });
});

it('lays the next child out after the last to start, not the last cued', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 5000, tape } });
  m.sync(0);
  const s = m.span({ order: 'stagger', share: 0.5 });
  m.cue({ patch: write(1000), owner: s });
  m.cue({ patch: write(600), owner: s, rank: 1, earliest: 800, name: 'a' });
  m.cue({ patch: write(600), owner: s, rank: 0, name: 'b' });
  expect([startOf(m, 'a'), startOf(m, 'b')]).toEqual([[800], [500]]);
  m.sync(850);
  m.cue({ patch: write(100), owner: s, name: 'c' });
  expect(startOf(m, 'c')).toEqual([1100]);
  m.seek(400);
  m.sync(400);
  m.sync(900);
  expect(startOf(m, 'c')).toEqual([1100]);
});

it.each([true, false])(
  'ends where the last child it played did, one that never started taken out (history %s)',
  (history) => {
    const m = mix<Row, Pose>(K, history ? { history: { ms: 5000, tape } } : {});
    m.sync(0);
    const s = m.span({ duration: 1000 });
    m.cue({ patch: write(100), owner: s });
    const waits = m.cue({ patch: write(50), owner: s, earliest: 800 });
    m.sync(150);
    expect(s.result.length).toBe(850);
    m.sync(300);
    waits.fade({ over: 0 });
    expect(s.result.length).toBe(100);
    if (!history) return;
    m.seek(200);
    expect(s.result.length).toBe(850);
    m.sync(200);
    m.sync(350);
    expect(s.result.length).toBe(100);
  },
);

describe('a child cued into a span mid-frame', () => {
  const rise = (ms: number) =>
    patch<Row, Pose>(ms, (phase) => ({ x: 1 + phase }), { writes: ['x'] });
  for (const lanes of [true, false])
    for (const skip of [false, true])
      it(`shows in its cue frame, as a plain voice does, and a seek or read back agrees${skip ? ', one the fit skips' : ''}${lanes ? '' : ', without lanes'}`, () => {
        const m = mix<Row, Pose>(K, { lanes, history: { ms: 1e6, every: 50, tape }, stepMs: 4 });
        const r = { id: 'r' };
        let span: ReturnType<M['span']> | undefined;
        const shown: { seq: number; x: number }[] = [];
        for (const t of [0, 16, 176, 192, 208]) {
          m.sync(t);
          if (t === 0) span = m.span({ duration: 600, order: 'together' });
          // 1000 ms where 424 are left skips it, which puts it at its end, as a cue there does.
          if (t === 176) m.cue({ patch: rise(skip ? 500 : 100), owner: span, loop: skip ? 2 : 1 });
          shown.push({ seq: m.seq, x: m.probe(r).x });
        }
        expect(shown[2]?.x).toBe(skip ? 2 : 1);
        for (const s of shown) expect(m.project({ frame: s.seq }).probe(r).x).toBe(s.x);
        for (const s of shown.slice(1, -1).reverse()) {
          m.seek({ frame: s.seq });
          expect(m.probe(r).x).toBe(s.x);
        }
      });

  it('waits again where a later cue in the frame ranks ahead of it in the sequence', () => {
    const m = mix<Row, Pose>(K, { history: { ms: 1e6, every: 50, tape } });
    const r = { id: 'r' };
    m.sync(0);
    m.sync(16);
    const span = m.span({ duration: 1000 });
    m.cue({ patch: rise(100), owner: span, rank: 1, name: 'second' });
    expect(m.probe(r).x).toBe(1);
    const tens = patch<Row, Pose>(100, (phase) => ({ x: 10 + phase }), { writes: ['x'] });
    m.cue({ patch: tens, owner: span, rank: 0, name: 'first' });
    const seq = m.seq;
    expect(m.probe(r).x).toBe(10);
    expect(m.project(m.now).probe(r).x).toBe(10);
    expect(m.project({ frame: seq }).probe(r).x).toBe(1);
    m.sync(32);
    expect(m.probe(r).x).toBe(10.16);
    expect(m.project({ frame: seq }).probe(r).x).toBe(1);
    expect(startOf(m, 'second')).toEqual([116]);
  });
});

it('cues an ordinary owner when a span’s wake listener calls owns', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  m.onWake(() => m.owns({ name: 'ordinary' }));
  const span = m.span({ name: 'fit', duration: 500 });
  expect(span.result.budget).toBe(500);
  expect(m.describe().voices.map(({ name, kind }) => [name, kind])).toEqual([
    ['fit', 'span'],
    ['ordinary', 'owner'],
  ]);
});

it('uses the full trip from a negative initial seek to queue the next child', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({});
  m.cue({ patch: write(200), owner: s, seek: -100 });
  m.cue({ patch: write(50), owner: s, name: 'next' });
  expect(startOf(m, 'next')).toEqual([300]);
});

it('prices a reversing ramp by its earlier forward exit when it reaches both ends', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 200 });
  const first = m.cue({ patch: write(100), owner: s, priority: 'required' });
  m.sync(90);
  first.ramp(-1, 200);
  m.cue({ patch: write(50), owner: s, name: 'short' });
  expect(s.result).toMatchObject({ fell: false, skipped: 0 });
  expect(startOf(m, 'short')[0]).toBeCloseTo(100.557, 3);
});

it('prices a zero-rate child already at the end as zero remaining time', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 500 });
  m.cue({ patch: write(100), owner: s, rate: 0, seek: 100 });
  expect(s.result).toMatchObject({ length: 0, over: 0, skipped: 0, fell: false });
});

it('reports a budget overrun when a required reversing child cannot be shed', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 1000, order: 'together' });
  const a = m.cue({ patch: write(900), owner: s, priority: 'required', ballast: true });
  m.sync(600);
  a.rate = -1;
  m.cue({ patch: write(50), owner: s });
  expect(s.result).toMatchObject({ length: 1200, over: 200, fell: true });
});

it.each([true, false])(
  'spills an out-of-budget floor without delaying its successor, ballast %s',
  (ballast) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 100 });
    m.cue({ patch: write(50), owner: s, name: 'jump', earliest: 500, ballast });
    m.cue({ patch: write(50), owner: s, name: 'stay', priority: 'required' });
    expect(startOf(m, 'jump')).toEqual([0]);
    expect(startOf(m, 'stay')).toEqual([0]);
    expect(s.result).toMatchObject({ length: 50, over: 0, skipped: 1 });
  },
);

it('restores a fitted child’s manual pin over a same-rate write', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const owner = m.span({ duration: 1000 });
  const child = m.cue({ owner, patch: write(500) });
  const voice = VoiceHandle.voiceOf(child as VoiceHandle<Row, Pose>);
  m.sync(100);
  const rate = child.rate;
  child.rate = rate;
  expect(voice?.rateWritten).toBe(true);
  owner.seek(50);
  expect(voice?.rateWritten).toBe(false);
  m.sync(150);
  expect(voice?.rateWritten).toBe(true);
});

describe('conclude under a span', () => {
  const orders = ['queue', 'stagger'] as const;

  it.each(orders)(
    'jumps a child now behind a nested span, playing or pending, under %s',
    (order) => {
      const m = mix<Row, Pose>(K, { history: { ms: 5000, tape } });
      m.sync(0);
      const s = m.span({ fit: conclude(), order });
      m.span({ owner: s, duration: 400, name: 'nested' });
      m.cue({ patch: write(100), owner: s, name: 'behind' });
      expect(startOf(m, 'behind')).toEqual([0]);
      m.sync(100);
      m.cue({ patch: write(100), owner: s, name: 'late' });
      m.span({ owner: s, duration: 200, name: 'next' });
      const live = ['late', 'next'].map((name) => startOf(m, name));
      expect(live).toEqual([[100], [order === 'queue' ? 400 : 200]]);
      m.sync(200);
      m.seek(50);
      m.sync(250);
      m.sync(300);
      // The host's clock is 150 ms ahead of the mix's from the seek on.
      expect(['late', 'next'].map((name) => startOf(m, name).map((t) => t - 150))).toEqual(live);
    },
  );

  it.each(orders)('jumps each child at its own floor under %s', (order) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ fit: conclude(), order });
    m.cue({ patch: write(100), owner: s, name: 'a', earliest: 200 });
    m.cue({ patch: write(100), owner: s, name: 'b', earliest: 100 });
    expect([startOf(m, 'a'), startOf(m, 'b')]).toEqual([[200], [100]]);
    expect(s.result).toMatchObject({ length: 200, skipped: 2 });
  });
});

describe('a fit that doubles every rate, over a child whose handle set its own', () => {
  const twice: Fit = (_span, kids, plan) => ({ ...plan, rate: kids.map(() => 2) });

  it.each(['instant', 'overrun'] as const)('spills by the rate it keeps, spill %s', (spill) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const outer = m.span({ name: 'outer' });
    const s = m.span({ owner: outer, duration: 500, order: 'together', fit: twice, spill });
    const pinned = m.cue({ patch: write(500), owner: s, priority: 'required' });
    m.sync(100);
    pinned.rate = 0.5;
    const free = m.cue({ patch: write(100), owner: s });
    m.cue({ patch: write(50), owner: outer, name: 'after' });
    expect(s.result).toMatchObject({
      fell: true,
      length: 700,
      skipped: spill === 'instant' ? 1 : 0,
    });
    expect([pinned.rate, free.rate]).toEqual([0.5, 2]);
    expect(startOf(m, 'after')).toEqual([700]);
  });
});

it('offers a nested span to its parent’s fit at the priority it holds against its own children', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  let seen: string[] = [];
  const fit: Fit = (_span, kids, plan) => {
    seen = kids.map((k) => k.priority);
    return plan;
  };
  const owner = m.span({ fit });
  m.span({ owner, duration: 100 });
  m.span({ owner, duration: 100, priority: 'required' });
  m.span({ owner, duration: 100, priority: 'required', parentPriority: 'weak' });
  m.cue({ owner, patch: write(100) });
  expect(seen).toEqual(['strong', 'required', 'weak', 'weak']);
});

describe('a child whose handle turns it back, or on again, as its span fits', () => {
  type Turn = [name: string, elapsed: number, rate: number, to: number | null, left: number];
  // A ramp of 200 ms between 1 and -1 runs 50 ms of clock out before it turns, and is back after 200.
  const turns: Turn[] = [
    ['back from its end', 200, -1, null, 200],
    ['back from partway', 80, -1, null, 80],
    ['back at its start', 0, -1, null, 0],
    ['on past its end', 250, 1, null, 0],
    ['turning back at its start', 0, 1, -1, 200],
    ['turning back near its end', 190, 1, -1, 100 - Math.sqrt(100 ** 2 - 2000)],
    ['turning on at its end', 200, -1, 1, 200],
    ['turning on near its start', 10, -1, 1, 100 - Math.sqrt(100 ** 2 - 2000)],
    ['stopped at its end', 200, 0, null, 0],
  ];
  it.each(turns)('waits out one playing, %s', (_, elapsed, rate, to, left) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({});
    const c = m.cue({ patch: write(200), owner: s });
    m.sync(50);
    c.rate = rate;
    c.seek(elapsed);
    if (to !== null) c.ramp(to, 200);
    m.cue({ patch: write(50), owner: s, name: 'next' });
    expect(startOf(m, 'next')[0]).toBeCloseTo(50 + left, 3);
  });

  it.each([
    ['back', -1, null, 200],
    ['turning back', 1, -1, 200],
    ['turning on', -1, 1, 200],
  ] as const)('waits out one still waiting, %s', (_, rate, to, left) => {
    for (const order of ['queue', 'stagger'] as const) {
      const m = mix<Row, Pose>(K);
      m.sync(0);
      const s = m.span({ order });
      m.cue({ patch: write(100), owner: s });
      const c = m.cue({ patch: write(200), owner: s });
      c.rate = rate;
      if (to !== null) c.ramp(to, 200);
      m.cue({ patch: write(50), owner: s, name: 'third' });
      const share = order === 'queue' ? 1 : 0.5;
      expect(startOf(m, 'third')[0]).toBeCloseTo((100 + left) * share, 3);
    }
  });

  it('waits for the last of a staggered child running back', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({});
    const c = m.cue({ patch: write(200), owner: s, stagger: (r) => (r.id === 'b' ? -40 : 0) });
    m.probe({ id: 'b' });
    m.sync(100);
    c.rate = -1;
    m.cue({ patch: write(50), owner: s, name: 'next' });
    expect(startOf(m, 'next')).toEqual([240]);
  });

  it.each([
    ['shed', undefined, 'overrun', -0.25, null, 640],
    ['an instant spill', undefined, 'instant', -0.25, null, 640],
    ['conclude', conclude(), 'overrun', -0.25, null, 240],
    ['shed, turning back by a ramp', undefined, 'overrun', 1, -1, 600],
    ['shed, turning on by a ramp', undefined, 'overrun', -1, 1, 600],
  ] as const)(
    'never counts one still waiting as skipped, under %s',
    (_, fit, spill, rate, to, length) => {
      const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
      m.sync(0);
      const s = m.span({ duration: 500, spill, ...(fit && { fit }) });
      m.cue({ patch: write(400), owner: s, priority: 'required' });
      const c = m.cue({ patch: write(60), owner: s, ballast: true, name: 'back' });
      c.rate = rate;
      if (to !== null) c.ramp(to, 200);
      refit(m, VoiceHandle.voiceOf(s as unknown as VoiceHandle<Row, Pose>) as never);
      expect(s.result.length).toBeCloseTo(length, 3);
    },
  );

  it('plays back in full where an earlier fit had skipped it', () => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500, spill: 'overrun' });
    m.cue({ patch: write(480), owner: s, priority: 'required' });
    const c = m.cue({ patch: write(50), owner: s, ballast: true });
    expect(s.result.skipped).toBe(1);
    c.rate = -1;
    m.cue({ patch: write(10), owner: s, name: 'next' });
    expect(s.result.skipped).toBe(0);
    expect(startOf(m, 'next')).toEqual([530]);
    m.sync(500);
    expect(c.elapsed).toBe(30);
  });
});

describe('a stagger met in the frame a span’s child was cued in', () => {
  const late = { id: 'late' };
  const stagger = (r: Row) => (r.id === 'late' ? 150 : 0);
  type Act = (m: M, s: ReturnType<M['span']>) => void;
  const first: Act = (m, s) => m.cue({ patch: write(300), owner: s, stagger, name: 'first' });
  const next: Act = (m, s) => m.cue({ patch: write(50), owner: s, name: 'next' });
  const probe: Act = (m) => m.probe(late);
  const cases: [string, Act[], Act[], number][] = [
    ['probed, then the next cued', [first, probe, next], [], 450],
    ['the next cued, then probed', [first, next, probe], [], 300],
    ['probed a frame later', [first, next], [probe], 300],
  ];
  for (const stored of [false, true])
    it.each(cases)(
      `places the next, ${stored ? 'paged to a store, ' : ''}%s`,
      async (_, now, later, initialStart) => {
        const history = stored ? { ms: 30, store: memoryStore() } : { ms: 5000 };
        const m = mix<Row, Pose>(K, {
          history: { ...history, every: 50, tape },
          keyOf: (r) => r.id,
        });
        m.sync(0);
        const s = m.span({ duration: 2000 });
        m.sync(100);
        for (const act of now) act(m, s);
        expect(startOf(m, 'next')).toEqual([100 + initialStart]);
        const start = 450;
        m.sync(150);
        for (const act of later) act(m, s);
        let host = 700;
        for (let t = 200; t <= host; t += 50) m.sync(t);
        for (const to of [50, 100, 150]) {
          if (stored) await m.prepare(to);
          m.seek(to);
          host += 160;
          m.sync(host);
          const ahead = host - m.now;
          expect(startOf(m, 'next').map((t) => t - ahead)).toEqual([100 + start]);
        }
        // Read ahead, its cue is made again too, and plays as it then does.
        if (stored) await m.prepare(50);
        m.seek(50);
        const at = 125 + start;
        const read = m.project(at).probe({ id: 'r' }).x;
        m.sync(host + at - 50);
        expect(read).toBeCloseTo(m.probe({ id: 'r' }).x, 9);
      },
    );
});

it('keeps a staggered successor at the same playback point when refitting', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ order: 'stagger' });
  m.cue({ patch: write(1000), owner: s });
  m.cue({ patch: write(1000), owner: s, name: 'second' });
  expect(startOf(m, 'second')).toEqual([500]);
  m.sync(200);
  m.cue({ patch: write(1000), owner: s });
  expect(startOf(m, 'second')).toEqual([500]);
});

it('lets an empty span finish its explicit fade past budget', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 100, name: 'fading' });
  s.fade({ over: 200 });
  m.sync(110);
  expect(s.state).toBe('fading');
  m.sync(200);
  expect(s.state).toBe('done');
});

it('dates a paused span expiry to the seek past budget', () => {
  const m = mix<Row, Pose>(K) as Mixer<Row, Pose>;
  m.sync(0);
  const s = m.span({ duration: 500, rate: 0, name: 'sought' });
  const voice = m.cued.find((v) => v.spec.name === 'sought');
  s.seek(600);
  s.ramp(1, 200);
  m.sync(16);
  expect(s.state).toBe('done');
  expect(voice?.doneAt).toBe(0);
});

it('keeps an over-budget span reversing toward a quiet child', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const s = m.span({ duration: 100, spill: 'overrun' });
  const first = m.cue({ patch: write(50), owner: s, loop: false });
  m.cue({ patch: write(50), owner: s, loop: false, earliest: 500 });
  m.sync(200);
  s.rate = -1;
  m.sync(210);
  expect(s.state).toBe('live');
  m.sync(351);
  expect(first.elapsed).toBe(49);
  expect(m.probe({ id: 'r' }).x).toBeGreaterThan(0);
});

it('keeps an explicit waiting seek when a later fit takes back a skip', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const span = m.span({ duration: 500, spill: 'overrun' });
  m.cue({ patch: write(480), owner: span, priority: 'required' });
  const child = m.cue({ patch: write(50), owner: span, ballast: true });
  expect(span.result.skipped).toBe(1);
  child.rate = -1;
  child.seek(20);
  m.cue({ patch: write(10), owner: span, name: 'next' });
  expect(startOf(m, 'next')).toEqual([500]);
  m.sync(490);
  expect(child.elapsed).toBe(10);
  m.sync(510);
  m.seek(490);
  expect(child.elapsed).toBe(10);
});

it('protects a fit report shared with the seek controls', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const span = m.span({ duration: 500 });
  m.cue({ patch: write(100), owner: span });
  m.sync(10);
  const length = span.result.length;
  expect(Reflect.set(span.result, 'length', length + 1)).toBe(false);
  m.sync(20);
  m.seek(10);
  expect(span.result.length).toBe(length);
});

it('replays each same-frame fit with the stagger bounds known at that cue', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  const seen: number[][] = [];
  m.sync(0);
  const s = m.span({
    fit: (_span, claims, plan) => {
      seen.push(claims.map((c) => c.natural));
      return plan;
    },
  });
  m.sync(100);
  m.cue({ owner: s, patch: write(300), stagger: (r) => Number(r.id) });
  m.probe({ id: '150' });
  m.cue({ owner: s, patch: write(100) });
  m.probe({ id: '250' });
  m.cue({ owner: s, patch: write(100) });
  m.sync(120);
  expect(seen.filter((c) => c.length === 2).at(-1)?.[0]).toBe(450);
  seen.length = 0;
  m.seek(0);
  m.seek(120);
  expect(seen.find((c) => c.length === 2)?.[0]).toBe(450);
  expect(seen.find((c) => c.length === 3)?.[0]).toBe(550);
});

it('refits a queue after learning a longer stagger while the mix is paused', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({});
  m.cue({ owner: s, patch: write(100), stagger: () => 50 });
  m.cue({ owner: s, patch: write(100), name: 'next' });
  m.sync(25);
  m.rate = 0;
  m.probe({ id: 'late' });
  m.sync(50);
  expect(startOf(m, 'next')).toEqual([]);
  m.rate = 1;
  m.sync(125);
  expect(startOf(m, 'next')).toEqual([175]);
});
it.each(['queue', 'stagger', 'together'] as const)(
  'fits a child’s authored end under %s',
  (order) => {
    const m = mix<Row, Pose>(K);
    m.sync(0);
    const s = m.span({ duration: 500, order });
    const child = m.cue({ owner: s, patch: write(700), anchor: { end: 400 } });
    m.cue({ owner: s, patch: write(100), name: 'next' });
    expect(s.result.fell).toBe(false);
    expect(s.result.skipped).toBe(0);
    expect(startOf(m, 'next')).toEqual([order === 'queue' ? 400 : order === 'stagger' ? 200 : 0]);
    m.sync(200);
    expect(child.elapsed).toBeCloseTo(200);
  },
);

it('keeps a queue successor behind an authored fade when refitted mid-fade', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 500 });
  m.cue({ owner: s, patch: write(700), anchor: { out: 250 }, fade: { out: 100 } });
  m.cue({ owner: s, patch: write(100), name: 'next' });
  expect(s.result.fell).toBe(false);
  expect(startOf(m, 'next')).toEqual([350]);
  m.sync(300);
  m.cue({ owner: s, patch: write(25) });
  expect(startOf(m, 'next')).toEqual([350]);
});

it('refits after a handle schedules an early fade without an anchored child', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const s = m.span({ duration: 1000 });
  const first = m.cue({ owner: s, patch: write(700) });
  m.cue({ owner: s, patch: write(100), name: 'next' });
  m.sync(50);
  first.fade({ at: 250, over: 100 });
  m.sync(100);
  expect(startOf(m, 'next')).toEqual([350]);
  const at = 375;
  const ahead = m.project(at).probe({ id: 'a' }).x;
  m.sync(at);
  expect(m.probe({ id: 'a' }).x).toBe(ahead);
  m.seek(0);
  m.seek(at);
  expect(m.probe({ id: 'a' }).x).toBe(ahead);
});

it('uses a show cue end relative to the start selected by the span', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 500 });
  m.cue({ owner: s, patch: write(100) });
  m.cue({ owner: s, patch: write(700), anchor: endLength({ end: 800 }, 250) });
  m.cue({ owner: s, patch: write(100), name: 'next' });
  expect(s.result.fell).toBe(false);
  expect(startOf(m, 'next')).toEqual([350]);
});

it('refits a pending successor when its predecessor’s end anchor answers', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({});
  m.cue({
    owner: s,
    patch: write(700),
    anchor: { end: { with: { name: 'early-end', score: 'exits' } } },
  });
  m.cue({ owner: s, patch: write(100), name: 'next' });
  expect(startOf(m, 'next')).toEqual([700]);
  m.cue({ patch: write(50), name: 'early-end', score: 'exits', start: 400 });
  m.sync(100);
  expect(startOf(m, 'next')).toEqual([400]);
});
it('restores stagger bounds paged out while their span is still live', async () => {
  const store = memoryStore();
  const m = mix<Row, Pose>(K, { history: { ms: 30, tape, store }, keyOf: (r) => r.id });
  const seen: number[] = [];
  m.sync(0);
  const s = m.span({
    duration: 2000,
    fit: (_span, claims, plan) => {
      if (claims.length === 2) seen.push(claims[0]?.natural ?? 0);
      return plan;
    },
  });
  m.sync(100);
  m.cue({ owner: s, patch: write(300), stagger: (r) => Number(r.id) });
  m.probe({ id: '150' });
  m.cue({ owner: s, patch: write(100) });
  m.sync(200);
  m.probe({ id: '250' });
  m.sync(300);
  m.probe({ id: '350' });
  expect([...store.held.values()].some((r) => r.stream === 'span-bounds')).toBe(true);
  seen.length = 0;
  await m.prepare(50);
  m.seek(50);
  m.seek(120);
  expect(seen[0]).toBe(450);
});

it('plays a child on when a read finds a longer stagger with nothing left to place', () => {
  const m = mix<Row, Pose>(K);
  m.sync(0);
  const s = m.span({ duration: 300 });
  m.cue({ owner: s, patch: write(250), stagger: (r) => Number(r.id) });
  m.sync(50);
  expect(m.probe({ id: '0' }).x).toBeCloseTo(0.2);
  expect(m.probe({ id: '100' }).x).toBe(0);
  m.sync(100);
  expect(m.probe({ id: '0' }).x).toBeCloseTo(0.4);
  m.sync(150);
  expect(m.probe({ id: '100' }).x).toBeCloseTo(0.2);
});

it('refits for a stagger the frame after it was read, as played, after a seek back', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 10_000, tape } });
  const above = (ms: number) => patch<Row, Pose>(ms, (u) => ({ x: 1 + u }), { writes: ['x'] });
  const rows: Row[] = [{ id: '0' }, { id: '50' }];
  const read = () => rows.map((r) => m.probe(r).x);
  m.sync(0);
  const s = m.span({ duration: 400, order: 'queue' });
  m.cue({ owner: s, patch: above(100) });
  m.cue({ owner: s, patch: above(200), stagger: (r) => Number(r.id) });
  m.cue({ owner: s, patch: above(100) });
  const played = [read()];
  for (let i = 1; i < 12; i++) {
    m.sync(i * 20);
    played.push(read());
  }
  // The stagger read at 100 makes the span overrun, so the frame at 120 lays it out again.
  expect(played[5]).toEqual([1, 0]);
  m.seek(60);
  for (let i = 4; i < 12; i++) {
    m.sync(220 + (i - 3) * 20);
    expect(read(), `at ${m.now}`).toEqual(played[i]);
  }
});

it('reads ahead past a cue made second in its frame without the stagger read after it', () => {
  const m = mix<Row, Pose>(K, { history: { ms: 10_000, tape } });
  const row: Row = { id: '240' };
  m.sync(0);
  const s = m.span({ duration: 300, order: 'together' });
  m.sync(100);
  m.sync(216);
  m.drop({ id: 'other' });
  m.cue({ owner: s, patch: write(120), freeze: 'before', stagger: (r) => Number(r.id) });
  const shown = [m.probe(row).x];
  m.sync(232);
  shown.push(m.probe(row).x);
  m.seek(100);
  expect([216, 232].map((t) => m.project(t).probe(row).x)).toEqual(shown);
});
