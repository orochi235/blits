import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { originOf } from '../../../../src/engine/time/map.js';
import { elapsedAt } from '../../../../src/engine/time/origin.js';
import { motionWakeAt } from '../../../../src/engine/time/transport/doze.js';
import type { Voice } from '../../../../src/engine/voice/voice.js';
import { spring, tween } from '../../../../src/values/motion/motion.js';
import { keys } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  id: string;
}
const part: Part = { id: 'a' };
const KIT = kit<Pose>({ x: sum() });
const hold = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { x: 10 } },
    { at: 1, delta: { x: 10 } },
  ]);
const climb = () =>
  keys<Part, Pose>(100, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 10 } },
  ]);

function rig(history = false) {
  const m = mix<Part, Pose>(KIT, history ? { history: { ms: 100_000, tape } } : {});
  m.sync(0);
  const at = (t: number) => {
    m.sync(t);
    return m.probe(part).x;
  };
  return { m, at };
}

/** A change to a mix asleep from 1000 to 60,000: what it makes of the pose over the next 100 ms. */
const cases = {
  fade: {
    patch: hold,
    act: (h: ReturnType<ReturnType<typeof rig>['m']['cue']>) => h.fade({ over: 100 }),
    want: [10, 5, 0],
  },
  'fade of a subject': {
    patch: hold,
    act: (h: ReturnType<ReturnType<typeof rig>['m']['cue']>) =>
      h.fade({ subject: part, over: 100 }),
    want: [10, 5, 0],
  },
  seek: {
    patch: climb,
    act: (h: ReturnType<ReturnType<typeof rig>['m']['cue']>) => {
      h.seek(0);
    },
    want: [0, 5, 10],
  },
} as const;

describe('a change to a sleeping mix', () => {
  for (const history of [false, true])
    for (const name of ['fade', 'fade of a subject', 'seek'] as const)
      it(`${name} counts from the next sync${history ? ', and again after a seek back' : ''}`, () => {
        const c = cases[name];
        const { m, at } = rig(history);
        const h = m.cue({ patch: c.patch(), subjects: [part], freeze: 'after' });
        at(500);
        at(1000);
        expect(m.inert).toBe(true);
        c.act(h);
        const run = () => [60_000, 60_050, 60_100].map((t) => Number(at(t).toFixed(6)));
        expect(run()).toEqual(c.want);
        if (!history) return;
        const live = m.now;
        for (const back of [500, 1000]) {
          m.seek(back);
          // Forward over the sleep and the call in it, by the tape or by what was kept.
          m.seek(60_000);
          expect(m.probe(part).x).toBeCloseTo(c.want[0], 6);
          m.seek(60_050);
          expect(m.probe(part).x).toBeCloseTo(c.want[1], 6);
          m.seek(live);
          expect(m.probe(part).x).toBeCloseTo(c.want[2], 6);
        }
      });

  it('a rate counts from the next sync', () => {
    const { m, at } = rig();
    const h = m.cue({ patch: climb(), subjects: [part], freeze: 'after' });
    at(1000);
    expect(m.inert).toBe(true);
    h.rate = -10;
    expect(at(60_000)).toBe(10);
    expect(at(60_095)).toBeCloseTo(5, 6);
  });

  for (const history of [false, true])
    it(`the mix's own rate counts from the next sync${history ? ', and again after a seek back' : ''}`, () => {
      const { m, at } = rig(history);
      m.cue({ patch: climb(), subjects: [part], freeze: 'after' });
      expect(at(20)).toBeCloseTo(2, 6);
      m.rate = 0;
      expect(at(40)).toBeCloseTo(2, 6);
      expect(m.inert).toBe(true);
      m.rate = 1;
      expect(m.rate).toBe(1);
      expect(m.inert).toBe(false);
      expect(at(60_000)).toBeCloseTo(2, 6);
      expect(at(60_050)).toBeCloseTo(7, 6);
      if (!history) return;
      // Mix time stood at 20 through the sleep, and runs at 1 from the sync that ended it.
      m.seek(45);
      expect(m.probe(part).x).toBeCloseTo(4.5, 6);
      expect(m.rate).toBe(1);
      expect(at(60_060)).toBeCloseTo(5.5, 6);
    });

  it("a ramp of the mix's own rate starts at the next sync", () => {
    const { m, at } = rig();
    m.cue({ patch: climb(), subjects: [part], freeze: 'after' });
    at(20);
    m.rate = 0;
    at(40);
    expect(m.inert).toBe(true);
    m.ramp(2, 100);
    expect(m.ramping).toEqual({ to: 2, left: 100 });
    expect(at(60_000)).toBeCloseTo(2, 6);
    // Half way up a linear ramp from 0 to 2 over 100 ms: 50 ms at a mean rate of 0.5.
    expect(at(60_050)).toBeCloseTo(2 + 2.5, 6);
  });

  it('a fade reads its whole weight till that sync, and ahead as if the sync came then', () => {
    const { m, at } = rig();
    const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
    at(1000);
    expect(m.inert).toBe(true);
    h.fade({ over: 100 });
    expect(h.state).toBe('fading');
    expect(m.probe(part).x).toBe(10);
    expect(m.project(9000).probe(part).x).toBe(10);
    expect(at(60_000)).toBe(10);
    expect(at(60_050)).toBe(5);
  });

  it('fades the voice a cue takes a role from as that cue starts', () => {
    const { m, at } = rig();
    m.cue({ patch: hold(), subjects: [part], freeze: 'after', role: 'r', fade: { out: 100 } });
    at(1000);
    expect(m.inert).toBe(true);
    m.cue({ patch: climb(), subjects: [part], freeze: 'after', role: 'r' });
    at(60_000);
    const mid = at(60_050);
    expect(mid).toBeGreaterThan(2);
    expect(mid).toBeLessThan(10);
  });

  it('still counts from the last sync where the host never asked whether it was inert', () => {
    const { m, at } = rig();
    const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
    at(1000);
    h.fade({ over: 100 });
    expect(at(60_000)).toBe(0);
  });

  for (const history of [false, true])
    for (const probed of [false, true])
      it(`a retarget plays from the next sync (history ${history}, probed first ${probed})`, () => {
        const { m, at } = rig(history);
        const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
        const h = m.cue({ patch: p, subjects: [part] });
        at(500);
        at(1000);
        expect(m.inert).toBe(true);
        h.to(part, 10);
        if (probed) expect(m.probe(part).x).toBe(0);
        const want = [60_000, 60_050, 60_100].map((t) => at(t));
        expect(want.map((x) => Number(x.toFixed(6)))).toEqual([0, 5, 10]);
        if (!history) return;
        m.seek(500);
        m.seek(60_050);
        expect(m.probe(part).x).toBeCloseTo(5, 6);
      });

  it('a retarget reads ahead as if the sync came then', () => {
    const { m, at } = rig();
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const h = m.cue({ patch: p, subjects: [part] });
    at(1000);
    expect(m.inert).toBe(true);
    h.to(part, 10);
    expect(m.project(9000).probe(part).x).toBe(0);
    expect(m.project(9000).probe(part).x).toBe(0);
    expect(at(60_000)).toBe(0);
    expect(at(60_050)).toBeCloseTo(5, 6);
    expect(m.project(60_075).probe(part).x).toBeCloseTo(7.5, 6);
  });

  it('a push counts from there too, and two changes in one sleep land together', () => {
    const { m, at } = rig();
    const p = spring<Part, Pose>('x', { from: 0, to: 0, stiffness: 100, damping: 20 });
    const h = m.cue({ patch: p, subjects: [part] });
    at(1000);
    expect(m.inert).toBe(true);
    h.push(part, 50);
    h.to(part, 10);
    expect(at(60_000)).toBe(0);
    const x = at(60_016);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(5);
  });
});

describe('a read ahead of a sleeping mix', () => {
  it('leaves a fade of one subject to count from the waking sync', () => {
    const { m, at } = rig();
    const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
    at(500);
    at(1000);
    expect(m.inert).toBe(true);
    h.fade({ subject: part, over: 100 });
    m.project(30_000).probe(part);
    expect(at(60_000)).toBe(10);
    expect(at(60_050)).toBeCloseTo(5, 6);
  });
});

describe('a seek back past a retarget made in a sleep', () => {
  it('plays it again from where it was made, not from where the seek landed', () => {
    const { m, at } = rig(true);
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const h = m.cue({ patch: p, subjects: [part] });
    at(500);
    at(1000);
    expect(m.inert).toBe(true);
    h.to(part, 10);
    m.seek(500);
    // The seek leaves host time 500 behind mix time from here.
    const run = [900, 1400, 1450, 1500].map((t) => Number(at(t).toFixed(6)));
    expect(run).toEqual([0, 0, 5, 10]);
  });
});

describe('a retarget made in a sleep and read before the sync that ends it', () => {
  for (const history of [false, true])
    it(`lands after a retarget timed before its wake (history ${history})`, () => {
      const { m, at } = rig(history);
      const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
      const h = m.cue({ patch: p, subjects: [part] });
      at(500);
      m.sync(1000);
      expect(m.inert).toBe(true);
      h.to(part, 10);
      expect(m.probe(part).x).toBe(0);
      h.to(part, 20, 1400);
      // Counted from the wake at 2000, it turns back from 20 there.
      expect(at(2000)).toBeCloseTo(20, 6);
      expect(at(2050)).toBeCloseTo(15, 6);
      expect(at(2200)).toBeCloseTo(10, 6);
    });
});

describe('a read ahead past a retarget made in a sleep and one timed before its wake', () => {
  it('applies the timed one first, as the wake does', () => {
    const { m, at } = rig();
    const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const h = m.cue({ patch: p, subjects: [part] });
    at(500);
    m.sync(1000);
    expect(m.inert).toBe(true);
    h.to(part, 10);
    h.to(part, 20, 1400);
    expect(m.project(2050).probe(part).x).toBeCloseTo(20, 6);
    expect(at(2050)).toBeCloseTo(20, 6);
  });
});

it('reads a sleeping set after an explicit set at the wake time', () => {
  const { m, at } = rig();
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  const h = m.cue({ patch: p, subjects: [part] });
  at(1000);
  expect(m.inert).toBe(true);
  h.set(part, 10);
  h.set(part, 20, 2000);
  expect(m.project(2000).probe(part).x).toBe(10);
  expect(at(2000)).toBe(10);
});

it('replays a sleeping seek and pause together before moving their clock to the wake', () => {
  const { m, at } = rig(true);
  const h = m.cue({ patch: climb(), subjects: [part], freeze: 'after' });
  at(500);
  at(1000);
  expect(m.inert).toBe(true);
  h.seek(20);
  h.rate = 0;
  expect(at(60_000)).toBeCloseTo(2);
  m.seek(500);
  m.seek(60_000);
  expect(m.probe(part).x).toBeCloseTo(2);
});

it('preserves the pose already read from the last numbered frame before a wake', () => {
  const { m, at } = rig(true);
  const h = m.cue({ patch: climb(), subjects: [part], freeze: 'after' });
  at(500);
  m.sync(1000);
  expect(m.inert).toBe(true);
  const frame = m.seq;
  h.seek(50);
  expect(m.probe(part).x).toBeCloseTo(5);
  at(2000);
  expect(m.project({ frame }).probe(part).x).toBeCloseTo(5);
});

it('replays a pair of sleeping rate writes without moving elapsed between them', () => {
  const { m, at } = rig(true);
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  const h = m.cue({ patch: p, subjects: [part] });
  at(50);
  at(100);
  expect(m.inert).toBe(true);
  h.rate = 2;
  h.rate = 3;
  at(200);
  const elapsed = h.elapsed;
  m.seek(50);
  m.seek(200);
  expect(h.rate).toBe(3);
  expect(h.elapsed).toBe(elapsed);
});

it('replays a sleeping set after an explicit set timed at that wake', () => {
  const { m, at } = rig(true);
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  const h = m.cue({ patch: p, subjects: [part] });
  at(500);
  at(1000);
  expect(m.inert).toBe(true);
  h.set(part, 10);
  h.set(part, 20, 2000);
  expect(at(2000)).toBe(10);
  m.seek(500);
  m.seek(2000);
  expect(m.probe(part).x).toBe(10);
});

it('starts a sleeping retarget at the unseen staggered subject’s wake time', () => {
  const { m, at } = rig(true);
  const p = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  const h = m.cue({ patch: p, stagger: () => 150 });
  m.sync(100);
  expect(m.inert).toBe(true);
  h.to(part, 10);
  const internal = m as unknown as Mixer<Part, Pose>;
  const [waiting] = internal.dozed ?? [];
  const voice = internal.cued[0] as Voice<Part, Pose>;
  if (waiting?.change.taped === undefined) throw new Error('expected a sleeping taped change');
  expect(motionWakeAt({ ...waiting, change: waiting.change.taped }, voice, 200)).toBe(
    motionWakeAt(waiting, voice, 200),
  );
  expect(m.project(200).probe(part).x).toBe(0);
  expect(at(200)).toBe(0);
  expect(at(225)).toBeCloseTo(2.5);
});

it('restores an owned child’s earlier rate when its owner seeks before the wake', () => {
  const { m, at } = rig();
  const owner = m.owns({});
  const child = m.cue({ owner, patch: hold(), subjects: [part], freeze: 'after' });
  at(1000);
  expect(m.inert).toBe(true);
  child.rate = 0;
  at(2000);
  expect(child.rate).toBe(0);
  owner.seek(1500);
  expect(child.rate).toBe(1);
});

it('leaves a seek made at the mix time a sleep began, before it, where it was made', () => {
  const m = mix<Part, Pose>(KIT) as Mixer<Part, Pose>;
  const h = m.cue({ patch: climb(), freeze: 'after' });
  for (let t = 0; t <= 1200; t += 100) {
    m.sync(t);
    m.probe(part);
  }
  h.seek(1500);
  m.sync(1200);
  m.probe(part);
  const voice = m.cued[0] as Voice<Part, Pose>;
  const dated = originOf(voice, 600, true);
  expect(dated).toBe(300);
  expect(m.inert).toBe(true);
  // The sleep's own change waits for the wake; the seek before it does not.
  h.rate = 2;
  m.sync(1600);
  expect(voice.stints?.map((s) => s.since)).toEqual([Number.NEGATIVE_INFINITY, 1200, 1600]);
  expect(originOf(voice, 600, true)).toBe(dated);
});

for (const owned of [false, true])
  for (const change of ['a rate', 'a seek'] as const)
    it(`${change === 'a rate' ? 'leaves a rebuild made awake where it was, at the mix time of a rate' : 'moves the rebuild of a seek'} written in the sleep: ${owned ? 'an owner' : 'a voice'}`, () => {
      const run = (seeksBack: boolean) => {
        const m = mix<Part, Pose>(KIT, { history: { ms: 1e5, tape } }) as Mixer<Part, Pose>;
        const child = { patch: climb(), freeze: 'after' } as const;
        const h = owned ? m.owns({}) : m.cue(child);
        if (owned) m.cue({ ...child, owner: h as ReturnType<typeof m.owns> });
        for (let t = 0; t <= 1200; t += 100) {
          m.sync(t);
          m.probe(part);
        }
        h.seek(1500);
        m.sync(1200);
        m.probe(part);
        expect(m.inert).toBe(true);
        if (change === 'a rate') h.rate = 2;
        else h.seek(1600);
        for (const t of [1600, 1700]) m.sync(t);
        const all = () => m.cued.map((v) => v.rebuiltAt);
        const live = all();
        if (!seeksBack) return live;
        m.seek(1100);
        for (const t of [1200, 1600, 1700]) m.seek(t);
        return all();
      };
      const at = change === 'a rate' ? 1200 : 1600;
      const want = owned ? [at, at] : [at];
      expect(run(false)).toEqual(want);
      expect(run(true)).toEqual(want);
    });

describe('a fade begun in a sleep, sought back to before its wake', () => {
  const want = [10, 5];

  it('climbs back from the next sync once a new call replaces its record', () => {
    const { m, at } = rig(true);
    const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
    at(500);
    h.fade({ over: 1000 });
    at(1000);
    m.rate = 0;
    expect(at(1100)).toBeCloseTo(5, 6);
    expect(m.inert).toBe(true);
    const frame = (m as unknown as Mixer<Part, Pose>).transport.seq;
    h.rise({ over: 100 });
    m.rate = 1;
    expect(at(2000)).toBeCloseTo(5, 6);
    expect(at(2025)).toBeCloseTo(7.5, 6);
    at(2200);
    m.seek({ frame });
    m.seek(1025);
    expect(m.probe(part).x).toBeCloseTo(7.5, 6);
    m.seek({ frame });
    m.announce('branch');
    m.rate = 1;
    const start = m.timestamp;
    expect(at(start + 25)).toBeCloseTo(5, 6);
    expect(at(start + 50)).toBeCloseTo(7.5, 6);
  });

  for (const subject of [undefined, part])
    describe(subject === undefined ? 'of a voice' : 'of a subject', () => {
      function slept() {
        const { m, at } = rig(true);
        const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
        for (const t of [500, 1000]) at(t);
        expect(m.inert).toBe(true);
        h.fade(subject === undefined ? { over: 100 } : { subject, over: 100 });
        for (const t of [2000, 2050, 2500]) at(t);
        return { m, at };
      }

      it.each([1000, 1500])('wakes when it did as its record plays on, from %s', (to) => {
        const { m, at } = slept();
        m.seek(to);
        expect(m.probe(part).x).toBe(10);
        const start = m.timestamp;
        const seen = [2000, 2050].map((t) => Number(at(start + t - to).toFixed(6)));
        expect(seen).toEqual(want);
        m.seek(2050);
        expect(m.probe(part).x).toBeCloseTo(5, 6);
      });

      it.each([1000, 1500])('wakes at the next sync once a new call replaces it, from %s', (to) => {
        const { m, at } = slept();
        m.seek(to);
        m.announce('branch');
        const start = m.timestamp;
        const read = () => [20, 70].map((t) => Number(at(start + t).toFixed(6)));
        expect(read()).toEqual(want);
        at(start + 200);
        // And again as the new run is sought and played, from its frames and from its calls.
        for (const back of [to, 500]) {
          m.seek(back);
          m.seek(to + 20);
          expect(m.probe(part).x).toBeCloseTo(10, 6);
          m.seek(to + 70);
          expect(m.probe(part).x).toBeCloseTo(5, 6);
        }
      });
    });
});

describe('a motion change made asleep, sought to before its wake', () => {
  type M = ReturnType<typeof rig>['m'];
  const moves = {
    set: (p: ReturnType<typeof rested>) => p.set(part, 20),
    to: (p: ReturnType<typeof rested>) => p.to(part, 20),
    push: (p: ReturnType<typeof rested>) => p.push(part, 200),
  };
  const rested = () => spring<Part, Pose>('x', { from: 0, to: 0 });
  /** Asleep at 100, changed there, awake at 200 and then on. */
  const played = (change: keyof typeof moves, rate: number) => {
    const { m, at } = rig(true);
    const p = rested();
    const h = m.cue({ patch: p, subjects: [part] });
    at(50);
    if (rate === 0) h.rate = 0;
    at(100);
    expect(m.inert).toBe(true);
    const asleep = (m as unknown as Mixer<Part, Pose>).transport.seq;
    moves[change](p);
    const want = new Map([200, 250, 300].map((t) => [t, at(t)]));
    return { m, at, want, asleep };
  };
  const look = (m: M) => m.probe(part).x;
  for (const change of ['set', 'to', 'push'] as const)
    for (const rate of [0, 1]) {
      it(`stands still till then, as history reads it: ${change} at rate ${rate}`, () => {
        const { m, want, asleep } = played(change, rate);
        for (const to of [{ frame: asleep }, 150] as const) {
          expect(m.project(to).probe(part).x).toBe(0);
          m.seek(to);
          expect(look(m)).toBe(0);
          expect(m.project(150).probe(part).x).toBe(0);
          for (const [t, x] of want) {
            expect(m.project(t).probe(part).x, `${t} ahead`).toBeCloseTo(x, 9);
            m.seek(t);
            expect(look(m), `${t}`).toBeCloseTo(x, 9);
          }
        }
        // From before it was made, the tape makes it again.
        m.seek(60);
        expect(m.project(150).probe(part).x).toBe(0);
        m.seek(150);
        expect(look(m)).toBe(0);
        m.seek(60);
        for (const [t, x] of want) {
          m.seek(t);
          expect(look(m), `${t}`).toBeCloseTo(x, 9);
        }
        m.seek(150);
        expect(look(m)).toBe(0);
      });

      it(`wakes at a sync the host makes instead: ${change} at rate ${rate}`, () => {
        const { m, want, asleep } = played(change, rate);
        m.seek({ frame: asleep });
        m.sync(600);
        const waking = look(m);
        m.sync(650);
        expect([waking, look(m)]).toEqual([want.get(200), want.get(250)]);
      });
    }
});

it('dates a sleeping child write at wake even when its owner sought behind it', () => {
  const { m, at } = rig(true);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: hold(), subjects: [part], freeze: 'after' });
  at(100);
  owner.rate = 0;
  at(200);
  expect(m.inert).toBe(true);
  child.rate = 2;
  owner.seek(50, { state: 'keep' });
  expect(child.rate).toBe(1);
  at(300);
  const voice = (m as Mixer<Part, Pose>).cued.find((v) => v.owner !== null) as Voice<Part, Pose>;
  expect(voice.stints?.at(-1)).toMatchObject({ since: 300, from: 100, rate: 2 });
  expect(elapsedAt(voice, 250)).toBeCloseTo(100);
  owner.rate = 1;
  at(360);
  expect(child.rate).toBe(2);
  expect(child.elapsed).toBeCloseTo(120);
});

it.each([
  [false, false],
  [false, true],
  [true, false],
  [true, true],
])(
  'orders a wake and later set across clocks (higher wake frame: %s, writing mix cued first: %s)',
  (higher, reversed) => {
    const options = { lanes: false, history: { ms: 100_000, tape } };
    const a = mix<Part, Pose>(KIT, options);
    const b = mix<Part, Pose>(KIT, options);
    a.sync(0);
    b.sync(0);
    const patch = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
    const keeper = { id: 'keeper' };
    const cueB = () => b.cue({ patch, subjects: [part] });
    if (reversed) cueB();
    if (!higher) {
      for (let t = 1; t <= 30; t++) b.sync(t);
    }
    const h = a.cue({ patch, subjects: reversed ? [part, keeper] : [part] });
    const seen = reversed ? keeper : part;
    a.probe(seen);
    if (higher) {
      for (let t = 1; t <= 30; t++) {
        a.sync(t);
        a.probe(seen);
      }
    }
    a.sync(100);
    a.probe(seen);
    expect(a.inert).toBe(true);
    h.set(part, 10);
    a.sync(2000);
    if (!reversed) cueB();
    b.probe(part);
    patch.set(part, 20, 2000);
    expect(patch.read(part, 2000)?.value).toBe(20);
    expect(b.project(reversed || higher ? 2000 : 2030).probe(part).x).toBe(20);
  },
);

it('keeps a replayed sleeping set pending within the grid cell of its wake', () => {
  const m = mix<Part, Pose>(KIT, { grid: 100, history: { ms: 10_000, tape } });
  const motion = spring<Part, Pose>('x', { from: 0, to: 0 });
  m.sync(0);
  m.rate = 0.5;
  m.cue({ patch: motion });
  m.sync(200);
  const internal = m as unknown as Mixer<Part, Pose>;
  expect(m.probe(part).x).toBe(0);
  expect(m.inert).toBe(true);
  motion.set(part, 20);
  expect(internal.dozed).toHaveLength(1);
  m.sync(280);
  expect(internal.dozed).toBeNull();
  m.seek(50);
  expect(m.project(120).probe(part).x).toBe(0);
  m.seek(120);
  expect(internal.dozed).toHaveLength(1);
  expect(m.probe(part).x).toBe(0);
  m.seek(140);
  expect(internal.dozed).toBeNull();
});

it('keeps a replayed fade asleep on its call frame when the mix clock is paused', () => {
  const { m, at } = rig(true);
  const internal = m as unknown as Mixer<Part, Pose>;
  const h = m.cue({ patch: hold(), subjects: [part], freeze: 'after' });
  at(500);
  m.rate = 0;
  at(750);
  expect(m.inert).toBe(true);
  h.fade({ over: 100 });
  at(1000);
  expect(internal.cued[0]?.out?.waking).toBe(false);
  m.seek(450);
  m.sync(m.timestamp + 300);
  expect(internal.cued[0]?.out?.waking).toBe(true);
});
