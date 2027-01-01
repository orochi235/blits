import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, last, mul, sum } from '../../../../src/engine/fold/channels.js';
import { noteControls, restedBy } from '../../../../src/engine/history/history.js';
import { ArchivePoses } from '../../../../src/engine/history/pose-archive.js';
import { projectAll } from '../../../../src/engine/history/tape/project.js';
import {
  type BranchAhead,
  queuedOn,
} from '../../../../src/engine/history/tape/stagger-branches.js';
import { markOf } from '../../../../src/engine/marks/marks.js';
import { copySample } from '../../../../src/engine/mix/debug/clone.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { moveTogether } from '../../../../src/engine/mix/move.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import { input, level } from '../../../../src/engine/mix/signals/signals.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import { wholeRecord } from '../../../../src/engine/voice/records/record.js';
import { Staggers } from '../../../../src/engine/voice/stagger/staggers.js';
import type { Handle, Mix, MixOptions, OwnerHandle } from '../../../../src/types.js';
import { spring, tween } from '../../../../src/values/motion/motion.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

import { memoryStore } from '../../../store.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
}

const wave = patch<Part, Pose>(400, (phase) => ({ x: Math.sin(phase * 2 * Math.PI) * 10 }), {
  writes: ['x'],
});
const ramp = keys<Part, Pose>(300, [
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

/** Plays a scene frame by frame and returns the pose at every frame, keyed by time. */
function play(
  build: (m: Mix<Part, Pose>, at: number) => void,
  frames: number[],
  subject: Part,
  opts: MixOptions = {},
): { m: Mix<Part, Pose>; poses: Map<number, Pose> } {
  const m = mix<Part, Pose>(K, opts);
  const poses = new Map<number, Pose>();
  for (const t of frames) {
    m.sync(t);
    build(m, t);
    poses.set(t, { ...m.probe(subject) });
  }
  return { m, poses };
}

const every = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let t = from; t <= to + 1e-9; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
};

describe('project ahead', () => {
  it('gives what the mix will probe at that time, and moves nothing', () => {
    const a = { id: 'a' };
    const scene = (m: Mix<Part, Pose>, t: number) => {
      if (t === 0) {
        m.cue({ patch: wave, fade: { in: 100 } });
        m.cue({ patch: ramp, start: 120, loop: false, fade: { out: 80 } });
      }
    };
    const frames = every(0, 600, 16);
    const { poses } = play(scene, frames, a);

    const m = mix<Part, Pose>(K);
    m.sync(0);
    scene(m, 0);
    const now = m.probe(a);
    for (const t of [16, 112, 128, 400, 432, 592]) {
      expect(m.project(t).probe(a)).toEqual(poses.get(t));
      expect(m.project(t).assess(a)).toEqual({ x: 'exact', gain: 'exact' });
    }
    expect(m.probe(a)).toEqual(now);
  });

  it('leaves the live mix playing exactly as if it had never been read ahead', () => {
    const a = { id: 'a' };
    const run = (peek: boolean) => {
      const m = mix<Part, Pose>(K);
      m.cue({ patch: drift() });
      m.cue({ patch: wave, weight: slew(() => 1, { riseMs: 200 }) });
      const xs: number[] = [];
      for (const t of every(0, 300, 20)) {
        m.sync(t);
        if (peek) m.project(t + 500).probe(a);
        xs.push(m.probe(a).x);
      }
      return xs;
    };
    expect(run(true)).toEqual(run(false));
  });

  it("doesn't use up a spring's retarget, and applies it in the projection", () => {
    const a = { id: 'a' };
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K);
    m.cue({ patch: s });
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    s.to(a, -50);
    const ahead = m.project(1500).probe(a).x;
    expect(ahead).toBeLessThan(0);
    m.sync(116);
    m.probe(a);
    expect(s.read(a)?.value).toBeLessThan(100);
    m.sync(1500);
    expect(m.probe(a).x).toBeCloseTo(ahead, 3);
  });

  it('says stepped for state advanced in one go, and exact under stepMs', () => {
    const a = { id: 'a' };
    const loose = mix<Part, Pose>(K);
    loose.cue({ patch: drift() });
    loose.sync(0);
    loose.probe(a);
    expect(loose.project(400).assess(a).x).toBe('stepped');

    const fixed = mix<Part, Pose>(K, { stepMs: 10 });
    fixed.cue({ patch: drift() });
    fixed.sync(0);
    fixed.probe(a);
    const p = fixed.project(400);
    expect(p.assess(a).x).toBe('exact');
    const { poses } = play(
      (m, t) => {
        if (t === 0) m.cue({ patch: drift() });
      },
      every(0, 400, 20),
      a,
      { stepMs: 10 },
    );
    expect(p.probe(a).x).toBeCloseTo((poses.get(400) as Pose).x, 9);
  });

  it('steps at each known event on the way, so a voice starting there meets its subject at its start', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const rise = slew<Part, unknown>(() => 1, { riseMs: 200, from: 0 });
    const scene = (m: Mix<Part, Pose>, t: number) => {
      if (t === 0) m.cue({ patch: wave, start: 96, loop: false, weight: rise, fade: { out: 80 } });
    };
    const frames = every(0, 600, 16);
    const { poses } = play(scene, frames, a);
    const m = mix<Part, Pose>(K);
    m.sync(0);
    scene(m, 0);
    m.probe(a);
    for (const t of [112, 208, 480, 528]) {
      const p = m.project(t);
      expect(p.probe(a).x, `project(${t})`).toBeCloseTo((poses.get(t) as Pose).x, 9);
      expect(p.probe(b).x, `project(${t}), never probed`).toBeCloseTo((poses.get(t) as Pose).x, 9);
      expect(p.assess(a).x).toBe('exact');
    }
  });

  it('says exact for a stateful signal it read at every known event', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.cue({ patch: wave, weight: slew(() => 1, { riseMs: 200, from: 0 }) });
    m.sync(0);
    m.probe(a);
    expect(m.project(150).assess(a).x).toBe('exact');
  });

  it('says held for a channel fed by input from outside the clock', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K);
    m.cue({ patch: wave, weight: level(1) });
    m.cue({ patch: ramp });
    m.sync(0);
    m.probe(a);
    expect(m.project(200).assess(a)).toEqual({ x: 'held', gain: 'exact' });
  });

  it('sends nothing to the live mix', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { stepMs: 5 });
    m.cue({
      patch: patch<Part, Pose, { n: number }>(0, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (s, _dt, _subject, setting) => setting.send(s.n++),
      }),
    });
    m.sync(0);
    m.probe(a);
    m.project(100).probe(a);
    expect(m.drain()).toEqual([]);
  });

  it('refits a span at a cue the tape plays as play did, past one cued in the first frame', () => {
    const subjects = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
    const turn = keys<Part, Pose>(500, [
      { at: 0, delta: { x: 10 } },
      { at: 1, delta: { x: 280 } },
    ]);
    const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 50, tape }, stepMs: 4 });
    m.sync(0);
    // Too long for the span, so its fit skips it, staggered so each subject shows it differently.
    const s = m.span({ duration: 600, order: 'together' });
    m.cue({ patch: turn, owner: s, loop: 2, subjects, stagger: (p) => subjects.indexOf(p) * 80 });
    for (let t = 20; t <= 200; t += 20) {
      m.sync(t);
      for (const p of subjects) m.probe(p);
    }
    m.cue({ patch: turn, owner: s });
    const played = subjects.map((p) => m.probe(p).x);
    m.seek(180);
    expect(subjects.map((p) => m.project(200).probe(p).x)).toEqual(played);
  });
});

describe('project back', () => {
  it('keeps callable replacement values in a stateful history snapshot', () => {
    type CallbackPose = { callback?: () => string };
    const callbacks = kit<CallbackPose>({ callback: last() });
    const m = mix<Part, CallbackPose>(callbacks, { history: { ms: 100, every: 0 } });
    const owner = {};
    const callback = () => 'recorded';
    const subject = { id: 'a' };
    m.cue({
      patch: patch<Part, CallbackPose>(
        0,
        (_p, _s, settings) => {
          settings.keep(owner, () => ({ reads: 0 })).reads++;
          return { callback };
        },
        { writes: ['callback'] },
      ),
    });
    m.sync(0);
    expect(m.probe(subject).callback).toBe(callback);
    const frame = m.seq;
    m.sync(20);
    expect(m.project({ frame }).probe(subject).callback).toBe(callback);
  });

  it.each([false, true])(
    'keeps referenced pose values through paging (class %s)',
    async (instance) => {
      class Value {
        read() {
          return 'recorded';
        }
      }
      type Pose = { value?: Value | (() => string); count: number };
      const value = instance ? new Value() : () => 'recorded';
      const K = kit<Pose>({ value: last(), count: sum() });
      const store = memoryStore();
      const m = mix<string, Pose>(K, { history: { ms: 30, every: 0, tape, store } });
      const owner = {};
      m.sync(0);
      m.cue({
        patch: patch<string, Pose>(
          1000,
          (_p, _s, settings) => ({
            count: ++settings.keep(owner, () => ({ reads: 0 })).reads,
            value,
          }),
          { writes: ['count', 'value'] },
        ),
      });
      m.sync(20);
      const frame = m.seq;
      const live = m.probe('a');
      m.sync(25);
      m.drop('a');
      m.sync(100);
      await m.prepare({ frame });
      const restored = m.project({ frame }).probe('a');
      expect(restored.value).toBe(value);
      expect(restored.count).toBe(live.count);
    },
  );

  it('keeps the state-reading signal’s weight when an exact sample pages out', async () => {
    const store = memoryStore();
    const m = mix<string, { x: number }>(kit({ x: sum() }), {
      history: { ms: 30, every: 0, tape, store },
    });
    let samples = 0;
    const owner = {};
    m.sync(0);
    m.cue({
      patch: patch<string, { x: number }, { steps: number }>(
        1000,
        (_phase, _subject, settings) => {
          samples++;
          const kept = settings.keep(owner, () => ({ reads: 0 }));
          return { x: 10 * ++kept.reads };
        },
        {
          writes: ['x'],
          state: () => ({ steps: 0 }),
          step: (state) => {
            state.steps++;
          },
          pack: (state) => state,
          unpack: (state) => state as { steps: number },
        },
      ),
      weight: (_subject, setting) => ((setting.state as { steps: number }).steps === 0 ? 1 : 0.5),
    });
    m.sync(20);
    const frame = m.seq;
    expect(m.probe('a').x).toBe(10);
    m.sync(25);
    expect(m.project({ frame }).probe('a').x).toBe(10);
    m.drop('a');
    m.sync(100);
    await m.prepare({ frame });
    const before = samples;
    expect(m.project({ frame }).probe('a').x).toBe(10);
    expect(samples).toBe(before);
  });

  const callback = () => 'retry';
  const tag = Symbol('tag');
  const cycle = { callback, self: undefined as unknown };
  cycle.self = cycle;
  class Delta {
    count = 1;
  }
  it.each([
    ['class root', new Delta(), (value: unknown) => expect(value).toBeInstanceOf(Delta)],
    [
      'symbol keys',
      { nested: { [tag]: 2 }, array: Object.assign([], { [tag]: 3 }) },
      (value: unknown) => {
        const pose = value as { nested: { [tag]: number }; array: { [tag]: number } };
        expect([pose.nested[tag], pose.array[tag]]).toEqual([2, 3]);
      },
    ],
    [
      'opaque native',
      { value: new WeakMap() },
      (value: unknown) => expect((value as { value: unknown }).value).toBeInstanceOf(WeakMap),
    ],
    [
      'error cause',
      { value: new Error('retry', { cause: callback }) },
      (value: unknown) => expect((value as { value: Error }).value.cause).toBe(callback),
    ],
    ['root cycle', cycle, (value: unknown) => expect((value as typeof cycle).self).toBe(value)],
  ] as const)('archives a sample with %s using the resident copy rules', (_kind, sample, check) => {
    const poses = new ArchivePoses();
    const pose = poses.pack({ sample: sample as unknown as Record<string, unknown> });
    poses.paged({
      mix: '',
      stream: 'snap',
      voice: 1,
      subject: 'a',
      at: 10,
      seq: 2,
      data: { pose },
    });
    const saved = structuredClone(pose);
    const expected = copySample(sample);
    const actual = poses.unpack(saved).sample;
    check(expected);
    check(actual);
    if (_kind === 'class root') expect(actual).toBe(sample);
    if (_kind === 'opaque native' || _kind === 'error cause')
      expect(actual?.value).toBe(sample.value);
    expect(new ArchivePoses().unpack(saved).sample).toBeUndefined();
  });

  it('releases pose references when their row is replaced or cut', () => {
    const poses = new ArchivePoses();
    const old = () => 'old';
    const next = () => 'new';
    const record = { mix: '', stream: 'snap' as const, voice: 1, subject: 'a', at: 10, seq: 2 };
    const first = poses.pack({ sample: { value: old } });
    poses.paged({ ...record, data: { pose: first } });
    expect(poses.unpack(first).sample?.value).toBe(old);

    const second = poses.pack({ base: { value: next, count: 3 } });
    poses.paged({ ...record, data: { pose: second } });
    expect(poses.unpack(first).sample).toBeUndefined();
    expect(poses.unpack(second).base?.value).toBe(next);

    poses.cut(1);
    expect(poses.unpack(second).base).toEqual({ count: 3 });
  });

  it('needs history for a voice that keeps state, and only reaches as far back as it keeps', () => {
    const a = { id: 'a' };
    const without = mix<Part, Pose>(K);
    without.cue({ patch: drift() });
    without.sync(0);
    without.sync(100);
    expect(() => without.project(50)).toThrow(/history/);

    const kept = mix<Part, Pose>(K, { history: { ms: 1000 } });
    kept.cue({ patch: wave });
    kept.sync(0);
    kept.probe(a);
    kept.sync(3000);
    expect(() => kept.project(1000)).toThrow(/older/);
    expect(() => kept.project(2000)).not.toThrow();
  });

  it('reads back to the pose the mix showed, through fades, handle changes and voices that left', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const handles: Record<string, ReturnType<Mix<Part, Pose>['cue']>> = {};
    const scene = (m: Mix<Part, Pose>, t: number) => {
      if (t === 0) {
        handles.wave = m.cue({ patch: wave, fade: { in: 100, out: 150 } });
        handles.drift = m.cue({ patch: drift(), weight: slew(() => 1, { riseMs: 300 }) });
        handles.ramp = m.cue({ patch: ramp, start: 200, loop: 2, fade: { out: 60 } });
      }
      if (t === 240) (handles.wave as { rate: number }).rate = 2;
      if (t === 320) (handles.drift as { weight: number }).weight = 0.5;
      if (t === 400) handles.wave?.fade();
      if (t === 480) handles.drift?.seek(100);
    };
    const frames = every(0, 1200, 16);
    const opts: MixOptions = { history: { ms: 5000, every: 50 }, stepMs: 4 };
    const live = play(scene, frames, a, opts);
    const other = play(scene, frames, b, opts);
    for (const t of frames.slice(0, -1)) {
      expect(live.m.project(t).probe(a)).toEqual(live.poses.get(t));
      expect(other.m.project(t).probe(b)).toEqual(other.poses.get(t));
    }
  });

  it('shows a change made before anything read the frame in that frame, and one made after from the next', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 50 } });
    const h = m.cue({
      patch: patch<Part, Pose>(1000, (p) => ({ x: p * 1000 }), { writes: ['x'] }),
    });
    const poses = new Map<number, number>();
    for (let t = 0; t <= 600; t += 16) {
      m.sync(t);
      if (t === 480) h.seek(100);
      poses.set(t, m.probe(a).x);
      if (t === 528) h.seek(0);
    }
    for (const t of [464, 480, 496, 528, 544]) expect(m.project(t).probe(a).x).toBe(poses.get(t));
  });

  it('gives the same picture on a round trip back and forth', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, every: 100 }, stepMs: 5 });
    m.cue({ patch: drift() });
    m.cue({ patch: wave, fade: { in: 200 } });
    const seen = new Map<number, Pose>();
    for (const t of every(0, 2000, 20)) {
      m.sync(t);
      seen.set(t, { ...m.probe(a) });
    }
    for (const t of [1980, 1000, 1980, 140, 1000, 140])
      expect(m.project(t).probe(a)).toEqual(seen.get(t));
  });

  it('reads a retargeted spring back to where it was before the retarget', () => {
    const a = { id: 'a' };
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    m.cue({ patch: s });
    const seen = new Map<number, number>();
    for (const t of every(0, 800, 16)) {
      m.sync(t);
      if (t === 304) s.to(a, -40);
      seen.set(t, m.probe(a).x);
    }
    for (const t of [96, 288, 320, 640]) {
      expect(m.project(t).probe(a).x).toBe(seen.get(t));
      expect(m.project(t).assess(a).x).toBe('exact');
    }
  });

  it('starts a subject it kept nothing for from its voice start, exact under stepMs', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 1_000_000 }, stepMs: 5 });
    m.cue({ patch: drift() });
    const seen = new Map<number, number>();
    for (const t of every(0, 600, 20)) {
      m.sync(t);
      seen.set(t, m.probe(a).x);
    }
    expect(m.project(300).probe(a).x).toBeCloseTo(seen.get(300) as number, 9);
  });

  it('reads input back from a recording when history keeps inputs, and holds it otherwise', () => {
    const a = { id: 'a' };
    const run = (inputs: boolean) => {
      const knob = level<Part>(0.2);
      const m = mix<Part, Pose>(K, { history: { ms: 5000, inputs } });
      m.cue({ patch: wave, weight: slew(knob, { riseMs: 100, fallMs: 100 }) });
      const seen = new Map<number, number>();
      for (const t of every(0, 1000, 20)) {
        m.sync(t);
        if (t === 200) knob.set(0.9);
        if (t === 600) knob.set(0.4);
        seen.set(t, m.probe(a).x);
      }
      return { m, seen };
    };
    const kept = run(true);
    for (const t of [100, 220, 260, 640, 980]) {
      expect(kept.m.project(t).probe(a).x).toBe(kept.seen.get(t));
      expect(kept.m.project(t).assess(a).x).toBe('exact');
    }
    const lost = run(false);
    expect(lost.m.project(260).assess(a).x).toBe('held');
  });

  it('reads a patch back through the host fields it read then, when history keeps inputs', () => {
    const a = { id: 'a' };
    const run = (inputs: boolean) => {
      const host = { pointer: { x: 0 } };
      const follow = patch<Part, Pose>(
        0,
        (_p, _s, st) => ({ x: (st.host as typeof host).pointer.x }),
        { writes: ['x'], reads: ['pointer'] },
      );
      const m = mix<Part, Pose>(K, { host, history: { ms: 5000, inputs } });
      m.cue({ patch: follow });
      const seen = new Map<number, number>();
      for (const t of every(0, 600, 20)) {
        host.pointer.x = t < 300 ? t / 10 : 30;
        m.sync(t);
        seen.set(t, m.probe(a).x);
      }
      return { m, seen };
    };
    const kept = run(true);
    for (const t of [40, 200, 300, 580]) {
      expect(kept.m.project(t).probe(a).x).toBe(kept.seen.get(t));
      expect(kept.m.project(t).assess(a).x).toBe('exact');
    }
    expect(run(false).m.project(200).assess(a).x).toBe('held');
  });

  it('keeps no more than its horizon', () => {
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 200, every: 20 } });
    const h = m.cue({ patch: drift() });
    for (const t of every(0, 5000, 10)) {
      m.sync(t);
      m.probe(a);
      h.weight = (t % 100) / 100;
      if (t % 500 === 0) m.cue({ patch: wave, loop: false, fade: { out: 0 } });
    }
    const inner = m as unknown as {
      gone: unknown[];
      cued: { log: unknown[] | null; subjects: { get(s: Part): { snaps?: unknown[] } } }[];
    };
    expect(inner.gone.length).toBeLessThanOrEqual(2);
    const voice = inner.cued[0] as (typeof inner.cued)[number];
    expect((voice.log as unknown[]).length).toBeLessThanOrEqual(22);
    expect((voice.subjects.get(a).snaps as unknown[]).length).toBeLessThanOrEqual(12);
  });
});

describe('a read back after a subject came to rest', () => {
  // `a` starts at rest, where `fade({ at: 'rest' })` takes it out at once; `b` keeps the voice on.
  const offset = patch<Part, Pose>(
    400,
    (phase, s) => ({ x: Math.sin(phase * 2 * Math.PI + (s.id === 'a' ? 0 : 1)) * 10 }),
    { writes: ['x'] },
  );
  for (const stateful of [false, true])
    it(`shows it out of a voice faded at rest, as play did${stateful ? ', under a signal' : ''}`, () => {
      const a = { id: 'a' };
      const b = { id: 'b' };
      const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 50 }, stepMs: 4 });
      const shown = new Map<number, number>();
      for (const t of every(0, 400, 16)) {
        m.sync(t);
        if (t === 96)
          m.cue({
            patch: offset,
            weight: stateful ? slew(() => 1, { riseMs: 100 }) : 1,
          }).fade({ at: 'rest', deadline: 1000 });
        m.probe(b);
        shown.set(t, m.probe(a).x);
      }
      for (const [t, x] of shown)
        if (t < 400) expect(m.project(t).probe(a).x, `project(${t})`).toBe(x);
    });
});

it('calls a channel held when a read ahead skips frames a voice fading at rest could leave on', () => {
  const a = { id: 'a' };
  const m = mix<Part, Pose>(K);
  m.cue({ patch: patch<Part, Pose>(400, (p) => ({ x: 1 - p }), { writes: ['x'] }) }).fade({
    at: 'rest',
  });
  m.sync(0);
  m.probe(a);
  expect(m.project(m.now).assess(a).x).toBe('exact');
  expect(m.project(300).assess(a)).toEqual({ x: 'held', gain: 'exact' });
});

describe('a projection retiring a motion voice', () => {
  it('leaves the live patch asking the live voice for its time', () => {
    const run = (project: boolean) => {
      const m = mix<Part, Pose>(K);
      const a = { id: 'a' };
      const s = spring<Part, Pose>('x', { from: 0, to: 10 });
      const h = m.cue({ patch: s, subjects: [a] });
      m.sync(0);
      m.probe(a);
      m.sync(100);
      m.probe(a);
      // A fade that ends inside the projection, so the projection retires its copy of the voice.
      h.fade({ over: 50 });
      if (project) m.project(400).probe(a);
      s.to(a, 30);
      m.sync(116);
      return m.probe(a).x;
    };
    expect(run(true)).toBe(run(false));
  });
});

describe("a read at the mix's own time", () => {
  it('lands nothing, so it shows what a probe does until the next sync', () => {
    for (const lanes of [true, false]) {
      const m = mix<Part, Pose>(K, { lanes });
      const a = { id: 'a' };
      m.sync(0);
      const h = m.cue({ patch: ramp, loop: false });
      m.sync(100);
      m.probe(a);
      // Past its end: the voice leaves at the next sync, and holds its last frame until then.
      h.seek(900);
      const now = m.probe(a).gain;
      expect(now, `lanes ${lanes}`).toBeCloseTo(0.2, 9);
      expect(m.project(m.now).probe(a).gain, `lanes ${lanes}`).toBe(now);
      expect(m.project(m.now + 1).probe(a).gain, `lanes ${lanes}`).toBe(1);
      m.sync(116);
      expect(m.probe(a).gain, `lanes ${lanes}`).toBe(1);
    }
  });
});

describe('a read of a numbered frame', () => {
  it('starts from the copy that frame kept, not a later one at the same mix time', () => {
    const a = { id: 'a' };
    const owner = {};
    /** Holds the mix clock for frames at host times 100, 200 and so on up to `held`, then runs on. */
    const run = (held: number) => {
      const host = { v: 0 };
      const count = patch<Part, Pose>(
        0,
        (_p, _s, st) => {
          const k = st.keep(owner, () => ({ n: 0 }));
          k.n += (st.host as typeof host).v;
          return { x: k.n };
        },
        { writes: ['x'], reads: ['v'] },
      );
      const m = mix<Part, Pose>(K, { host, history: { ms: 5000, every: 0, inputs: true } });
      const h = m.cue({ patch: count });
      m.sync(0);
      m.rate = 0;
      const seqs: number[] = [];
      for (let t = 100; t <= held; t += 100) {
        host.v = t;
        m.sync(t);
        // Read again at the same mix time, so each frame keeps a copy of its own.
        h.seek(0);
        m.probe(a);
        seqs.push(m.seq);
      }
      m.rate = 1;
      m.sync(held + 100);
      m.probe(a);
      return { m, seqs };
    };
    const all = run(300);
    for (const [i, frame] of all.seqs.entries()) {
      const alone = run(100 * (i + 1));
      expect(all.m.project({ frame }).probe(a).x).toBe(alone.m.project({ frame }).probe(a).x);
    }
  });
});

describe('a read back with history', () => {
  it('throws for a time before the first frame, inside the history window', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    m.cue({ patch: wave });
    m.sync(0);
    m.sync(20);
    expect(() => m.project(-10)).toThrow(/older than this mix's history reaches/);
  });
});

describe('a read ahead before the first sync', () => {
  it('stops at a known start on the way, as syncing there would', () => {
    const a = { id: 'a' };
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    const build = () => {
      const m = mix<Part, Pose>(K, { name: 'm' });
      m.cue({ patch: still, start: 96, weight: slew(level<Part>(1), { riseMs: 100, from: 0 }) });
      return m;
    };
    const live = build();
    live.sync(96);
    live.probe(a);
    live.sync(112);
    const want = live.probe(a).x;
    expect(want).toBeGreaterThan(0);
    expect(build().project(112).probe(a).x).toBeCloseTo(want, 9);
  });
});

describe('a read ahead that throws while warming a subject', () => {
  it('reads the stops it did not finish when the subject is asked again', () => {
    const a = { id: 'a' };
    let boom = false;
    const run = (throwing: boolean) => {
      const stepped = patch<Part, Pose, { x: number }>(
        0,
        (_p, _s, st) => {
          if (boom && st.timestamp === 100) {
            boom = false;
            throw new Error('not yet');
          }
          return { x: st.state.x };
        },
        {
          writes: ['x'],
          state: () => ({ x: 0 }),
          step: (s, dt) => {
            s.x += (50 - s.x) * Math.min(1, dt / 200);
          },
        },
      );
      const m = mix<Part, Pose>(K, { name: 'm' });
      m.cue({ patch: stepped });
      m.cue({ patch: wave, start: 100 });
      m.cue({ patch: wave, start: 200 });
      m.sync(0);
      m.probe(a);
      const p = m.project(300);
      boom = throwing;
      if (throwing) expect(() => p.probe(a)).toThrow('not yet');
      return p.probe(a).x;
    };
    expect(run(true)).toBe(run(false));
  });
});

describe('a read back through recorded host fields', () => {
  it('reads a field the host gives through a getter', () => {
    const a = { id: 'a' };
    let x = 1;
    const host = {
      get x() {
        return x;
      },
    };
    const follow = patch<Part, Pose>(0, (_p, _s, st) => ({ x: (st.host as typeof host).x }), {
      writes: ['x'],
      reads: ['x'],
    });
    const m = mix<Part, Pose>(K, { host, history: { ms: 5000, inputs: true } });
    m.cue({ patch: follow });
    m.sync(0);
    expect(m.probe(a).x).toBe(1);
    x = 2;
    m.sync(100);
    m.probe(a);
    expect(m.project(0).probe(a).x).toBe(1);
  });
});

describe('a projection read inside another', () => {
  it('leaves the outer read as it found it', async () => {
    const { reading } = await import('../../../../src/engine/mix/signals/reading.js');
    const a = { id: 'a' };
    const other = mix<Part, Pose>(K, { name: 'other' });
    other.cue({ patch: wave });
    other.sync(0);
    const after: unknown[] = [];
    const nested = patch<Part, Pose>(
      0,
      () => {
        if (!reading.live) {
          other.project(0).probe(a);
          after.push([reading.live, reading.back]);
        }
        return { x: 1 };
      },
      { writes: ['x'] },
    );
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 5000 } });
    m.cue({ patch: nested });
    m.sync(0);
    m.probe(a);
    m.sync(100);
    m.probe(a);
    m.project(0).probe(a);
    expect(after.length).toBeGreaterThan(0);
    for (const e of after)
      expect(e).toEqual([
        false,
        { clock: expect.any(Object), seq: expect.any(Number), strict: true },
      ]);
  });
});

describe('a read ahead past a paused clock', () => {
  it('leaves a voice cued for a later host time waiting, as a seek there does', () => {
    const a = { id: 'a' };
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm' });
    m.sync(0);
    m.sync(100);
    m.rate = 0;
    m.sync(200);
    m.cue({ patch: still, start: 1000 });
    expect(m.project(150).probe(a).x).toBe(m.probe(a).x);
  });
});

describe('a read ahead across a taped rate change', () => {
  it('stops at a start pinned to host time where the new rate puts it', () => {
    const a = { id: 'a' };
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 10_000, tape } });
    m.sync(0);
    m.rate = 2;
    // A weight that rises from where it first meets the subject, so a later first read shows less.
    m.cue({ patch: still, start: 100, weight: slew(level<Part>(1), { riseMs: 100, from: 0 }) });
    const seen = new Map<number, number>();
    for (let u = 10; u <= 200; u += 10) {
      m.sync(u);
      if (u === 20) m.rate = 1;
      seen.set(m.now, m.probe(a).x);
    }
    expect(seen.get(150)).toBeGreaterThan(0);
    m.seek(20);
    expect(m.project(150).probe(a).x).toBeCloseTo(seen.get(150) as number, 9);
  });
});

describe('a read of a numbered frame after a cue in it', () => {
  it('shows a voice cued before the frame was read, and not one cued after', () => {
    const a = { id: 'a' };
    const still = (x: number) => patch<Part, Pose>(10_000, () => ({ x }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 5000 } });
    m.sync(0);
    m.sync(100);
    const frame = m.seq;
    m.cue({ patch: still(1) });
    const shown = m.probe(a).x;
    m.cue({ patch: still(10) });
    m.sync(200);
    expect(shown).toBe(1);
    expect(m.project({ frame }).probe(a).x).toBe(shown);
  });
});

describe('a read of a numbered frame after a fade in it', () => {
  it('shows a voice faded out after the frame was read', () => {
    const a = { id: 'a' };
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 5000 } });
    const h = m.cue({ patch: still });
    m.sync(0);
    m.sync(100);
    const frame = m.seq;
    const shown = m.probe(a).x;
    h.fade({ over: 0 });
    expect(m.project({ frame }).probe(a).x).toBe(shown);
    m.sync(200);
    expect(shown).toBe(1);
    expect(m.project({ frame }).probe(a).x).toBe(shown);
  });
});

describe('a read back to before a subject fade', () => {
  it('leaves out the fade, with reduced motion turned on since', () => {
    const a = { id: 'a' };
    let reduced = false;
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 5000 }, reduce: () => reduced });
    const h = m.cue({ patch: still });
    m.sync(0);
    m.sync(100);
    const frame = m.seq;
    const shown = m.probe(a).x;
    m.sync(200);
    h.fade({ subject: a, over: 1000 });
    m.probe(a);
    reduced = true;
    m.sync(300);
    m.probe(a);
    expect(shown).toBe(1);
    expect(m.project({ frame }).probe(a).x).toBe(shown);
  });
});

describe('assess', () => {
  it('holds only the channels a doubtful voice gave a value', () => {
    const a = { id: 'a' };
    const half = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x', 'gain'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 5000 } });
    m.cue({ patch: half, weight: slew(level<Part>(1), { riseMs: 100, from: 0 }) });
    for (let t = 0; t <= 200; t += 20) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.project(100).assess(a)).toEqual({ x: 'held', gain: 'exact' });
  });
});

describe('assess under maxDt', () => {
  it('reports a fixed-step voice read back across a capped gap as stepped', () => {
    const a = { id: 'a' };
    const count = patch<Part, Pose, { n: number }>(0, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s) => {
        s.n++;
      },
    });
    const m = mix<Part, Pose>(K, {
      name: 'm',
      stepMs: 10,
      maxDt: 20,
      history: { ms: 5000, every: 200 },
    });
    m.cue({ patch: count });
    for (let t = 0; t <= 300; t += 10) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.project(100).assess(a).x).toBe('stepped');
  });
});

describe('a read ahead through a frame read between its calls', () => {
  it('reads the frame before the calls made after its read', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const still = patch<Part, Pose>(10_000, () => ({ x: 1 }), { writes: ['x'] });
    // At rest where it starts, so a fade at rest read there takes it out.
    const rise = patch<Part, Pose>(1000, (p) => ({ x: 10 * p }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { name: 'm', history: { ms: 10_000, tape } });
    const seen = new Map<number, number>();
    for (let t = 0; t <= 400; t += 20) {
      m.sync(t);
      if (t === 200) {
        m.cue({ patch: still, subjects: [b] });
        m.probe(a);
        m.cue({ patch: rise, subjects: [a] }).fade({ at: 'rest' });
        // Not read again this frame, so the voice first meets its subject next frame.
        continue;
      }
      seen.set(t, m.probe(a).x);
    }
    expect(seen.get(300)).toBeGreaterThan(0);
    m.seek(100);
    expect(m.project(300).probe(a).x).toBeCloseTo(seen.get(300) as number, 9);
  });
});

it('preserves the initial read of a frame after replaying its late cues', () => {
  const a = { id: 'a' };
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
  m.cue({ patch: wave });
  m.sync(0);
  m.sync(100);
  const first = m.probe(a).x;
  const still = patch<Part, Pose>(10_000, () => ({ x: 42 }), { writes: ['x'] });
  m.cue({ patch: still, subjects: [a] });
  m.sync(200);
  m.seek(50);
  m.seek(200);
  expect(m.project(100).probe(a).x).toBeCloseTo(first);
  expect(m.probe(a).x).toBeGreaterThan(first);
});

it('reads each numbered input at a paused mix time', () => {
  const subject = { id: 'paused' };
  const input = level<Part>(0.2);
  const m = mix<Part, Pose>(K, { history: { ms: 500, inputs: true } });
  m.cue({ patch: patch(1000, () => ({ x: 10 }), { writes: ['x'] }), weight: input });
  m.sync(0);
  m.rate = 0;
  m.sync(10);
  const first = m.seq;
  expect(m.probe(subject).x).toBe(2);
  input.set(0.8);
  m.sync(20);
  expect(m.probe(subject).x).toBe(8);
  expect(m.project({ frame: first }).probe(subject).x).toBe(2);
});

it('records changed dates, maps, signed zero, and prototype-named host fields', () => {
  const host = { date: new Date(1), map: new Map([['x', 2]]), zero: -0, constructor: 3 };
  const m = mix<Part, Pose, typeof host>(K, { host, history: { ms: 500, inputs: true } });
  m.cue({
    patch: patch<Part, Pose, unknown, typeof host>(
      1000,
      (_phase, _subject, { host }) => ({
        x:
          host.date.getTime() * 1000 +
          (host.map.get('x') ?? 0) * 100 +
          (Object.is(host.zero, -0) ? 10 : 0) +
          host.constructor,
      }),
      { writes: ['x'], reads: ['date', 'map', 'zero', 'constructor'] },
    ),
  });
  const subject = { id: 'host' };
  const record = (at: number): number => {
    m.sync(at);
    return m.probe(subject).x;
  };
  expect(record(0)).toBe(1213);
  host.date = new Date(4);
  expect(record(10)).toBe(4213);
  host.map.set('x', 5);
  expect(record(20)).toBe(4513);
  host.zero = 0;
  expect(record(30)).toBe(4503);
  host.constructor = 6;
  expect(record(40)).toBe(4506);
  record(50);
  expect([0, 10, 20, 30, 40].map((at) => m.project(at).probe(subject).x)).toEqual([
    1213, 4213, 4513, 4503, 4506,
  ]);
});

it('lets go of paused host, band, and control records with their frames', () => {
  type Discrete = { key?: string };
  const host = { key: 'start' };
  const m = mix<Part, Discrete, typeof host>(kit<Discrete>({ key: last() }), {
    host,
    history: { ms: 40, inputs: true },
  });
  const voice = m.cue({
    patch: patch<Part, Discrete, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({ key: setting.host.key }),
      { writes: ['key'], reads: ['key'] },
    ),
  });
  m.sync(0);
  m.rate = 0;
  const subject = { id: 'paused' };
  for (let frame = 1; frame <= 500; frame++) {
    host.key = String(frame);
    m.sync(frame);
    voice.weight = frame % 2;
    m.probe(subject);
  }
  const raw = m as Mixer<Part, Discrete>;
  const live = raw.cued[0];
  expect(raw.hostLog.length).toBeLessThan(100);
  expect(live?.log?.length).toBeLessThan(100);
  expect(live?.subjects.get(subject)?.bandLog?.length).toBeLessThan(100);
});

it('keeps a sleeping cue’s initial controls on the live clock', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000 } }) as Mixer<Part, Pose>;
  m.sync(0);
  expect(m.inert).toBe(true);
  m.cue({ patch: wave });
  const first = m.cued[0]?.first;
  expect(first).not.toBeNull();
  const before = { ...first };
  m.project(100).probe({ id: 'a' });
  expect(first).toEqual(before);
});

it('samples reduced motion for a read back without waiting for a live sync', () => {
  const a = { id: 'a' };
  let reduce = false;
  const m = mix<Part, Pose>(K, {
    history: { ms: 1000 },
    reduce: () => reduce,
  });
  m.cue({ patch: patch(1000, () => ({ x: 10 }), { writes: ['x'] }), fade: { in: 200 } });
  m.sync(0);
  m.sync(100);
  const frame = m.seq;
  expect(m.probe(a).x).toBe(5);
  m.sync(200);
  reduce = true;
  expect(m.project({ frame }).probe(a).x).toBe(10);
});

it('requires history to read past a live input weight', () => {
  const a = { id: 'a' };
  const weight = level<Part>(0.25);
  const m = mix<Part, Pose>(K);
  m.cue({ patch: patch(1000, () => ({ x: 8 }), { writes: ['x'] }), weight });
  m.sync(0);
  m.sync(100);
  expect(m.probe(a).x).toBe(2);
  weight.set(0.75);
  m.sync(200);
  expect(() => m.project(100)).toThrow('its weight reads live input');
});

it('requires history to read back with a patch that reads host fields', () => {
  const a = { id: 'a' };
  const host = { value: 2 };
  const m = mix<Part, Pose, typeof host>(K, { host });
  m.cue({
    patch: patch<Part, Pose, void, typeof host>(
      1000,
      (_p, _a, setting) => ({ x: setting.host.value }),
      { writes: ['x'], reads: ['value'] },
    ),
  });
  m.sync(0);
  m.sync(100);
  expect(m.probe(a).x).toBe(2);
  host.value = 6;
  m.sync(200);
  expect(() => m.project(100)).toThrow('its patch reads host fields');
});

it.each([undefined, 'selected'])('omits doubt from a band-gated channel for role %s', (role) => {
  const a = { id: 'a' };
  const m = mix<Part, { x: number; key?: string }>(
    kit<{ x: number; key?: string }>({ x: sum(), key: last() }),
    {
      band: { on: 0.6, off: 0.4 },
    },
  );
  m.cue({
    patch: patch(1000, () => ({ key: 'on' }), { writes: ['key'] }),
    weight: level<Part>(0.2),
    role,
  });
  m.sync(0);
  const projection = m.project(100);
  expect(projection.probe(a).key).toBeUndefined();
  expect(projection.assess(a).key).toBe('exact');
});

it('reads a resting fade before a handle seek in a later paused frame', () => {
  const a = { id: 'paused' };
  const b = { id: 'active' };
  const paused = patch<Part, Pose>(
    400,
    (phase, subject) => ({ x: subject === a ? 10 * phase : 1 }),
    { writes: ['x'] },
  );
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  m.sync(100);
  m.rate = 0;
  m.sync(200);
  const h = m.cue({ patch: paused });
  h.fade({ at: 'rest', deadline: 900 });
  expect(m.probe(a).x).toBe(0);
  expect(m.probe(b).x).toBe(1);
  m.sync(300);
  h.seek(100);
  expect(m.probe(a).x).toBe(0);
  m.rate = 1;
  m.sync(350);
  expect(m.now).toBe(150);
  expect(m.probe(a).x).toBe(0);
  m.seek(0);
  const projected = m.project(150);
  expect(projected.probe(b).x).toBe(1);
  expect(projected.probe(a).x).toBe(0);
});

describe('reads a resting fade on each of two mixes before its own late call in a paused frame', () => {
  const paused = patch<Part, Pose>(
    400,
    (phase, subject) => ({ x: subject.id === 'resting' ? 10 * phase : 1 }),
    { writes: ['x'] },
  );
  const resting = { id: 'resting' };
  const active = { id: 'active' };
  // The calls of the paused frame: `seek` a handle seek, `touch` a cue that adds nothing.
  const orders: [string, string[]][] = [
    ['one after the other', ['read 0', 'read 1', 'seek 0', 'seek 1']],
    ['the other first', ['read 0', 'read 1', 'seek 1', 'seek 0']],
    ['an early call opening the frame', ['touch 1', 'read 0', 'read 1', 'seek 0', 'seek 1']],
    ['an early call between late ones', ['read 0', 'seek 0', 'touch 1', 'read 1', 'seek 1']],
    [
      'an early call after a stop for the other',
      ['touch 1', 'read 0', 'seek 0', 'touch 1', 'read 1', 'seek 1'],
    ],
  ];
  it.each(orders)('%s', (_name, calls) => {
    const t = transport({ history: { ms: 1000, tape } });
    const mixes = [0, 1].map((i) => mix<Part, Pose>(K, { transport: t, name: `m${i}` }));
    t.sync(0);
    t.sync(100);
    t.rate = 0;
    t.sync(200);
    // Cued once the frame is read, so the first read of the fade is in the next.
    for (const m of mixes) m.probe(active);
    const handles = mixes.map((m) => m.cue({ patch: paused }));
    for (const h of handles) h.fade({ at: 'rest', deadline: 900 });
    t.sync(300);
    for (const call of calls) {
      const [what, i] = call.split(' ') as [string, string];
      const m = mixes[Number(i)] as Mix<Part, Pose>;
      if (what === 'read') expect([m.probe(resting).x, m.probe(active).x]).toEqual([0, 1]);
      else if (what === 'seek') handles[Number(i)]?.seek(100);
      else m.cue({ patch: patch(10, () => ({ x: 0 }), { writes: ['x'] }), subjects: [active] });
    }
    t.rate = 1;
    t.sync(350);
    const read = (ms: { probe(s: Part): Pose }[]) =>
      ms.map((m) => [m.probe(resting).x, m.probe(active).x]);
    const live = read(mixes);
    t.seek(0);
    const ahead = t.project(150);
    expect(read(mixes.map((m) => ahead.of(m)))).toEqual(live);
    expect(live).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it.each([false, true])(
    'does not retire a resting fade in an unread frame (sibling late call %s)',
    (late) => {
      const t = transport({ history: { ms: 1000, tape } });
      const a = mix<Part, Pose>(K, { transport: t, name: 'a' });
      const b = mix<Part, Pose>(K, { transport: t, name: 'b' });
      t.sync(0);
      t.sync(100);
      t.rate = 0;
      t.sync(200);
      a.probe(active);
      b.probe(active);
      const left = a.cue({ patch: paused });
      const right = b.cue({ patch: paused });
      left.fade({ at: 'rest', deadline: 900 });
      right.fade({ at: 'rest', deadline: 900 });
      t.sync(300);
      b.cue({ patch: patch(10, () => ({ x: 0 }), { writes: ['x'] }), subjects: [active] });
      if (late) {
        expect(a.probe(resting).x).toBe(0);
        left.seek(100);
      }
      t.sync(400);
      right.seek(100);
      t.rate = 1;
      t.sync(450);
      const shown = b.probe(resting).x;
      expect(shown).toBeGreaterThan(0);
      t.seek(0);
      expect(t.project(150).of(b).probe(resting).x).toBe(shown);
    },
  );
});

it('reads ahead inside the callback for a taped frame', () => {
  const a = { id: 'nested' };
  let asking = false;
  let nested: number | undefined;
  const m = mix<Part, Pose>(K, {
    history: { ms: 1000, tape },
    reduce: () => {
      if (asking) {
        asking = false;
        nested = m.project(250).probe(a).x;
      }
      return false;
    },
  });
  m.sync(0);
  m.sync(100);
  m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  m.sync(200);
  m.seek(0);
  asking = true;
  expect(m.project(200).probe(a).x).toBe(1);
  expect(nested).toBe(0);
});

it('carries a role switched on at a mark into the next read-ahead stage', () => {
  const a = { id: 'role' };
  const m = mix<Part, { key?: string }>(kit<{ key?: string }>({ key: last() }), {
    band: { on: 0.6, off: 0.4 },
  });
  m.sync(0);
  m.cue({
    patch: patch(1000, () => ({ key: 'on' }), { writes: ['key'] }),
    weight: (_subject, setting) => (setting.timestamp === 100 ? 0.8 : 0.5),
    role: 'selected',
  });
  m.announce('on', { at: 100 });
  expect(m.probe(a).key).toBeUndefined();
  expect(m.project(200).probe(a).key).toBe('on');
  m.sync(100);
  expect(m.probe(a).key).toBe('on');
  m.sync(200);
  expect(m.probe(a).key).toBe('on');
});

it('counts a projected follower step from the last wake after sleep', () => {
  const a = { id: 'sleeper' };
  const input = level<Part>(0);
  const m = mix<Part, Pose>(K);
  m.sync(0);
  m.cue({
    patch: patch(100, () => ({ x: 10 }), { writes: ['x'] }),
    weight: slew(input, { riseMs: 1000 }),
    freeze: 'after',
  });
  m.sync(200);
  expect(m.probe(a).x).toBe(0);
  expect(m.inert).toBe(true);
  input.set(1);
  m.sync(60_000);
  m.announce('after wake', { at: 60_008 });
  const projected = m.project(60_016).probe(a).x;
  m.sync(60_016);
  expect(projected).toBeCloseTo(m.probe(a).x);
  expect(projected).toBeCloseTo(0.16);
});

it('starts an upcoming from-current cue from the previous projected stop', () => {
  const m = mix<Part, { x?: number }>(kit<{ x?: number }>({ x: last() }));
  m.sync(0);
  m.cue({ patch: patch(1000, (phase) => ({ x: phase * 10 }), { writes: ['x'] }) });
  m.cue({
    patch: keys(100, [{ at: 1, delta: { x: 10 } }]),
    from: 'current',
    start: 200,
  });
  m.announce('mid', { at: 100 });
  expect(m.probe(a).x).toBe(0);
  const projected = m.project(200).probe(a).x;
  m.sync(100);
  expect(m.probe(a).x).toBe(1);
  m.sync(200);
  expect(m.probe(a).x).toBe(1);
  expect(projected).toBe(1);
});

it('takes a replayed from-current cue’s base from the live probe history', () => {
  const a = { id: 'sampled' };
  const m = mix<Part, { x?: number }>(kit<{ x?: number }>({ x: last() }), {
    history: { ms: 1000, tape },
  });
  m.sync(0);
  m.cue({
    patch: patch(1000, (phase) => ({ x: phase * 10 }), { writes: ['x'] }),
    weight: () => 1,
  });
  m.announce('stage', { at: 150 });
  m.sync(100);
  expect(m.probe(a).x).toBe(1);
  m.sync(200);
  m.cue({ patch: keys(100, [{ at: 1, delta: { x: 10 } }]), from: 'current' });
  m.sync(225);
  const shown = m.probe(a).x;
  m.seek(100);
  expect(m.probe(a).x).toBe(1);
  expect(shown).toBe(1);
  expect(m.project(225).probe(a).x).toBeCloseTo(shown as number);
});

const a = { id: 'projection subject' };

it('assesses a child with a replayed owner input as exact', () => {
  const weight = level<Part>(0.25);
  const m = mix<Part, Pose>(K, { history: { ms: 1000, inputs: true } });
  const owner = m.owns({ weight });
  m.cue({ owner, patch: patch(1000, () => ({ x: 8 }), { writes: ['x'] }) });
  m.sync(0);
  expect(m.probe(a).x).toBe(2);
  const frame = m.seq;
  weight.set(0.75);
  m.sync(100);
  expect(m.probe(a).x).toBe(6);
  const past = m.project({ frame });
  expect(past.probe(a).x).toBe(2);
  expect(past.assess(a).x).toBe('exact');
});

it('samples a sampler’s kept state at a known mark on the way to the projection', () => {
  const owner = {};
  const m = mix<Part, Pose>(K);
  m.cue({
    patch: patch<Part, Pose>(
      0,
      (_phase, _subject, setting) => ({ x: ++setting.keep(owner, () => ({ n: 0 })).n }),
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  m.announce('mid', { at: 100 });
  const projected = m.project(200).probe(a).x;
  m.sync(100);
  expect(m.probe(a).x).toBe(2);
  m.sync(200);
  expect(m.probe(a).x).toBe(3);
  expect(projected).toBe(3);
});

it('uses a stateless voice’s last projected read for the next signal dt', () => {
  const m = mix<Part, Pose>(K);
  m.cue({
    patch: patch(0, () => ({ x: 10 }), { writes: ['x'] }),
    weight: (_subject, setting) => Math.min(1, setting.dt / 200),
  });
  m.sync(0);
  m.probe(a);
  m.announce('mid', { at: 100 });
  const projected = m.project(200).probe(a).x;
  m.sync(100);
  m.probe(a);
  m.sync(200);
  expect(m.probe(a).x).toBe(5);
  expect(projected).toBe(5);
});

it('does not sample across a formerly attached mix’s announcement', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const leaving = mix<Part, Pose>(K, { transport: t });
  const kept = mix<Part, Pose>(K, { transport: t });
  t.sync(0);
  leaving.announce('mid', { at: 100, score: 'shared' });
  kept.cue({
    patch: patch<Part, Pose, { sum: number }>(0, (_phase, _s, st) => ({ x: st.state.sum }), {
      writes: ['x'],
      state: () => ({ sum: 0 }),
      step: (state, dt) => {
        state.sum += dt * dt;
      },
    }),
  });
  expect(kept.probe(a).x).toBe(0);
  t.drop(leaving);
  expect(t.marks(0, 200).some((mark) => mark.name === 'mid')).toBe(false);
  expect(t.project(200).of(kept).probe(a).x).toBe(40_000);
});

it('replays a cue anchored after an earlier announcement retained by history', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const first = m.seq;
  m.sync(100);
  m.announce('go');
  m.sync(200);
  m.cue({
    patch: patch(0, () => ({ x: 3 }), { writes: ['x'] }),
    anchor: { start: { after: 'go' } },
  });
  expect(m.probe(a).x).toBe(3);
  m.seek({ frame: first });
  expect(m.project(250).probe(a).x).toBe(3);
});

it('assesses a saved sampler output as exact without the host field it already read', () => {
  const owner = {};
  const host = { value: 10 };
  const m = mix<Part, Pose, typeof host>(K, { host, history: { ms: 1000, every: 0 } });
  m.cue({
    patch: patch<Part, Pose, void, typeof host>(
      0,
      (_phase, _subject, st) => ({ x: ++st.keep(owner, () => ({ n: 0 })).n + st.host.value }),
      { reads: ['value'], writes: ['x'] },
    ),
  });
  m.sync(0);
  const frame = m.seq;
  expect(m.probe(a).x).toBe(11);
  m.sync(100);
  host.value = 20;
  const projection = m.project({ frame });
  expect(projection.probe(a).x).toBe(11);
  expect(projection.assess(a).x).toBe('exact');
});

it('reads the result a kept-state sampler emitted in the saved frame', () => {
  const owner = {};
  const m = mix<Part, Pose>(K, { history: { ms: 1000, every: 0 } });
  m.cue({
    patch: patch<Part, Pose>(
      0,
      (_phase, _subject, st) => ({ x: ++st.keep(owner, () => ({ n: 0 })).n }),
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const first = m.seq;
  const seen = m.probe(a).x;
  expect(seen).toBe(1);
  expect(m.project(m.now).probe(a).x).toBe(seen);
  m.sync(100);
  expect(m.probe(a).x).toBe(2);
  expect(m.project({ frame: first }).probe(a).x).toBe(seen);
});

it('leaves a pinned start waiting after replaying a taped pause', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const before = m.seq;
  m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }), start: 200 });
  m.sync(100);
  m.rate = 0;
  m.sync(150);
  m.seek({ frame: before });
  const projected = m.project(300).probe(a).x;
  m.seek(300);
  expect(m.probe(a).x).toBe(0);
  expect(projected).toBe(0);
});

it('samples rest before a frame’s first taped call when that call was late', () => {
  const b = { id: 'never rests' };
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  m.sync(0);
  const h = m.cue({
    patch: patch<Part, Pose>(
      400,
      (_phase, subject, st) => ({ x: subject === a && st.elapsed === 100 ? 0 : 10 }),
      { writes: ['x'] },
    ),
  });
  h.fade({ at: 'rest' });
  m.sync(20);
  expect(m.probe(a).x).toBe(10);
  expect(m.probe(b).x).toBe(10);
  const before = m.seq;
  m.sync(100);
  expect(m.probe(a).x).toBe(0);
  expect(m.probe(b).x).toBe(10);
  h.seek(200, { state: 'keep' });
  m.sync(150);
  expect(m.probe(a).x).toBe(0);
  m.seek({ frame: before });
  const projected = m.project(150);
  expect(projected.probe(b).x).toBe(10);
  expect(projected.probe(a).x).toBe(0);
});

it('reports stepped when declared host inputs change during fixed-step reconstruction', () => {
  const host = { amount: 1, unrelated: 1 };
  const m = mix<Part, Pose, typeof host>(K, {
    host,
    history: { ms: 1000, every: 200, inputs: true },
  });
  m.cue({
    patch: patch<Part, Pose, { total: number }, typeof host>(
      0,
      (_phase, _subject, st) => ({ x: st.state.total }),
      {
        writes: ['x'],
        reads: ['amount'],
        state: () => ({ total: 0 }),
        step: (state, _dt, _subject, setting) => {
          state.total += setting.host.amount;
        },
      },
    ),
    stepMs: 10,
  });
  for (const t of [0, 10, 20, 30, 40, 50]) {
    host.amount = t >= 30 ? 2 : 1;
    m.sync(t);
    const x = m.probe(a).x;
    if (t === 40) expect(x).toBe(6);
  }
  expect(m.project(20).assess(a).x).toBe('exact');
  expect(m.project(40).assess(a).x).toBe('stepped');
});

it('replays aliases between host fields and records when they split', () => {
  const selected = { id: 'same' };
  const host = { current: selected, selected };
  const m = mix<Part, Pose, typeof host>(K, { host, history: { ms: 100, inputs: true } });
  m.cue({
    patch: patch<Part, Pose, unknown, typeof host>(
      1000,
      (_phase, _subject, setting) => ({
        x: setting.host.current === setting.host.selected ? 1 : 2,
      }),
      { writes: ['x'], reads: ['current', 'selected'] },
    ),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(1);
  host.selected = { ...selected };
  m.sync(10);
  expect(m.probe(a).x).toBe(2);
  m.sync(20);
  expect(m.project(0).probe(a).x).toBe(1);
  expect(m.project(10).probe(a).x).toBe(2);
});

it('keeps the weight seen before the oldest retained paused frame’s late write', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 40 } }) as Mixer<Part, Pose>;
  const h = m.cue({ patch: patch(1000, () => ({ x: 10 }), { writes: ['x'] }) });
  m.sync(0);
  m.rate = 0;
  const seen = new Map<number, number>();
  for (let stamp = 1; stamp <= 150; ++stamp) {
    m.sync(stamp);
    seen.set(m.seq, m.probe(a).x);
    h.weight = 0.1 + (stamp % 3) * 0.3;
  }
  const first = m.transport.frames.firstAt(m.now);
  expect(first?.seq).toBeGreaterThan(10);
  const frame = first?.seq as number;
  expect(m.project({ frame }).probe(a).x).toBe(seen.get(frame));
});

it('bounds every-frame snapshots while the mix is paused', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 40, every: 0 } }) as Mixer<Part, Pose>;
  const h = m.cue({ patch: drift() });
  m.sync(0);
  m.rate = 0;
  for (let stamp = 1; stamp <= 500; ++stamp) {
    m.sync(stamp);
    h.seek(stamp);
    m.probe(a);
  }
  const snaps = m.cued[0]?.subjects.get(a)?.snaps;
  expect(snaps?.length).toBeGreaterThan(1);
  expect(snaps?.length).toBeLessThan(100);
});

it('keeps a subject fade in an earlier projection after the live fade ends', () => {
  const m = mix<Part, Pose>(K);
  const subject = { id: 'fading' };
  m.sync(0);
  const h = m.cue({ patch: patch<Part, Pose>(Infinity, () => ({ x: 10 }), { writes: ['x'] }) });
  m.probe(subject);
  h.fade({ subject, over: 100 });
  const midway = m.project(50);
  expect(m.project(50).probe(subject).x).toBeCloseTo(5);
  m.sync(150);
  expect(m.probe(subject).x).toBe(0);
  expect(midway.probe(subject).x).toBeCloseTo(5);
  expect(m.project(50).probe(subject).x).toBeCloseTo(5);
});

it('counts only children adopted by the projected frame', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  m.cue({ owner, patch: wave, loop: false });
  m.sync(20);
  const frame = m.seq;
  m.probe({ id: 'a' });
  m.cue({ owner, patch: wave, loop: false });
  m.sync(50);
  projectAll(m.transport, { frame }, undefined, undefined, undefined, undefined, (copies) => {
    const copy = copies.get(m as never) as unknown as Mixer<Part, Pose>;
    const holding = copy.cued.find((voice) => voice.id === owner.id)?.holding;
    expect(holding?.children).toHaveLength(1);
    expect(holding?.kids).toBe(1);
  });
});

it('keeps an owner’s coast in the frame before a same-frame child cut', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = m.owns({});
  const child = m.cue({ owner, patch: wave, loop: false });
  m.cue({ owner, patch: wave, loop: false });
  m.sync(20);
  const frame = m.seq;
  m.probe({ id: 'a' });
  child.fade({ over: 0 });
  m.sync(50);
  projectAll(m.transport, { frame }, undefined, undefined, undefined, undefined, (copies) => {
    const copy = copies.get(m as never) as unknown as Mixer<Part, Pose>;
    const group = copy.cued.find((voice) => voice.id === owner.id);
    expect(group?.holding?.children).toHaveLength(2);
    expect(group && markOf(copy, group, 'coast')).toBe(400);
  });
});

it('replays a scored owner’s coast into a follower’s projected start', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const subject = { id: 'follower' };
  const blank = (ms: number) => patch<Part, Pose>(ms, () => ({ x: 0 }), { writes: ['x'] });
  m.sync(0);
  m.cue({ patch: blank(100), loop: false, score: 'scene', tags: ['lead'] });
  const owner = m.owns({ score: 'scene', tags: ['lead'] });
  m.cue({ patch: blank(200), owner, loop: false });
  m.sync(100);
  m.sync(200);
  m.sync(250);
  m.cue({
    patch: patch<Part, Pose>(Infinity, () => ({ x: 10 }), { writes: ['x'] }),
    anchor: {
      start: { of: { score: 'scene', tag: 'lead', resolver: 'latest' }, mark: 'coast', by: 300 },
    },
  });
  m.sync(450);
  expect(m.probe(subject).x).toBe(0);
  m.sync(500);
  expect(m.probe(subject).x).toBe(10);
  m.seek(50);
  expect(m.project(450).probe(subject).x).toBe(0);
  expect(m.project(500).probe(subject).x).toBe(10);
});

it('projects a detached mix at the same pose as its last probe without history', () => {
  const t = transport();
  const m = mix<Part, Pose>(K, { transport: t });
  const a = { id: 'a' };
  t.sync(0);
  m.cue({ patch: wave });
  t.sync(50);
  t.drop(m);
  t.sync(100);
  expect(m.project(m.now).probe(a)).toEqual(m.probe(a));
  expect(m.probe(a).x).toBeGreaterThan(0);
});

describe('a child its owner is sought into after the frame was read', () => {
  // The child waits showing the frame it was sought to, 40, until its owner reaches 500.
  const scene = (): { m: Mixer<Part, Pose>; child: Handle<Part>; owner: OwnerHandle<Part> } => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } }) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({});
    const child = m.cue({
      patch: patch<Part, Pose>(1000, (p) => ({ x: 10 + 100 * p }), { writes: ['x'] }),
      owner,
      start: 500,
      seek: 300,
      freeze: 'before',
    });
    m.sync(100);
    return { m, child, owner };
  };
  const a = { id: 'a' };

  it('reads back still waiting, as that frame showed it', () => {
    const { m, owner } = scene();
    expect(m.probe(a).x).toBe(40);
    owner.seek(600);
    m.sync(200);
    expect(m.project(100).probe(a).x).toBe(40);
  });

  it('reads back at the weight that frame showed, whatever was written around the seek', () => {
    const { m, child, owner } = scene();
    expect(m.probe(a).x).toBe(40);
    child.weight = 0.5;
    owner.seek(600);
    child.weight = 0.4;
    child.weight = 0.3;
    const log = m.cued.find((v) => v.handle === child)?.log ?? [];
    const late = log.filter((e) => e.seq === m.seq);
    expect(late).toHaveLength(1);
    expect(late.every((e) => !e.sync)).toBe(true);
    m.sync(200);
    expect(m.project(100).probe(a).x).toBe(40);
  });

  it('reads back started where the seek came before the read', () => {
    const { m, owner } = scene();
    owner.seek(600);
    const shown = m.probe(a).x;
    expect(shown).not.toBe(40);
    m.sync(200);
    expect(m.project(100).probe(a).x).toBe(shown);
  });
});

describe('a stateful child stepped where its owner moves it', () => {
  // Counts the ms it has stepped, so a projection that steps it differently reads differently.
  const counter = (ms: number) =>
    patch<Part, Pose, { n: number }>(ms, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s, dt) => {
        s.n += dt;
      },
    });
  const a = { id: 'a' };
  const options = { history: { ms: 100_000, every: 100, tape } };

  /** Plays to `until` in 20 ms frames, calling `at[frame]` after that frame's probe. */
  const run = (m: Mix<Part, Pose>, until: number, at: Record<number, () => void>) => {
    const seen: number[] = [];
    for (let t = 0; t <= until; t += 20) {
      m.sync(t);
      seen.push(m.probe(a).x);
      at[t]?.();
    }
    return seen;
  };
  /** Every frame from the second on reads back as it played. */
  const readsBack = (m: Mix<Part, Pose>, seen: number[]) => {
    for (let i = 1; i < seen.length; i++)
      expect(m.project(i * 20).probe(a).x).toBeCloseTo(seen[i] as number, 9);
  };
  const held = (seen: number[], from: number, n: number) => {
    for (const x of seen.slice(from)) expect(x).toBeCloseTo(n, 9);
  };

  it('steps a child a copy holds waiting to where it ran back past its start', () => {
    const m = mix<Part, Pose>(K, options);
    m.sync(0);
    const span = m.span({ duration: 2000, name: 'span' });
    m.cue({ patch: counter(60), owner: span, earliest: 400, freeze: 'before', name: 'child' });
    // The span reaches the child's start at 110 and turns back past it at 130.
    const seen = run(m, 180, { 60: () => span.seek(350), 120: () => (span.rate = -1) });
    held(seen, 7, 20);
    readsBack(m, seen);
  });

  it('holds a child sought past its end at the state its seek rebuilt', () => {
    const m = mix<Part, Pose>(K, options);
    m.sync(0);
    const owner = m.owns({ name: 'owner' });
    const child = m.cue({ patch: counter(60), owner, start: 400, freeze: 'both', name: 'child' });
    const seen = run(m, 500, { 320: () => (owner.rate = 2), 440: () => child.seek(700) });
    // Rebuilt at 440, it steps its 60 ms to its end, and no further: it reached its end at 390
    // on the clock before the seek, which counts nothing toward the record the seek made.
    held(seen, 23, 60);
    readsBack(m, seen);
  });

  it('reads back a child running back from its end under an owner turned back', () => {
    const m = mix<Part, Pose>(K, options);
    m.sync(0);
    const owner = m.owns({ name: 'owner' });
    const child = m.cue({ patch: counter(60), owner, start: 400, freeze: 'both', name: 'child' });
    // It plays its 60 ms from 400 to 460 running back, then holds its first frame; the owner
    // turned back at 520 takes it no nearer its start until 580.
    const seen = run(m, 560, { 80: () => (child.rate = -1), 520: () => (owner.rate = -1) });
    held(seen, 23, 60);
    readsBack(m, seen);
  });

  // Play holds 400 from 340; `project` reads 300 at 360. docs/TODO.md has it.
  it.fails('steps a child rebuilt at its end no further once its owner runs back past the seek', () => {
    const m = mix<Part, Pose>(K, options);
    m.sync(0);
    const owner = m.owns({ name: 'owner', start: 60, freeze: 'both' });
    const child = m.cue({
      patch: counter(300),
      owner,
      freeze: 'after',
      stagger: () => 50,
      name: 'child',
    });
    // The child is sought past its end as its owner, reading 410, starts to turn back. The owner is
    // below that by 360: the child runs on its clock from before the seek again.
    const seen = run(m, 380, {
      120: () => owner.seek(0),
      180: () => owner.seek(350),
      240: () => {
        child.seek(350);
        owner.ramp(-1, 100);
      },
    });
    // Rebuilt, it steps its whole run once, to the end that run reaches, and holds there.
    expect(seen[17]).toBeGreaterThan(300);
    held(seen, 17, seen[17] as number);
    readsBack(m, seen);
  });

  it('reads back a child sought past its end while its owner runs back', () => {
    const m = mix<Part, Pose>(K, options);
    m.sync(0);
    const owner = m.owns({ name: 'owner', start: 60, freeze: 'both' });
    const child = m.cue({
      patch: counter(300),
      owner,
      freeze: 'after',
      stagger: () => 50,
      name: 'child',
    });
    const seen = run(m, 380, {
      120: () => owner.seek(0),
      180: () => owner.seek(350),
      240: () => owner.ramp(-1, 100),
      320: () => child.seek(350),
    });
    // It holds the seek, and counts from it as it runs back.
    expect(seen.slice(17)).toEqual([20, 40, 60]);
    readsBack(m, seen);
  });
});

it('samples each stop of a read ahead by the grid set by then', () => {
  const a = { id: 'a' };
  let stepped: number[] = [];
  const steps = patch<Part, Pose, { t: number }>(0, (_p, _s, { state }) => ({ x: state.t }), {
    writes: ['x'],
    state: () => ({ t: 0 }),
    step: (state, dt) => {
      state.t += dt;
      stepped.push(state.t);
    },
  });
  const t = transport({ grid: 10, history: { ms: 10_000, tape } });
  const m = mix<Part, Pose>(K, { transport: t });
  m.cue({ patch: steps });
  t.sync(0);
  m.probe(a);
  t.sync(10);
  m.probe(a);
  t.sync(25);
  m.touch(a);
  m.probe(a);
  expect(stepped).toEqual([10, 20]);
  // A grid set once the frame was read, whose cells start at 25.
  t.grid = 5;
  t.sync(40);
  m.probe(a);
  t.seek(10);
  m.probe(a);
  stepped = [];
  expect(t.project(40).of(m).probe(a).x).toBe(40);
  expect(stepped[0]).toBe(20);
});

describe('a projection across a cue a seek parked', () => {
  it('gives its voice the stagger answers the live mix gave, over a drop and a second meeting', () => {
    let setting = 50;
    let asked = 0;
    const m = mix<string, { x: number }>(kit<{ x: number }>({ x: sum() }), {
      history: { ms: 5000, every: 50, tape },
    });
    m.sync(0);
    m.sync(100);
    m.cue({
      patch: patch<string, { x: number }>(1000, (u) => ({ x: 1 + u }), { writes: ['x'] }),
      stagger: () => {
        asked++;
        return setting;
      },
    });
    // Another call to stop at on the way.
    m.probe('a');
    m.sync(200);
    m.cue({ patch: patch<string, { x: number }>(0, () => ({ x: 0 }), { writes: ['x'] }) });
    m.sync(300);
    m.drop('a');
    setting = 80;
    const times = [120, 160, 250, 320, 500];
    const played = new Map<number, number>();
    for (const t of [320, 500]) {
      m.sync(t);
      played.set(t, m.probe('a').x);
    }
    const replay = (read: (t: number) => number) => times.map(read);
    m.seek(50);
    setting = 200;
    asked = 0;
    const ahead = replay((t) => m.project(t).probe('a').x);
    const live = replay((t) => {
      // The host's clock stood at 500 as the mix went back to 50.
      m.sync(t + 450);
      return m.probe('a').x;
    });
    expect(ahead).toEqual(live);
    expect(live.slice(3)).toEqual([played.get(320), played.get(500)]);
    // Nothing before 150, its first delay run out; 50 ms into its 1000 by 200.
    expect(live[0]).toBe(0);
    expect(live[1]).toBeCloseTo(1.01, 9);
    expect(asked).toBe(0);
  });
});

it('replays a cue made by a pull iterator before its first row', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const subject = { id: 'a' };
  const x = new Float64Array(1);
  m.sync(0);
  m.sync(100);
  function* subjects() {
    m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: 3 }), { writes: ['x'] }) });
    yield subject;
  }
  m.pull(subjects(), { x });
  expect(x[0]).toBe(3);
  m.sync(200);
  expect(m.project(100).probe(subject).x).toBe(3);
});

for (const shared of [false, true]) {
  it(`projects through gain writes and booker registration, shared transport ${shared}`, () => {
    const clock = transport();
    const m = mix<Part, Pose>(K, shared ? { transport: clock } : undefined);
    if (shared) mix<Part, Pose>(K, { transport: clock });
    const subject = { id: 'a' };
    m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }) });
    const driver = shared ? clock : m;
    driver.sync(0);
    driver.sync(100);
    expect(m.project(50).probe(subject).x).toBe(4);
    m.gain = 0.5;
    expect(m.project(50).probe(subject).x).toBe(2);
    m.book({ clock: () => 100, ahead: 100, late: 0, take: () => undefined });
    expect(m.project(50).probe(subject).x).toBe(2);
  });
}

it('requires history after a gain write moves a channel without rest across its band', () => {
  type Discrete = { x?: number };
  const m = mix<Part, Discrete>(kit<Discrete>({ x: last() }));
  const subject = { id: 'a' };
  m.cue({ patch: patch<Part, Discrete>(1000, () => ({ x: 4 }), { writes: ['x'] }) });
  m.sync(0);
  m.probe(subject);
  m.sync(100);
  expect(m.project(50).probe(subject).x).toBe(4);
  m.gain = 0;
  expect(() => m.project(50)).toThrow(/history/);
});

for (const lanes of [false, true]) {
  it.each([false, true])(
    `keeps nested role reads isolated, lanes ${lanes}, dropped %s`,
    (dropped) => {
      const a = { id: 'a' };
      const b = { id: 'b' };
      const t = transport();
      const m = mix<Part, Pose>(K, { lanes, transport: t });
      const h = m.cue({ patch: wave, subjects: [b] });
      m.cue({
        patch: patch<Part, Pose>(
          1000,
          () => {
            m.atRest(b);
            m.pull([b], { x: new Float64Array(1) });
            return { x: m.probe(b).x };
          },
          { writes: ['x'] },
        ),
        role: 'side',
        subjects: [a],
      });
      t.sync(0);
      t.sync(100);
      if (dropped) t.drop(m);
      expect(h.weightOf(b)).toBe(0);
      expect(m.probe(a, undefined, { role: 'side' }).x).toBeCloseTo(10);
      expect(h.weightOf(b)).toBe(0);
    },
  );
}

it.each(['recorded', 'scheduled'])('places a span child after a %s announcement', (mode) => {
  const subject = { id: 'span child' };
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } });
  const child = patch<Part, Pose>(300, (p) => ({ x: p }), { writes: ['x'] });
  m.sync(0);
  const owner = m.span({ duration: 1000, score: 's' });
  m.cue({ patch: patch(100, () => ({ x: 0 }), { writes: ['x'] }), owner });
  m.cue({
    patch: child,
    owner,
    earliest: { after: { name: 'bell', score: 's' }, by: 30 },
  });
  m.sync(100);
  if (mode === 'scheduled') m.announce('bell', { score: 's', at: 200 });
  let ahead = mode === 'scheduled' ? m.project(260).probe(subject).x : undefined;
  m.sync(200);
  if (mode === 'recorded') {
    m.probe(subject);
    m.announce('bell', { score: 's' });
  }
  m.sync(220);
  m.sync(260);
  const live = m.probe(subject).x;
  expect(live).toBeGreaterThan(0);
  if (mode === 'recorded') {
    expect(m.project(100).probe(subject).x).toBe(0);
    m.seek(100);
    ahead = m.project(260).probe(subject).x;
  }
  expect(ahead).toBe(live);
});

it.each([false, true])(
  'keeps scoped reads separate from the frame baseline while paused: %s',
  (paused) => {
    const host = { x: 0 };
    const m = mix<string, Pose>(K, { host, lanes: false, history: { ms: 100, inputs: true } });
    m.cue({
      patch: patch<string, Pose>(
        0,
        (_p, _s, settings) => ({ x: (settings.host as typeof host).x }),
        {
          reads: ['x'],
          writes: ['x'],
        },
      ),
    });
    m.sync(0);
    expect(m.probe('baseline').x).toBe(0);
    if (paused) m.rate = 0;
    m.sync(10);
    const frame = m.seq;
    host.x = 1;
    m.touch('a');
    expect(m.probe('a').x).toBe(1);
    expect(m.probe('a').x).toBe(1);
    host.x = 0;
    expect(m.probe('b').x).toBe(0);
    m.rate = 1;
    m.sync(20);
    const projected = m.project({ frame });
    expect(projected.probe('a').x).toBe(1);
    expect(projected.probe('b').x).toBe(0);
  },
);

it('keeps only the readable snapshot when a subject is touched in a standing frame', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 100, every: 0 } }) as Mixer<Part, Pose>;
  const key = {};
  m.cue({
    patch: patch<Part, Pose>(
      0,
      (_p, _s, settings) => ({
        x: ++settings.keep(key, () => ({ count: 0 })).count,
      }),
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const frame = m.seq;
  for (let i = 1; i <= 100; i++) {
    m.touch(a);
    expect(m.probe(a).x).toBe(i);
  }
  const snapshots = m.cued[0]?.subjects.get(a)?.snaps;
  expect(snapshots).toHaveLength(1);
  m.sync(10);
  expect(m.project({ frame }).probe(a).x).toBe(100);
});

it('keeps only the early and latest late controls when a handle changes without sync', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 100 } }) as Mixer<Part, Pose>;
  const h = m.cue({ patch: patch(1000, () => ({ x: 10 }), { writes: ['x'] }) });
  m.sync(0);
  const frame = m.seq;
  h.weight = 0.75;
  expect(m.probe(a).x).toBe(7.5);
  for (let i = 0; i < 100; i++) h.weight = i % 2 ? 0.25 : 0.5;
  expect(m.cued[0]?.log?.filter((e) => e.seq === frame)).toHaveLength(2);
  m.sync(10);
  expect(m.project({ frame }).probe(a).x).toBe(7.5);
});

it.each([false, true])(
  'bounds and archives journals in a discarded paused run, off grid: %s',
  (offGrid) => {
    type BandedPose = { x: number; mode?: string };
    const K = kit<BandedPose>({ x: sum(), mode: last() });
    const store = memoryStore();
    const host = { value: 0, weight: 1 };
    const weight = input<Part>(() => host.weight);
    const m = mix<Part, BandedPose, typeof host>(K, {
      host,
      lanes: false,
      band: { off: 0.4, on: 0.6 },
      history: { ms: 40, every: 0, inputs: true, store, tape },
      keyOf: (subject) => subject.id,
      grid: offGrid ? 100 : undefined,
    }) as Mixer<Part, BandedPose>;
    const h = m.cue({
      patch: patch<Part, BandedPose, { x: number }>(
        1000,
        (_p, _s, settings) => ({
          x: settings.state.x + (settings.host as typeof host).value,
          mode: 'active',
        }),
        {
          writes: ['x', 'mode'],
          reads: ['value'],
          state: () => ({ x: 0 }),
          step: (state, dt) => {
            state.x += dt;
          },
          pack: (state) => state.x,
          unpack: (data) => ({ x: data as number }),
        },
      ),
      weight,
    });
    m.sync(0);
    m.sync(115);
    m.probe(a);
    m.rate = 0;
    for (let i = 0; i < 200; i++) {
      m.sync(offGrid ? 116 + i : 116);
      host.value = i;
      host.weight = i % 2 ? 0.25 : 0.9;
      weight.touch();
      h.seek(i);
      m.probe(a);
    }
    const voice = m.cued[0];
    const held = voice?.subjects.get(a);
    const journals = {
      controls: voice?.log,
      snap: held?.snaps,
      input: held?.inputs,
      band: held?.bandLog,
      host: m.hostLog,
    };
    for (const [stream, log] of Object.entries(journals)) {
      expect(log?.length, stream).toBeGreaterThan(1);
      expect(log?.length, stream).toBeLessThan(90);
    }
    const streams = new Set([...store.held.values()].map((r) => r.stream));
    for (const stream of ['controls', 'snap', 'host', 'input', 'band'] as const)
      expect(streams.has(stream)).toBe(true);
  },
);

it('retains controls for numbered frames sharing an old grid cell', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 100 }, grid: 100 });
  const h = m.cue({ patch: patch(1000, () => ({ x: 10 }), { writes: ['x'] }) });
  m.sync(0);
  m.sync(110);
  h.weight = 0.25;
  m.probe(a);
  const frame = m.seq;
  for (const t of [150, 190, 200]) {
    m.sync(t);
    h.weight = t / 200;
    m.probe(a);
  }
  expect(m.project({ frame }).probe(a).x).toBe(2.5);
});

it('does not carry a completed rest spell from the discarded future into a branch', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape }, lanes: false }) as Mixer<Part, Pose>;
  const resting = { id: 'resting' };
  const active = { id: 'active' };
  let atRest = false;
  const handle = m.cue({
    patch: patch<Part, Pose>(
      1000,
      (_p, subject) => ({ x: subject === resting && atRest ? 0 : 1 }),
      {
        writes: ['x'],
      },
    ),
  });
  m.sync(0);
  m.probe(resting);
  m.probe(active);
  m.sync(10);
  handle.fade({ at: 'rest', deadline: 900 });
  m.sync(20);
  expect(m.probe(resting).x).toBe(1);
  const branch = m.seq;
  m.sync(30);
  atRest = true;
  expect(m.probe(resting).x).toBe(0);
  m.probe(active);
  m.sync(60);
  handle.rise();
  expect(m.cued[0]?.subjects.get(resting)?.rests).toHaveLength(1);
  m.seek({ frame: branch });
  atRest = false;
  handle.rise();
  m.probe(resting);
  expect(m.cued[0]?.subjects.get(resting)?.rests ?? []).toEqual([]);
});

it.each([
  [false, false],
  [true, false],
  [false, true],
])(
  'replays inputs after sampling moves backward, within one frame %s, from a store %s',
  async (sameFrame, paged) => {
    const a = { id: 'a' };
    const store = paged ? memoryStore() : undefined;
    const t = transport({ history: { ms: paged ? 50 : 1000, inputs: true, tape, store } });
    const m = mix<Part, Pose>(K, {
      name: 'player',
      transport: t,
      grid: 100,
      keyOf: (s) => s.id,
    });
    const weight = level(0.1);
    m.cue({ patch: patch<Part, Pose>(0, () => ({ x: 1 }), { writes: ['x'] }), weight });
    t.sync(0);
    m.probe(a);
    t.sync(125);
    t.grid = 100;
    t.sync(150);
    weight.set(0.25);
    expect(m.probe(a).x).toBe(0.25);
    if (!sameFrame) t.sync(160);
    t.grid = 0;
    weight.set(0.75);
    expect(m.probe(a).x).toBe(0.75);
    const frame = m.seq;
    const held = (m as Mixer<Part, Pose>).cued[0]?.subjects.get(a);
    expect(held?.inputs?.at(-1)).toMatchObject({
      at: 100,
      seq: frame,
      value: 0.75,
    });
    t.sync(200);
    if (store !== undefined) {
      t.sync(300);
      weight.set(0.9);
      m.probe(a);
      t.sync(400);
      m.probe(a);
      expect(
        [...store.held.values()].some((row) => row.stream === 'input' && row.seq === frame),
      ).toBe(true);
      await t.prepare({ frame });
    }
    if (!sameFrame) expect(t.project({ frame }).of(m).probe(a).x).toBe(0.75);
  },
);

it('checkpoints a kept value when grid sampling moves backward', () => {
  const a = { id: 'a' };
  const owner = {};
  const t = transport({ history: { ms: 1000, every: 0, tape } });
  const m = mix<Part, Pose>(K, { transport: t, grid: 100 }) as Mixer<Part, Pose>;
  m.cue({
    patch: patch<Part, Pose>(0, (_u, _s, st) => ({ x: ++st.keep(owner, () => ({ n: 0 })).n }), {
      writes: ['x'],
    }),
  });
  t.sync(0);
  m.probe(a);
  t.sync(60);
  t.grid = 100;
  m.probe(a);
  t.sync(61);
  t.grid = 0;
  const value = m.probe(a).x;
  const frame = m.seq;
  expect(m.cued[0]?.subjects.get(a)?.snaps?.at(-1)).toMatchObject({ at: 0, seq: frame });
  t.sync(100);
  expect(m.project({ frame }).probe(a).x).toBe(value);
});

it('cuts rest spells by frame even when their sample times move backward', () => {
  const held = wholeRecord(null, true, undefined);
  restedBy(held, 100, 3, undefined, 125, 2, true);
  expect(held.restedAt).toBeNaN();
  restedBy(held, NaN, Infinity, [[125, 100, 3, true, 2]], 125, 2, true);
  expect(held.restedAt).toBe(125);
  restedBy(held, NaN, Infinity, [[100, 125, 4, true, 3]], 125, 2, true);
  expect(held.restedAt).toBeNaN();
});

it('projects the original state of a patch with an initializer and no step', () => {
  const a = { id: 'a', x: 5 };
  const m = mix<typeof a, Pose>(K, { history: { ms: 1000, tape } });
  m.cue({
    patch: patch<typeof a, Pose, { x: number }>(0, (_phase, _subject, st) => ({ x: st.state.x }), {
      state: (subject) => ({ x: subject.x }),
      writes: ['x'],
    }),
  });
  m.sync(0);
  expect(m.probe(a).x).toBe(5);
  const frame = m.seq;
  a.x = 20;
  m.sync(10);
  expect(m.project({ frame }).probe(a).x).toBe(5);
});

it('releases retained motion changes from the trajectory inside the frame cut', () => {
  const a = { id: 'a' };
  const opts = { lanes: false, history: { ms: 1000, tape } };
  const first = mix<Part, Pose>(K, opts);
  const other = mix<Part, Pose>(K, opts);
  const motion = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000, ease: (u) => u });
  first.cue({ patch: motion });
  first.sync(0);
  first.probe(a);
  first.sync(250);
  const frame = first.seq;
  first.probe(a);
  first.sync(300);
  motion.set(a, 80, 100);
  first.probe(a);
  other.sync(0);
  other.cue({ patch: motion });
  other.probe(a);
  other.sync(250);
  motion.to(a, 0, 200);
  other.probe(a);
  expect(first.project({ frame }).probe(a).x).toBeCloseTo(19);
  first.seek(250);
  expect(first.probe(a).x).toBeCloseTo(19);
});

it('orders untimed and wake-stamped changes alike on the first live and historical read', () => {
  const a = { id: 'a' };
  const motion = tween<Part, Pose>('x', { from: 0, to: 100, ms: 1000 });
  const m = mix<Part, Pose>(K, { lanes: false, history: { ms: 1000, tape } });
  m.cue({ patch: motion });
  m.sync(0);
  motion.set(a, 10);
  m.rate = 0;
  m.sync(10);
  expect(m.inert).toBe(true);
  motion.set(a, 20);
  m.sync(20);
  const frame = m.seq;
  m.sync(30);
  expect(m.project({ frame }).probe(a).x).toBe(20);
});

it.each([false, true])(
  'compacts repeated control writes during a paused move, with store %s',
  (stored) => {
    const history = { ms: 100, tape, store: stored ? memoryStore() : undefined };
    const t = transport({ history });
    const m = mix<Part, Pose>(K, {
      name: 'player',
      transport: t,
      reduce: () => {
        const voice = m.cued[0];
        if (voice !== undefined) noteControls(m, voice);
        return false;
      },
    }) as Mixer<Part, Pose>;
    t.sync(0);
    t.rate = 0;
    m.cue({ patch: wave, start: 500 });
    for (let i = 1; i <= 250; i++) moveTogether([m], 0);
    expect(m.cued[0]?.log?.length).toBeLessThan(3);
  },
);

it('assesses a projected spatial weight as held while its ball can move', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const subject = { id: 'placed' };
  const ball = { x: 0, r: 10 };
  m.plot([subject], new Float64Array([5, 0]));
  m.cue({
    patch: patch<Part, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }),
    weight: m.around(ball),
  });
  m.sync(0);
  const ahead = m.project(100);
  expect(ahead.probe(subject).x).toBe(2);
  expect(ahead.assess(subject)).toEqual({ x: 'held', gain: 'exact' });
  ball.x = 20;
  m.sync(100);
  expect(m.probe(subject).x).toBe(0);
});

it('carries a cue wake into an ahead read in the same paced grid cell', () => {
  const m = mix<Part, Pose>(K, { grid: 100 });
  m.rate = 2;
  m.sync(0);
  m.sync(60);
  expect(m.inert).toBe(true);
  m.cue({ patch: patch<Part, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }) });
  const projected = m.project(140).probe(a).x;
  m.sync(70);
  expect(m.probe(a).x).toBe(4);
  expect(projected).toBe(4);
});

it('requires history to read a spatial weight back after its ball moved', () => {
  const m = mix<Part, Pose>(K, { lanes: false });
  const ball = { x: 0, r: 10 };
  m.plot([a], new Float64Array([0, 0]));
  m.cue({
    patch: patch<Part, Pose>(1000, () => ({ x: 4 }), { writes: ['x'] }),
    weight: m.around(ball),
  });
  m.sync(20);
  expect(m.probe(a).x).toBe(4);
  ball.x = 20;
  m.sync(40);
  expect(m.project(40).probe(a).x).toBe(0);
  expect(m.project(50).probe(a).x).toBe(0);
  expect(() => m.project(20)).toThrow(/spatial input/);
});

it('settles only projections held when a subject drop begins', () => {
  const m = mix<Part, Pose>(K);
  let calls = 0;
  const nested: ReturnType<typeof m.project>[] = [];
  m.cue({
    patch: patch<Part, Pose>(
      1000,
      () => {
        if (++calls <= 3) nested.push(m.project(0));
        return { x: 4 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const p = m.project(0);
  m.drop(a);
  expect(nested).toHaveLength(1);
  expect(p.probe(a).x).toBe(4);
});

it('reads an unread sampler at a known mark before the projected frame', () => {
  const key = {};
  const m = mix<Part, Pose>(K);
  m.cue({
    patch: patch<Part, Pose>(
      0,
      (_phase, _subject, setting) => ({ x: ++setting.keep(key, () => ({ n: 0 })).n }),
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  m.announce('mid', { at: 100 });
  expect(m.project(200).probe(a).x).toBe(2);
});

it.each(['grid', 'anchor'] as const)(
  'reads the first playing sample of a newly placed start on the %s',
  (where) => {
    const m = mix<Part, Pose>(K, where === 'grid' ? { grid: 10 } : {});
    const first = where === 'grid' ? 20 : 80;
    m.sync(0);
    m.cue({
      patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      weight: slew(level(1), { riseMs: 100, from: 0 }),
      ...(where === 'grid' ? { start: 15 } : { anchor: { start: { after: 'go', by: -20 } } }),
    });
    if (where === 'anchor') m.announce('go', { at: 100 });
    const projected = m.project(first + 10).probe(a).x;
    m.sync(first);
    m.probe(a);
    m.sync(first + 10);
    expect(m.probe(a).x).toBeGreaterThan(0);
    expect(projected).toBeCloseTo(m.probe(a).x);
  },
);

it('reads the overlapping samplers a kept value reaches the projected frame through', () => {
  const key = {};
  const counts = (ms: number) =>
    patch<Part, Pose>(
      ms,
      (_phase, _subject, setting) => ({ x: ++setting.keep(key, () => ({ n: 0 })).n }),
      { writes: ['x'] },
    );
  const made = () => {
    const m = mix<Part, Pose>(K);
    m.sync(0);
    m.cue({ patch: counts(20), start: 10, loop: false });
    m.cue({ patch: counts(40), start: 30, loop: false });
    m.cue({ patch: counts(60), start: 50, loop: false });
    return m;
  };
  const live = made();
  for (const t of [10, 30, 50, 70, 90]) {
    live.sync(t);
    live.probe(a);
  }
  const m = made();
  expect(m.project(90).probe(a).x).toBe(live.probe(a).x);
  expect(m.project(90).probe(a).x).toBe(3);
});

it.each([false, true])(
  'does not take a historical retarget base from a later read (pull: %s)',
  (pull) => {
    const m = mix<Part, { x?: number }>(kit<{ x?: number }>({ x: last() }), {
      history: { ms: 1000, tape },
    });
    m.sync(0);
    m.cue({ patch: patch(1000, (phase) => ({ x: phase * 1000 }), { writes: ['x'] }) });
    const out = new Float64Array(1);
    const read = () => {
      if (!pull) return m.probe(a).x;
      m.pull([a], { x: out });
      return out[0];
    };
    expect(read()).toBe(0);
    m.sync(10);
    m.cue({
      patch: keys(100, [{ at: 1, delta: { x: 100 } }]),
      from: 'current',
      loop: false,
    });
    m.sync(200);
    expect(read()).toBeCloseTo(200);
    expect(m.project(10).probe(a).x).toBe(0);
  },
);

describe.each([false, true])('band snapshots with lanes %s', (lanes) => {
  it.each([
    [undefined, false],
    [undefined, true],
    ['selected', false],
    ['selected', true],
  ] as const)('keeps each projection’s band for role %s, history %s', (role, history) => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const m = mix<Part, { mode?: string }>(kit({ mode: last() }), {
      lanes,
      band: { on: 0.6, off: 0.4 },
      history: history ? { ms: 1000, tape } : undefined,
    });
    const voice = m.cue({
      patch: patch(1000, () => ({ mode: 'on' }), { writes: ['mode'] }),
      weight: 0.2,
      role,
    });
    m.sync(0);
    expect(m.probe(a).mode).toBeUndefined();
    voice.weight = 0.5;
    m.sync(20);
    const p1 = m.project(40);
    const p2 = m.project(40);
    expect(p1.probe(a).mode).toBeUndefined();
    const firstMeeting = p1.probe(b).mode;
    voice.weight = 0.8;
    expect(m.probe(a).mode).toBe('on');
    expect(p2.probe(a).mode).toBeUndefined();
    expect(m.probe(b).mode).toBe('on');
    expect(p2.probe(b).mode).toBe(firstMeeting);
    voice.weight = 0.5;
    const p3 = m.project(40);
    voice.weight = 0.2;
    expect(m.probe(a).mode).toBeUndefined();
    expect(p3.probe(a).mode).toBe('on');
  });
});

it('keeps a callback probe in another mix out of the host read phase', () => {
  const t = transport({ history: { ms: 1000, tape } });
  const outer = mix<Part, Pose>(K, { transport: t });
  const inner = mix<Part, Pose>(K, { transport: t }) as Mixer<Part, Pose>;
  outer.cue({
    patch: patch<Part, Pose>(100, () => ({ x: inner.probe(a).x }), { writes: ['x'] }),
  });
  t.sync(0);
  outer.probe(a);
  expect(inner.looked).toBe(false);
});

it.each(['probe', 'pull'] as const)('keeps a failed %s out of the host read phase', (kind) => {
  const m = mix<Part, Pose>(K, { history: { ms: 1000, tape } }) as Mixer<Part, Pose>;
  let fails = true;
  m.cue({
    patch: patch<Part, Pose>(
      100,
      () => {
        if (fails) throw new Error('failed read');
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
  });
  m.sync(0);
  const read = () => (kind === 'probe' ? m.probe(a) : m.pull([a], { x: new Float64Array(1) }));
  expect(read).toThrow('failed read');
  expect(m.looked).toBe(false);
  fails = false;
  read();
  expect(m.looked).toBe(true);
});

it('reads stagger answers across a deep chain of saved branches', () => {
  const place = { k: 0, t: 0, u: 0, seq: 0 };
  const empty = new Map();
  const next = { at: 0, u: 0, seq: 0, jump: false };
  let on: BranchAhead | undefined;
  for (let n = 0; n < 20_000; n++)
    on = { next, up: on, parting: place, start: place, own: empty, stretch: empty };
  expect(queuedOn(new Staggers<object>(), {}, on, 0, 0)).toEqual([]);
});

it('takes no speed for a retarget, looking back, across frames whose poses are gone', () => {
  const shown = (peek: boolean) => {
    const m = mix<Part, { x?: number }>(kit<{ x?: number }>({ x: sum() }), {
      history: { ms: 1000, tape },
    });
    const out = { x: new Float64Array(1) };
    m.sync(0);
    const ramp = m.cue({
      patch: patch(1000, (phase) => ({ x: phase * phase * 1000 }), { writes: ['x'] }),
    });
    m.pull([a], out);
    for (const at of [20, 100, 200]) {
      m.sync(at);
      // A pull in a frame also probed says nothing new of it.
      if (peek && at === 100) m.pull([a], out);
      m.probe(a);
    }
    ramp.fade({ over: 0 });
    m.cue({
      patch: keys(400, [{ at: 1, delta: { x: 100 } }]),
      from: 'current',
      loop: false,
    });
    m.sync(300);
    m.probe(a);
    return m.project(240).probe(a).x;
  };
  expect(shown(true)).toBe(shown(false));
});
