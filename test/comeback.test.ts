import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum, vec } from '../src/engine/fold/channels.js';
import { type Mixer, mix } from '../src/engine/mix/mixer.js';
import type { Handle, Mix } from '../src/types.js';
import { glide, spring, tween } from '../src/values/motion/motion.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum() });
const a = { id: 'a' };

type Leave = 'fade' | 'ramp' | 'drop';
type Law = 'tween' | 'spring';
interface Play {
  leave: Leave;
  law: Law;
  lanes: boolean;
  every?: number;
  /** Whether a `to` at 300 brings it back. */
  back?: boolean;
  /** Whether frames between 100 and 300 leave it unprobed. */
  sparse?: boolean;
}

/**
 * Plays a motion voice on `a` from 0, retargets it at 40, takes it out at 100 (faded at once,
 * faded over 60, or dropped), and brings it back with a `to` at 300. Returns what each frame read.
 */
function play({ leave, law, lanes, every, back = true, sparse = false }: Play) {
  const m = mix<Part, Pose>(K, { lanes, history: { ms: 5000, tape, every } });
  const p =
    law === 'tween'
      ? tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'linear' })
      : spring<Part, Pose>('x', { from: 0, to: 100 });
  let h: Handle<Part> | undefined;
  const seen = new Map<number, number>();
  for (let t = 0; t <= 600; t += 20) {
    m.sync(t);
    if (t === 0) h = m.cue({ patch: p });
    if (t === 40) p.to(a, 200);
    if (t === 100) {
      if (leave === 'drop') m.drop(a);
      else h?.fade({ subject: a, over: leave === 'ramp' ? 60 : 0 });
    }
    if (back && t === 300) p.to(a, 40);
    if (!sparse || t < 100 || t > 300) seen.set(t, m.probe(a).x);
  }
  return { m, seen, p };
}

const probeAt = (m: Mix<Part, Pose>, t: number) => m.project(t).probe(a).x;

const cases: Play[] = [];
for (const leave of ['fade', 'ramp', 'drop'] as Leave[])
  for (const law of ['tween', 'spring'] as Law[])
    for (const lanes of [true, false])
      for (const every of [undefined, 50])
        for (const back of [true, false]) cases.push({ leave, law, lanes, every, back });
const named = (c: Play) =>
  `${c.leave}, ${c.law}, lanes ${c.lanes}, every ${c.every}${c.back ? ', brought back' : ''}`;

describe('a subject read back to while it was out of a motion voice, before a `to` brought it back', () => {
  for (const c of cases) {
    it(`${named(c)}: project reads each frame as it played`, () => {
      const { m, seen } = play(c);
      for (const t of [20, 60, 80, 120, 140, 200, 280, 320, 400, 500])
        expect(probeAt(m, t), `project(${t})`).toBeCloseTo(seen.get(t) as number, 9);
    });

    it(`${named(c)}: seek reads the frame, and plays on as it played`, () => {
      for (const at of [60, 80, 200, 280]) {
        const { m, seen } = play(c);
        m.seek(at);
        expect(m.probe(a).x, `seek(${at})`).toBeCloseTo(seen.get(at) as number, 9);
        for (let t = at + 20; t <= 600; t += 20) {
          m.sync(600 + t - at);
          expect(m.probe(a).x, `seek(${at}) then ${t}`).toBeCloseTo(seen.get(t) as number, 9);
        }
      }
    });

    it(`${named(c)}: read back to a time nothing probed it while out`, () => {
      const { m, seen } = play({ ...c, sparse: true });
      const whole = play(c).seen;
      for (const t of [60, 400]) expect(probeAt(m, t)).toBeCloseTo(seen.get(t) as number, 9);
      for (const t of [120, 200, 280]) expect(probeAt(m, t), `project(${t})`).toBe(whole.get(t));
      m.seek(200);
      expect(m.probe(a).x).toBe(whole.get(200));
    });
  }

  it('reads it as out, not as never having left', () => {
    const { m, seen } = play({ leave: 'fade', law: 'tween', lanes: true });
    expect(seen.get(200)).toBe(0);
    expect(probeAt(m, 200)).toBe(0);
    expect(seen.get(320)).not.toBe(0);
  });

  it('leaves the patch holding nothing for a subject read back to before it left', () => {
    const { m, p } = play({ leave: 'fade', law: 'tween', lanes: false, back: false });
    probeAt(m, 60);
    expect((p as unknown as { motions: { holds(s: Part): boolean } }).motions.holds(a)).toBe(false);
  });
});

describe('a motion change given a time before the frame it was made in, read back to between', () => {
  for (const lanes of [true, false])
    for (const leave of ['none', 'drop', 'fade'] as const)
      it(`reads what played until the call${lanes ? '' : ', lanes off'}, ${leave}`, () => {
        const m = mix<Part, Pose>(K, { lanes, history: { ms: 5000, tape } });
        const p = tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'linear' });
        const seen = new Map<number, number>();
        let h: Handle<Part> | undefined;
        for (let t = 0; t <= 600; t += 20) {
          m.sync(t);
          if (t === 0) h = m.cue({ patch: p });
          if (t === 100 && leave === 'drop') m.drop(a);
          if (t === 100 && leave === 'fade') h?.fade({ subject: a, over: 0 });
          if (t === 300) p.to(a, 40, 200);
          seen.set(t, m.probe(a).x);
        }
        for (const t of [180, 240, 280, 300, 320])
          expect(probeAt(m, t), `project(${t})`).toBeCloseTo(seen.get(t) as number, 9);
        m.seek(240);
        expect(m.probe(a).x).toBeCloseTo(seen.get(240) as number, 9);
      });
});

describe('a change refused for its axes', () => {
  it('leaves a subject faded out of its voice', () => {
    interface Wide {
      p: number[];
    }
    const m = mix<Part, Wide>(kit<Wide>({ p: vec(2, sum()) }));
    const p = tween<Part, Wide, number[]>('p', { from: [0, 0], to: [100, 100], ms: 400 });
    m.sync(0);
    const h = m.cue({ patch: p });
    m.probe(a);
    m.sync(100);
    h.fade({ subject: a, over: 0 });
    m.probe(a);
    m.sync(200);
    expect(() => p.set(a, [1, 2, 3])).toThrow(/same number of axes/);
    expect(m.probe(a).p).toEqual([0, 0]);
    m.sync(220);
    expect(m.probe(a).p).toEqual([0, 0]);
  });
});

describe('a seek back past a backdated change', () => {
  it('takes the change out of the run, though it lands before every stretch kept', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    const p = tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'linear' });
    m.sync(0);
    m.cue({ patch: p });
    m.probe(a);
    for (let t = 20; t <= 100; t += 20) {
      m.sync(t);
      if (t === 100) p.set(a, 20, -50);
      m.probe(a);
    }
    expect(p.read(a, -25)?.value).not.toBe(0);
    m.seek(60);
    expect(p.read(a, -25)?.value).toBe(0);
  });
});

describe('a change set before one already played', () => {
  it('starts the later change from where the earlier one has it, as queuing both does', () => {
    const run = (late: boolean) => {
      const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
      const p = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: 'linear' });
      m.sync(0);
      m.cue({ patch: p });
      m.probe(a);
      p.to(a, 200, 200);
      if (!late) p.set(a, 0, 100);
      m.sync(300);
      m.probe(a);
      if (late) {
        p.set(a, 0, 100);
        m.sync(320);
        m.probe(a);
      }
      return p.read(a, 200)?.value as number;
    };
    expect(run(false)).toBeCloseTo(10, 9);
    expect(run(true)).toBeCloseTo(10, 9);
  });
});

describe('a change set before a motion starts', () => {
  it('reads at a time before the start as it will once committed', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    const p = tween<Part, Pose>('x', { from: 0, to: 100, ms: 400, ease: 'linear' });
    m.sync(0);
    m.cue({ patch: p });
    p.set(a, 20, -50);
    const pending = p.read(a, -25)?.value;
    m.probe(a);
    expect(pending).toBeCloseTo(p.read(a, -25)?.value as number, 9);
    expect(pending).not.toBe(0);
  });
});

it('projects the earlier motion run when later changes land on both sides of its start', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 400, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  m.sync(10);
  const earlier = m.seq;
  expect(m.probe(a).x).toBe(0);
  m.sync(20);
  p.set(a, 10, -10);
  p.set(a, 20, 20);
  m.sync(30);
  expect(m.probe(a).x).not.toBe(0);
  expect(m.project({ frame: earlier }).probe(a).x).toBe(0);
});

it('applies a waiting motion change in an earlier frame without committing it', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 400, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  p.set(a, 10);
  m.sync(10);
  const frame = m.seq;
  m.sync(20);
  expect(m.project({ frame }).probe(a).x).toBe(10);
  expect(m.probe(a).x).toBe(10);
});

it('does not cache motion runs for IDs only visited by historical projections', () => {
  const m = mix<string, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<string, Pose>('x', { from: 0, to: 0, ms: 400, ease: 'linear' });
  m.cue({ patch: p });
  m.sync(0);
  m.sync(20);
  const historical = m.project(0);
  expect(historical.probe('projection-only').x).toBe(0);
  const motion = (m as Mixer<string, Pose>).cued[0]?.motion;
  expect(motion).toBeDefined();
  expect(motion?.firsts?.get('projection-only')).toBeUndefined();
});

it.each([
  { rate: 1, delay: 0 },
  { rate: 2, delay: 100 },
])('reads a first-write on its own rate and stagger clock (%s)', ({ rate, delay }) => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = glide<Part, Pose>('x', { from: 0 });
  m.sync(1000);
  m.cue({ patch: p, rate, stagger: () => delay });
  m.sync(1050);
  p.set(a, 20);
  expect(m.project(1120).probe(a).x).toBe(20);
  m.sync(1120);
  expect(m.probe(a).x).toBe(20);
});

it('keeps a backdated change queued when rebuilding a later release throws', () => {
  let failRebuild = false;
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ease: (progress) => {
      // The rebuilt 200 ms release samples the new 80 ms segment at 12%.
      if (failRebuild && Math.abs(progress - 0.12) < 1e-9) {
        failRebuild = false;
        throw new Error('cannot release');
      }
      return progress;
    },
    ms: 1000,
  });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  p.to(a, 200, 200);
  m.sync(250);
  m.probe(a);
  p.set(a, 0, 80);
  m.sync(260);
  failRebuild = true;
  expect(() => m.probe(a)).toThrow('cannot release');
  m.sync(280);
  m.probe(a);
  expect(p.read(a, 200)?.value).toBeCloseTo(12, 9);
});

// Sampled by the host itself, as a patch of its own might: on no mix, so the change is not refused.
it('keeps a change queued ahead of the one whose release callback made it, sampled on no mix', () => {
  let insert = false;
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ease: 'linear',
    ms: () => {
      if (insert) {
        insert = false;
        p.set(a, 0, 100);
      }
      return 1000;
    },
  });
  const at = (elapsed: number) => p.at(0, a, { elapsed } as never);
  at(0);
  p.to(a, 200, 200);
  insert = true;
  at(250);
  expect(p.read(a, 200)?.value).toBeCloseTo(10, 9);
});

it("refuses a release callback's change to a motion read by a mix it plays on", () => {
  let insert = false;
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<Part, Pose>('x', {
    from: 0,
    to: 100,
    ease: 'linear',
    ms: () => {
      if (insert) {
        insert = false;
        p.set(a, 0, 100);
      }
      return 1000;
    },
  });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  m.sync(250);
  p.to(a, 200, 200);
  insert = true;
  expect(() => m.probe(a)).toThrow('blits: cannot set inside a patch, easing or signal');
});

it('keeps a tween released before time zero playing through its first frame', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  p.to(a, 100, -50);
  expect(p.read(a, 0)?.value).toBeCloseTo(50, 9);
  expect(m.probe(a).x).toBeCloseTo(50, 9);
});

it('restores the oldest retained stretch to the version before a backdated write', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 100, every: 10, tape } });
  const p = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: p });
  m.probe(a);
  m.sync(20);
  p.to(a, 200, 50);
  m.sync(50);
  m.probe(a);
  m.sync(150);
  const frame = m.seq;
  const original = m.probe(a).x;
  m.sync(200);
  m.probe(a);
  p.set(a, 50, 25);
  m.sync(220);
  m.probe(a);
  expect(p.read(a, 150)?.value).toBeGreaterThan(original);
  expect(m.project({ frame }).probe(a).x).toBeCloseTo(original, 9);
  m.seek(150);
  expect(m.probe(a).x).toBeCloseTo(original, 9);
});
