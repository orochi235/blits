import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { MOST } from '../../../src/engine/time/limits.js';
import { originOf } from '../../../src/engine/time/map.js';
import { leave, leftCount, type Past, pastAt } from '../../../src/engine/time/origin.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import type { Handle, Mix, MixOptions, VoiceSpec } from '../../../src/types.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
  at?: number;
}
const a: Part = { id: 'a' };

const fall = keys<Part, Pose>(300, [
  { at: 0, delta: { gain: 1 } },
  { at: 1, delta: { gain: 0.2 } },
]);
// Integrates toward 50 by explicit Euler, so its value depends on how it is stepped.
const drift = () =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += (50 - s.x) * Math.min(1, dt / 200);
    },
  });

type Call = (m: Mix<Part, Pose>, h: Handle<Part>) => void;

/**
 * Cues `spec` at 0, makes each call at its time, and probes `subject` at `frames` only; the pose at
 * `end`.
 */
function at(
  spec: () => VoiceSpec<Part, Pose>,
  calls: Record<number, Call>,
  frames: number[],
  end: number,
  subject: Part = a,
  opts: MixOptions = {},
): Pose {
  const m = mix<Part, Pose>(K, opts);
  m.sync(0);
  const h = m.cue(spec());
  const times = [...new Set([...frames, ...Object.keys(calls).map(Number), end])].sort(
    (x, y) => x - y,
  );
  let pose: Pose = {} as Pose;
  for (const t of times) {
    if (t > 0) m.sync(t);
    calls[t]?.(m, h);
    if (frames.includes(t) || t === end) pose = { ...m.probe(subject) };
  }
  return pose;
}

// Counts the ms it is stepped.
const counted = () =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
  });

/**
 * What `a` shows at `t`, in a mix played `on` ms past it that `cue` fills and `calls` drives, each way to read it: probed every
 * frame, first probed there, projected back to, and sought back to.
 */
function everyWay(
  cue: (m: Mix<Part, Pose>) => Handle<Part>[],
  calls: Record<number, (h: Handle<Part>[]) => void>,
  t: number,
  lanes: boolean,
  on = 100,
  frame = 10,
): number[] {
  let hs: Handle<Part>[] = [];
  const run = (dense: boolean) => {
    const m = mix<Part, Pose>(K, {
      stepMs: 4,
      lanes,
      history: { ms: 100000, every: 50, tape },
    });
    m.sync(0);
    const h = cue(m);
    if (dense) hs = h;
    for (let now = 0; now <= t; now += frame) {
      if (now > 0) m.sync(now);
      calls[now]?.(h);
      if (dense || now === t) m.probe(a);
    }
    return m;
  };
  const m = run(true);
  const live = m.probe(a).x;
  for (let now = t + frame; now <= t + on; now += frame) {
    m.sync(now);
    calls[now]?.(hs);
    m.probe(a);
  }
  const projected = m.project(t).probe(a).x;
  m.seek(t);
  return [live, run(false).probe(a).x, projected, m.probe(a).x];
}

const dense = (to: number) => Array.from({ length: to / 10 + 1 }, (_, i) => i * 10);

describe("a subject's origin does not depend on when the host first probes it", () => {
  it('a rate change before the first probe leaves the fade-in where it began', () => {
    const spec = () => ({ patch: fall, start: 0, fade: { in: 100 } });
    const calls = { 50: (_m: Mix<Part, Pose>, h: Handle<Part>) => (h.rate = 4) };
    const probed = at(spec, calls, dense(60), 60);
    const late = at(spec, calls, [], 60);
    expect(late.gain).toBeCloseTo(probed.gain, 9);
    // Faded in from 0: 60% of the way at 60 ms.
    expect(probed.gain).toBeCloseTo(1 - 0.6 * (1 - (1 - (0.8 * (50 + 10 * 4)) / 300)), 9);
  });

  it('a ramp before the first probe leaves the fade-in where it began', () => {
    const spec = () => ({ patch: fall, start: 0, fade: { in: 100 } });
    const calls = { 30: (_m: Mix<Part, Pose>, h: Handle<Part>) => h.ramp(3, 40) };
    const probed = at(spec, calls, dense(80), 80);
    const late = at(spec, calls, [], 80);
    expect(late.gain).toBeCloseTo(probed.gain, 9);
  });

  it('a stateful voice met late steps from its origin', () => {
    const spec = () => ({ patch: drift(), start: 0, rate: 0.5 });
    const calls = { 64: (_m: Mix<Part, Pose>, h: Handle<Part>) => (h.rate = 3) };
    const opts = { stepMs: 4 };
    const probed = at(spec, calls, dense(120), 120, a, opts);
    const late = at(spec, calls, [120], 120, a, opts);
    expect(probed.x).toBeGreaterThan(0);
    expect(late.x).toBeCloseTo(probed.x, 9);
  });

  it('a rate change before a staggered subject starts moves its start, probed or not', () => {
    const spec = () => ({
      patch: fall,
      start: 0,
      loop: true,
      fade: { in: 100 },
      stagger: (p: Part) => p.at ?? 0,
    });
    const b: Part = { id: 'b', at: 200 };
    const calls = { 100: (_m: Mix<Part, Pose>, h: Handle<Part>) => (h.rate = 2) };
    // The clock reads 100 at 100 ms and 200 at 150: b fades in from 150, half way by 200.
    const probed = at(spec, calls, dense(200), 200, b);
    const late = at(spec, calls, [], 200, b);
    expect(late.gain).toBeCloseTo(probed.gain, 9);
    expect(probed.gain).toBeCloseTo(1 - 0.5 * (0.8 * (100 / 300)), 9);
  });

  it('a handle seek before the first probe leaves the fade-in where it began', () => {
    const spec = () => ({ patch: fall, start: 0, fade: { in: 100 } });
    const calls = { 40: (_m: Mix<Part, Pose>, h: Handle<Part>) => void h.seek(150) };
    const probed = at(spec, calls, dense(60), 60);
    const late = at(spec, calls, [], 60);
    expect(late.gain).toBeCloseTo(probed.gain, 9);
  });

  for (const lanes of [true, false])
    it(`a handle seek in the frame of the cue leaves the fade-in where it began, probed before it or not${lanes ? '' : ', without lanes'}`, () => {
      const run = (before: boolean) => {
        const m = mix<Part, Pose>(K, { lanes });
        m.sync(0);
        const h = m.cue({ patch: fall, start: 0, fade: { in: 100 } });
        if (before) m.probe(a);
        h.seek(150);
        m.sync(60);
        return m.probe(a).gain;
      };
      // 210 ms into the fall is 0.44, faded in by 0.6.
      expect(run(true)).toBeCloseTo(1 - 0.6 * (1 - 0.44), 9);
      expect(run(false)).toBeCloseTo(run(true), 9);
    });

  it('a stateful voice seeked before its first probe is rebuilt from where the seek puts it', () => {
    const spec = () => ({ patch: drift(), start: 0 });
    const calls = { 40: (_m: Mix<Part, Pose>, h: Handle<Part>) => void h.seek(150) };
    const opts = { stepMs: 4 };
    const probed = at(spec, calls, dense(80), 80, a, opts);
    const late = at(spec, calls, [80], 80, a, opts);
    expect(late.x).toBeCloseTo(probed.x, 9);
  });

  for (const lanes of [true, false]) {
    it(`a subject only a handle seek brings a voice at rate 0 to fades in from the seek, probed or not${lanes ? '' : ', without lanes'}`, () => {
      const spec = () => ({
        patch: fall,
        rate: 0,
        fade: { in: 100 },
        stagger: (p: Part) => p.at ?? 0,
      });
      const b: Part = { id: 'b', at: 80 };
      // Any handle write past where its clock would have read 80 at rate 1, then the seek.
      const calls = {
        120: (_m: Mix<Part, Pose>, h: Handle<Part>) => {
          h.weight = 1;
        },
        150: (_m: Mix<Part, Pose>, h: Handle<Part>) => void h.seek(200),
      };
      const probed = at(spec, calls, dense(200), 200, b, { lanes });
      const late = at(spec, calls, [], 200, b, { lanes });
      // 120 ms into the fall is 0.68, faded in half way from the seek.
      expect(probed.gain).toBeCloseTo(1 - 0.5 * (1 - 0.68), 9);
      expect(late.gain).toBeCloseTo(probed.gain, 9);
    });

    it(`a stateful subject sent back before its start steps afresh from where a later clock reaches it${lanes ? '' : ', without lanes'}`, () => {
      const spec = (): VoiceSpec<Part, Pose> => ({
        patch: drift(),
        stagger: (p: Part) => p.at ?? 0,
        subjects: [b],
        freeze: 'before',
      });
      const b: Part = { id: 'b', at: 30 };
      const calls = {
        80: (_m: Mix<Part, Pose>, h: Handle<Part>) => {
          h.seek(1);
          h.rate = -1;
        },
        112: (_m: Mix<Part, Pose>, h: Handle<Part>) => h.ramp(0.5, 0),
      };
      const opts = { stepMs: 4, lanes };
      const probed = at(spec, calls, dense(250), 256, b, opts);
      const late = at(spec, calls, [256], 256, b, opts);
      // Its clock reads 30 again at 234: five steps since.
      expect(probed.x).toBeCloseTo(50 * (1 - 0.98 ** 5), 9);
      expect(late.x).toBeCloseTo(probed.x, 9);
    });
  }

  // A voice cued with a `seek`, or sought forward, enters its clock already past a subject's delay: the
  // origin is where that clock would have read it, whatever clocks come after.
  const entered: [string, () => VoiceSpec<Part, Pose>, Record<number, Call>, Partial<Pose>][] = [
    [
      'a stateful voice cued with a seek, then given a rate',
      () => ({ patch: drift(), start: 0, seek: 130, rate: 2 }),
      { 60: (_m, h) => (h.rate = 0.5) },
      // Its first clock would have read 0 at -65: 41 steps by 100.
      { x: 50 * (1 - 0.98 ** 41) },
    ],
    [
      'a stateful voice sought forward, then given a rate',
      () => ({ patch: drift(), start: 0 }),
      { 40: (_m, h) => void h.seek(130), 60: (_m, h) => (h.rate = 3) },
      // The clock the seek entered would have read 0 at -90: 47 steps by 100.
      { x: 50 * (1 - 0.98 ** 47) },
    ],
    [
      'a fading voice cued with a seek, then stopped',
      () => ({ patch: fall, start: 0, seek: 130, fade: { in: 200 } }),
      { 60: (_m, h) => (h.rate = 0) },
      // Faded in from its start, half way by 100, with its clock held at 190.
      { gain: 1 - 0.5 * (0.8 * (190 / 300)) },
    ],
  ];
  for (const [name, spec, calls, want] of entered)
    it(`${name}, keeps its origin when first probed late and when sought back to`, () => {
      const opts = (): MixOptions => ({ stepMs: 4, history: { ms: 10000, every: 50, tape } });
      const [key, value] = Object.entries(want)[0] as [keyof Pose, number];
      expect(at(spec, calls, dense(100), 100, a, opts())[key]).toBeCloseTo(value, 9);
      expect(at(spec, calls, [], 100, a, opts())[key]).toBeCloseTo(value, 9);

      const m = mix<Part, Pose>(K, opts());
      let h: Handle<Part> | undefined;
      for (let t = 0; t <= 400; t += 10) {
        m.sync(t);
        h ??= m.cue(spec());
        calls[t]?.(m, h);
        m.probe(a);
      }
      expect(m.project(100).probe(a)[key]).toBeCloseTo(value, 9);
      m.seek(100);
      expect(m.probe(a)[key]).toBeCloseTo(value, 9);
    });

  it('project ahead steps a stateful voice whose anchored start falls inside the window', () => {
    const run = () => {
      const m = mix<Part, Pose>(K, { stepMs: 4 });
      m.sync(0);
      const h = m.cue({ patch: fall, loop: true, name: 'lead' });
      m.cue({
        patch: drift(),
        rate: 2,
        freeze: 'before',
        fade: { in: 120 },
        anchor: { start: { after: 'lead', by: -20 } },
      });
      m.probe(a);
      m.sync(100);
      h.fade({ over: 200 });
      m.probe(a);
      return m;
    };
    // The lead is out at 300, so the drift starts at 280.
    const ahead = run().project(320).probe(a).x;
    const m = run();
    for (let t = 116; t <= 320; t += 16) {
      m.sync(t);
      m.probe(a);
    }
    m.sync(320);
    expect(m.probe(a).x).toBeGreaterThan(0);
    expect(ahead).toBeCloseTo(m.probe(a).x, 9);
  });
});

describe('past clocks', () => {
  it('keep the latest once there are more than MOST, so a late origin reads its own clock', () => {
    const voice = {
      id: 0,
      clocks: null,
      originPrefix: null,
      holding: null,
      spec: { stagger: {} },
      anchorNow: 0,
      anchorElapsed: 0,
      rate: 1,
      ramp: null,
      rebuilds: 0,
      beginless: false,
      start: 0,
      owner: null,
    } as unknown as Voice<unknown, unknown>;
    // A rate written every 10 ms, alternating 1 and 2, as a slider through the handle would.
    for (let k = 0; k < MOST + 100; k++) {
      const at = 10 * (k + 1);
      leave(voice, at);
      voice.anchorElapsed += 10 * voice.rate;
      voice.anchorNow = at;
      voice.rate = k % 2 === 0 ? 2 : 1;
    }
    // Clock k reads 10 * k * 1.5 at its start, so halfway through clock 300 is mix time 3005.
    const k = MOST + 44;
    const e = 15 * k + 5 * (k % 2 === 0 ? 1 : 2);
    expect(originOf(voice, e, false)).toBeCloseTo(10 * k + 5, 9);
    expect(voice.clocks?.length).toBeLessThanOrEqual(MOST);
  });

  it('count every clock let go, so a voice paged with its count reads all its clocks back', () => {
    const voice = {
      id: 0,
      clocks: null,
      originPrefix: null,
      holding: null,
      spec: { stagger: {} },
      anchorNow: 0,
      anchorElapsed: 0,
      rate: 1,
      ramp: null,
      rebuilds: 0,
      beginless: false,
      start: 0,
      owner: null,
    } as unknown as Voice<unknown, unknown>;
    for (let k = 0; k < MOST + 10; k++) leave(voice, 10 * (k + 1));
    const clocks = voice.clocks as Past[];
    expect(clocks.length).toBeLessThan(MOST + 10);
    expect(leftCount(clocks)).toBe(MOST + 10);
    // revive takes the clocks back as they stood at the count paged with them.
    expect(pastAt(clocks, leftCount(clocks))).toBe(clocks);
  });

  it('count clocks from a store written before their count was kept by where they sit', () => {
    const clock = {
      anchorNow: 0,
      anchorElapsed: 0,
      rate: 1,
      ramp: null,
      until: 10,
      rebuilds: 0,
      sought: false,
    };
    const old: Past[] = [clock, { ...clock, until: 20 }, { ...clock, until: 30 }];
    expect(leftCount(old)).toBe(3);
    expect(pastAt(old, 3)).toBe(old);
    expect(pastAt(old, 2)).toEqual(old.slice(0, 2));
  });
});

for (const lanes of [true, false])
  it(`a seek that keeps state, on a voice cued with a seek, leaves what it stepped${lanes ? '' : ', without lanes'}`, () => {
    const read = everyWay(
      (m) => [m.cue({ patch: counted(), start: 0, seek: 130 })],
      { 100: ([h]) => void h?.seek(20, { state: 'keep' }) },
      120,
      lanes,
    );
    // Its clock would have read 0 at -130.
    for (const x of read) expect(x).toBeCloseTo(248, 9);
  });

for (const lanes of [true, false])
  for (const seek of [undefined, 40])
    it(`a seek back keeps the rebuild an owner's seek gave a child ${seek === undefined ? '' : 'cued with a seek '}after a rate change${lanes ? '' : ', without lanes'}`, () => {
      const read = everyWay(
        (m) => {
          const owner = m.owns({});
          return [owner, m.cue({ owner, patch: counted(), start: 0, seek })];
        },
        {
          90: ([, child]) => {
            if (child) child.rate = 2;
          },
          160: ([owner]) => void owner?.seek(250),
        },
        200,
        lanes,
      );
      // Rebuilt at 160, it steps from where the clock it was on then would have read 0.
      for (const x of read) expect(x).toBeCloseTo(read[0] as number, 9);
      expect(read[0]).toBeCloseTo(seek === undefined ? 244 : 264, 9);
    });

for (const lanes of [true, false])
  for (const seek of [undefined, 130])
    it(`a staggered voice${seek === undefined ? '' : ' cued with a seek and'} sent back before its start keeps its origin past ${MOST} clocks${lanes ? '' : ', without lanes'}`, () => {
      const calls: Record<number, (h: Handle<Part>[]) => void> = {
        100: ([h]) => void h?.seek(0, { state: 'keep' }),
      };
      for (let k = 0; k < MOST + 44; k++)
        calls[210 + 10 * k] = ([h]) => {
          if (h) h.rate = k % 2 ? 1 : 2;
        };
      const read = everyWay(
        (m) => [m.cue({ patch: counted(), start: 0, seek, stagger: () => 50, subjects: [a] })],
        calls,
        4000,
        lanes,
      );
      // The seek enters a clock at 0 at 100 ms, which reads the delay at 150, less what does not fill a step.
      for (const x of read) expect(x).toBeCloseTo(3848, 9);
    });

for (const lanes of [true, false])
  for (const seek of [undefined, 400])
    it(`a child rebuilt by its seek keeps its origin once its owner runs back before the seek${seek === undefined ? '' : ', its owner cued with a seek'}${lanes ? '' : ', without lanes'}`, () => {
      // The owner reads 420 as it turns round, whether it played there or was cued near it.
      const turned = seek === undefined ? 420 : 20;
      const read = everyWay(
        (m) => {
          const owner = m.owns({ seek });
          return [owner, m.cue({ owner, patch: counted(), start: 0 })];
        },
        {
          [turned]: ([owner]) => {
            if (owner) owner.rate = -0.5;
          },
          [turned + 110]: ([, child]) => void child?.seek(130),
        },
        turned + 180,
        lanes,
      );
      // The clock the seek entered, at 130 as the owner read 365, would have read 0 at 235.
      for (const x of read) expect(x).toBeCloseTo(364, 9);
    });

const rateAt = (from: number, count: number) => {
  const calls: Record<number, (h: Handle<Part>[]) => void> = {};
  for (let k = 0; k < count; k++)
    calls[from + 10 * k] = ([h]) => {
      if (h) h.rate = k % 2 ? 1 : 2;
    };
  return calls;
};
const keepTo =
  (elapsed: number) =>
  ([h]: Handle<Part>[]) =>
    void h?.seek(elapsed, { state: 'keep' });

for (const lanes of [true, false]) {
  const without = lanes ? '' : ', without lanes';

  it(`a voice sent back and forth past a delay counts it from the last time back${without}`, () => {
    const read = everyWay(
      (m) => [m.cue({ patch: counted(), start: 0, seek: 1000, stagger: () => 350, subjects: [a] })],
      { 300: keepTo(0), 600: keepTo(1000), 700: keepTo(400), ...rateAt(810, MOST + 244) },
      6200,
      lanes,
    );
    // Sent back at 300 to before the delay, it passed it again by the seek at 600, on a clock that
    // would have read it at -50. The seek to 400 left it past the delay.
    for (const x of read) expect(x).toBeCloseTo(6248, 9);
  });

  for (const seek of [undefined, 130])
    it(`a seek back to before a rebuild finds the keep-state seek before it${seek === undefined ? '' : ', on a voice cued with a seek'}${without}`, () => {
      const rebuilt = 210 + 10 * 200;
      const read = everyWay(
        (m) => [m.cue({ patch: counted(), start: 0, seek, stagger: () => 50, subjects: [a] })],
        {
          100: keepTo(0),
          ...rateAt(210, 200),
          [rebuilt + 10]: ([h]) => void h?.seek(500),
          ...rateAt(rebuilt + 20, 160),
        },
        rebuilt,
        lanes,
        2000,
      );
      for (const x of read) expect(x).toBeCloseTo(2060, 9);
    });

  it(`a mix seek to before a keep-state seek takes back what that seek cut off${without}`, () => {
    const run = (dense: boolean) => {
      const m = mix<Part, Pose>(K, {
        stepMs: 4,
        lanes,
        history: { ms: 100000, every: 50, tape },
      });
      m.sync(0);
      const h = m.cue({ patch: counted(), start: 0, stagger: () => 50, subjects: [a] });
      const calls: Record<number, (h: Handle<Part>[]) => void> = {
        70: ([v]) => {
          if (v) v.rate = 2;
        },
        100: keepTo(0),
        ...rateAt(210, MOST + 44),
      };
      for (let t = 0; t <= 4000; t += 10) {
        if (t > 0) m.sync(t);
        calls[t]?.([h]);
        if (dense) m.probe(a);
      }
      m.seek(90);
      m.sync(4005);
      h.rate = 3;
      m.sync(4110);
      return m.probe(a).x;
    };
    // At 200 on the mix's clock, its own read the delay at 50.
    expect(run(true)).toBeCloseTo(148, 9);
    expect(run(false)).toBeCloseTo(148, 9);
  });
}

interface OwnedCase {
  name: string;
  calls: Record<number, (h: Handle<Part>[]) => void>;
  since: number;
  t: number;
  frame: number;
}
const ownedRate = (which: number, rate: number) => (h: Handle<Part>[]) => {
  const voice = h[which];
  if (voice) voice.rate = rate;
};
const ownedSeek =
  (which: number, to: number, state?: 'keep') =>
  (h: Handle<Part>[]): void =>
    void h[which]?.seek(to, state && { state });
const owned = (m: Mix<Part, Pose>) => {
  const owner = m.owns({});
  return [owner, m.cue({ owner, patch: counted(), start: 0 })];
};

for (const lanes of [true, false]) {
  const without = lanes ? '' : ', without lanes';
  // Each reads 0 at `since` on the first clock the child was on once rebuilt.
  it.each<OwnedCase>([
    {
      name: 'its owner runs back over its seek within a long frame',
      calls: { 300: ownedRate(0, -1), 330: ownedSeek(1, 20) },
      since: 250,
      t: 420,
      frame: 30,
    },
    {
      name: 'its owner, sought back, passes its rate change again',
      calls: { 40: ownedRate(1, 2), 150: ownedSeek(0, 20) },
      since: 130,
      t: 200,
      frame: 10,
    },
    {
      name: 'its owner, sought back, passes its own seek again',
      calls: { 60: ownedSeek(1, 250), 90: ownedSeek(0, 30) },
      since: 60,
      t: 200,
      frame: 10,
    },
    {
      name: 'its owner passes its rate change again by a seek that keeps state',
      calls: { 120: ownedRate(1, 0.5), 150: ownedSeek(0, 20), 240: ownedSeek(0, 130, 'keep') },
      since: 130,
      t: 330,
      frame: 10,
    },
  ])(`a child keeps the origin a seek rebuilt it at when $name${without}`, (at) => {
    const read = everyWay(owned, at.calls, at.t, lanes, 90, at.frame);
    const steps = Math.floor((at.t - at.since) / 4) * 4;
    for (const x of read) expect(x).toBeCloseTo(steps, 9);
  });

  it(`a child keeps what it stepped when its owner goes back past its seek by one that keeps state${without}`, () => {
    const read = everyWay(
      owned,
      { 90: ownedSeek(1, 20), 210: ownedSeek(0, 60, 'keep') },
      360,
      lanes,
    );
    // The clock its seek entered would have read 0 at 70.
    for (const x of read) expect(x).toBeCloseTo(288, 9);
  });

  it(`a seek of its owner that keeps state adds no steps to a child sought since${without}`, () => {
    const m = mix<Part, Pose>(K, { lanes, stepMs: 4 });
    m.sync(0);
    const owner = m.owns({ seek: 400 });
    const child = m.cue({
      patch: patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
        writes: ['x'],
        state: () => ({ x: 0 }),
        step: (s, dt) => {
          s.x += dt;
        },
      }),
      owner,
      start: 0,
      subjects: [a],
    });
    const at: Record<number, number> = {};
    for (let t = 0; t <= 210; t += 10) {
      m.sync(t);
      if (t === 90) child.seek(20);
      if (t === 210) owner.seek(460, { state: 'keep' });
      at[t] = m.probe(a).x;
    }
    expect((at[210] as number) - (at[200] as number)).toBeLessThanOrEqual(12);
  });

  it(`a child under an owner whose rate changed goes on through a keep-state seek back above it${without}`, () => {
    const cue = (m: Mix<Part, Pose>) => {
      const top = m.owns({ seek: 400 });
      const middle = m.owns({ owner: top, start: 0 });
      return [top, m.cue({ owner: middle, patch: counted(), start: 0, subjects: [a] }), middle];
    };
    // The middle owner is back at rate 1 from 210, and at rate 2 again from 290.
    const calls = {
      40: ownedRate(2, 2),
      90: ownedSeek(1, 20),
      210: ownedSeek(0, 360, 'keep'),
    };
    // At rate 2 the clock its seek entered read 0 at 80.
    for (const t of [200, 210, 250, 360])
      for (const x of everyWay(cue, calls, t, lanes))
        expect(x).toBeCloseTo(Math.floor((t - 80) / 4) * 4, 9);
  });

  // A seek that keeps state, back to before the delay, starts the subject afresh as a rebuild does.
  it.each([
    { name: 'a delayed child sought back before its delay', keep: true, owners: 1 },
    { name: "a child by a seek of its owner's owner", keep: false, owners: 2 },
  ])(`a keep-state seek back goes on from what $name has stepped${without}`, ({ keep, owners }) => {
    const cue = (m: Mix<Part, Pose>) => {
      const top = m.owns({ seek: 400 });
      const owner = owners === 2 ? m.owns({ owner: top, start: 0 }) : top;
      const stagger = keep ? () => 50 : undefined;
      return [top, m.cue({ owner, patch: counted(), start: 0, stagger, subjects: [a] })];
    };
    const calls = {
      90: ownedSeek(1, 20, keep ? 'keep' : undefined),
      210: ownedSeek(0, 460, 'keep'),
    };
    // Its clock read the delay at 120, or 0 at 70, and no seek took it back there since.
    const since = keep ? 120 : 70;
    for (const t of [210, 230, 360]) {
      const steps = Math.floor((t - since) / 4) * 4;
      // At 240 the owner reaches the child's seek again, which takes it back before the delay.
      if (keep && t > 240) continue;
      for (const x of everyWay(cue, calls, t, lanes)) expect(x).toBeCloseTo(steps, 9);
    }
  });
}
