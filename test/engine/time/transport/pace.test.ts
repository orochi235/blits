import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { markAt, Pace } from '../../../../src/engine/time/transport/pace.js';
import { type Transport, transport } from '../../../../src/engine/time/transport/transport.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const still = patch<Part, Pose>(400, () => ({ x: 1 }), { writes: ['x'] });

describe('Pace', () => {
  it('does not log more holds while the clock is already at rest', () => {
    const p = new Pace(true);
    p.sync(0);
    p.change(100, 0, 0, 0, 1);
    for (let seq = 2; seq < 200; seq++) p.hold(100 + seq, 101 + seq, seq);
    expect(p.reading(225)).toBe(100);
    expect(p.outgoing(Infinity)).toHaveLength(1);
  });

  it('answers when a future mix time can be reached by the bare clock', () => {
    const t = transport();
    t.sync(0);
    t.sync(100);
    t.rate = -1;
    t.sync(125);
    expect(t.now).toBe(75);
    expect(t.when(90)).toBe(Infinity);
    expect(t.when(60)).toBe(140);
    t.ramp(1, 20);
    expect(t.when(90)).toBe(160);
  });
  it('reads a kept hold as standing still through it', () => {
    const p = new Pace(true);
    p.sync(0);
    p.hold(100, 150, 1);
    expect(p.reading(125)).toBe(100);
    expect(p.reading(150)).toBe(100);
    expect(p.reading(160)).toBe(110);
    expect(p.timeOf(100)).toBe(100);
    expect(p.timeOf(110)).toBe(160);
  });
});

describe('a rate change without history', () => {
  it('keeps the mix time of an announcement made inside a pause', () => {
    const t = transport() as Transport;
    t.sync(100);
    t.rate = 0;
    t.sync(200);
    t.announce('paused', { at: 150, score: 's' });
    t.rate = 1;
    const [mark] = t.announced;
    expect(mark).toBeDefined();
    if (mark !== undefined) expect(markAt(t.pace, mark, t.u)).toBe(100);
  });

  it('leaves a live voice’s start where it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: still, loop: false });
    m.sync(100);
    m.rate = 2;
    m.sync(116);
    expect(m.marks(-1, 1).map((k) => k.mark)).toContain('start');
    expect(m.marks(40, 60).map((k) => k.mark)).not.toContain('start');
  });
});

describe('a rate change every frame without history', () => {
  it('keeps a bounded log under a voice that loops forever, and its start where it was', () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: still, loop: true });
    for (let f = 1; f <= 500; f++) {
      m.sync(f * 16);
      m.rate = f % 2 === 0 ? 1 : 2;
    }
    const log = (m as unknown as { pace: { log: unknown[] } }).pace.log;
    expect(log.length).toBeLessThan(10);
    const start = m.marks(-1, 1);
    expect(start.map((k) => k.mark)).toContain('start');
  });
});
