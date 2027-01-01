import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import { kit, mul, sum } from '../../../src/engine/fold/channels.js';
import { branchAhead, queuedOn } from '../../../src/engine/history/tape/stagger-branches.js';
import { nextStamp, stampEntry } from '../../../src/engine/history/tape/tape.js';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { Numbers } from '../../../src/engine/subject/numbers.js';
import { transport } from '../../../src/engine/time/transport/transport.js';
import { VoiceHandle } from '../../../src/engine/voice/handle.js';
import {
  delayAhead,
  delayAheadUnmet,
  delayOf,
  reservedDelay,
} from '../../../src/engine/voice/stagger/delay.js';
import { Staggers } from '../../../src/engine/voice/stagger/staggers.js';
import { StraySubjects } from '../../../src/engine/voice/stagger/stray-subjects.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import type { Handle, Mix, MixOptions, Patch, TapeMaker } from '../../../src/types.js';
import { tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

// A `stagger` that answers anew on every ask, so a replay that asked again would place a subject
// elsewhere than the live mix did.

interface Pose {
  x: number;
  gain: number;
}
interface Part {
  id: string;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
const a = { id: 'a' };
const b = { id: 'b' };
const kept = (ms = 100_000): MixOptions => ({ history: { ms, every: 50, tape }, stepMs: 4 });
const voiceOf = (h: Handle<Part>) =>
  VoiceHandle.voiceOf(h as unknown as VoiceHandle<Part, Pose>) as Voice<Part, Pose>;

const saw = patch<Part, Pose>(200, (phase) => ({ x: phase * 30 }), { writes: ['x'] });
// Integrates toward 50 by explicit Euler: a stateful record, kept in copies every 50 ms.
const drift = () =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += (50 - s.x) * Math.min(1, dt / 200);
    },
  });

const frames: number[] = [];
for (let t = 0; t <= 800; t += 16) frames.push(t);
const probes = (m: Mix<Part, Pose>) => [a, b].flatMap((s) => [m.probe(s).x, m.probe(s).gain]);

/** Counts every ask, answering 40, 80, 120… in turn. */
function asking() {
  const asks: Part[] = [];
  const stagger = (s: Part) => {
    asks.push(s);
    return 40 * asks.length;
  };
  return { asks, stagger };
}

type Scene = (m: Mix<Part, Pose>, t: number, stagger: (s: Part) => number) => void;

/** Plays `scene` live, then seeks back to each of `to` in turn and plays on to the end again. */
function replays(scene: Scene, ...to: number[]) {
  const { asks, stagger } = asking();
  const m = mix<Part, Pose>(K, kept());
  const poses = new Map<number, number[]>();
  const mixT = new Map<number, number>();
  for (const t of frames) {
    m.sync(t);
    scene(m, t, stagger);
    poses.set(t, probes(m));
    mixT.set(t, m.now);
  }
  const live = asks.slice();
  let host = frames[frames.length - 1] as number;
  for (const from of to) {
    m.seek(mixT.get(from) as number);
    const base = host;
    for (const f of frames.filter((f) => f > from)) {
      host = base + (f - from);
      m.sync(host);
      expect(probes(m), `frame ${f} after a seek back to ${from}`).toEqual(poses.get(f));
    }
  }
  return { live, asks };
}

const patches: [string, () => Patch<Part, Pose>][] = [
  ['a stateless patch', () => saw],
  ['a stateful patch', () => drift() as unknown as Patch<Part, Pose>],
];

describe('a replay after a seek back takes the answers `stagger` gave live', () => {
  for (const [name, make] of patches)
    for (const start of [0, 100])
      describe(`${name} starting at ${start}`, () => {
        it('asks for no subject again', () => {
          const { live, asks } = replays((m, t, stagger) => {
            if (t === 0) m.cue({ patch: make(), start, stagger });
          }, 48);
          expect(live).toEqual([a, b]);
          expect(asks).toEqual(live);
        });

        it('asks for no subject again after the drop it plays again', () => {
          const { live, asks } = replays((m, t, stagger) => {
            if (t === 0) m.cue({ patch: make(), start, stagger });
            if (t === 96) m.drop(b);
          }, 48);
          expect(asks).toEqual(live);
        });

        it('asks for no subject again over two seeks back', () => {
          const { live, asks } = replays(
            (m, t, stagger) => {
              if (t === 0) m.cue({ patch: make(), start, stagger });
              if (t === 96) m.drop(b);
              if (t === 304) m.drop(a);
            },
            400,
            48,
          );
          expect(asks).toEqual(live);
        });
      });

  it('asks for no subject again for a voice cued after the moment sought', () => {
    const { live, asks } = replays((m, t, stagger) => {
      if (t === 80) m.cue({ patch: drift(), stagger });
      if (t === 160) m.drop(a);
    }, 48);
    expect(asks).toEqual(live);
  });
});

describe("a voice's `stagger` answers", () => {
  it('are let go with the history that reaches the moment each was asked', () => {
    const { stagger } = asking();
    const m = mix<Part, Pose>(K, kept(1000));
    m.sync(0);
    const v = voiceOf(m.cue({ patch: saw, stagger }));
    for (let t = 16; t <= 32_000; t += 16) {
      m.sync(t);
      const s = { id: `s${t}` };
      m.probe(s);
      m.drop(s);
    }
    // An answer and a leaving a frame, for each of the 1000 ms history reaches.
    expect(v.staggers?.size).toBeGreaterThan(60);
    expect(v.staggers?.size).toBeLessThanOrEqual(2 * (1000 / 16 + 2));
  });

  it('give a read ahead the answer a meeting after a seek back takes', () => {
    const { asks, stagger } = asking();
    const m = mix<Part, Pose>(K, kept()) as unknown as Mixer<Part, Pose>;
    m.sync(0);
    const v = voiceOf(m.cue({ patch: saw, stagger }) as Handle<Part>);
    const answers = new Staggers<Part>();
    v.staggers = answers;
    // The answer given live at frame 1, standing after a seek back to frame 5 with no record for it.
    answers.give(a, 0, 1, 999, Number.NEGATIVE_INFINITY);
    answers.back(5);
    const ahead = delayAhead(m, v, a, true);
    expect(delayOf(m, v, a)).toBe(999);
    expect(ahead).toBe(999);
    expect(asks).toEqual([]);
  });

  it('are not kept without history', () => {
    const { stagger } = asking();
    const m = mix<Part, Pose>(K);
    m.sync(0);
    const v = voiceOf(m.cue({ patch: saw, stagger }));
    m.sync(16);
    m.probe(a);
    expect(v.staggers ?? null).toBeNull();
  });
});

it('restores given stagger answers and answers still waiting to replay', () => {
  const journal = new Staggers<string>();
  journal.give('a', 0, 1, 20, -1);
  journal.leave('a', 10, 2, -1);
  journal.give('a', 20, 3, 80, -1);
  journal.back(2);

  const restored = Staggers.unpack(
    journal.pack((key) => key),
    (key) => key,
  );
  expect(restored.take('a')).toBe(80);
  expect(restored.take('a')).toBeUndefined();
  restored.back(1);
  expect(restored.take('a')).toBe(20);
});

it('keeps a precue reservation without blocking journal expiry, and spends it on departure', () => {
  const journal = new Staggers<string>();
  journal.hold('a', Number.NaN, 0, 20, -1);
  journal.give('b', 10, 1, 30, -1);
  journal.give('c', 110, 2, 40, 100);
  expect(journal.size).toBe(2);
  expect(journal.next('a')).toBe(20);
  journal.leave('a', 110, 2, 100);
  expect(journal.take('a')).toBeUndefined();
  expect(journal.size).toBe(1);
});

it('lets a trace-only reservation age out', () => {
  const journal = new Staggers<string>();
  journal.hold('a', 10, 1, 20, -1, -Infinity, true);
  journal.prune(100);
  expect(journal.size).toBe(0);
  expect(journal.next('a')).toBeUndefined();
});

it('prunes by frame age and records departures after the original answer has expired', () => {
  const journal = new Staggers<string>();
  journal.give('a', 0, 1, 10, -1);
  journal.prune(-1, 2);
  expect(journal.size).toBe(0);
  journal.leave('a', 0, 3, -1, 2, true);
  journal.give('a', 0, 4, 20, -1, 2);
  journal.back(2);
  expect(journal.next('a', true)).toBe(20);
});

it('prunes a stagger journal on sync without a new meeting', () => {
  const m = mix<Part, Pose>(K, kept(100));
  m.sync(0);
  const v = voiceOf(m.cue({ patch: saw, stagger: () => 0 }));
  m.sync(16);
  m.probe(a);
  m.drop(a);
  expect(v.staggers?.size).toBe(2);
  m.sync(160);
  expect(v.staggers?.size).toBe(0);
});

it('asks for a new stagger after a live drop forks the tape', () => {
  let delay = 0;
  const m = mix<Part, Pose>(K, kept());
  m.sync(0);
  const v = voiceOf(m.cue({ patch: saw, stagger: () => delay }));
  m.sync(40);
  m.probe(a);
  const at = m.now;
  m.sync(100);
  m.drop(a);
  delay = 20;
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);

  m.seek(at);
  delay = 40;
  m.drop(a);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(40);
});

it('asks for a new stagger before a grouped drop forks the tape', () => {
  let delay = 0;
  const m = mix<Part, Pose>(K, kept());
  m.sync(0);
  const v = voiceOf(m.cue({ patch: saw, stagger: () => delay }));
  m.sync(40);
  m.probe(a);
  const at = m.now;
  m.sync(100);
  m.drop(a);
  delay = 20;
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);

  m.seek(at);
  delay = 40;
  m.call('drop and meet', () => {
    m.drop(a);
    m.probe(a);
  });
  expect(v.subjects.get(a)?.delay).toBe(40);
});

it('restores answers from a saved stagger branch', () => {
  let delay = 0;
  const m = mix<Part, Pose>(K, kept());
  m.sync(0);
  const v = voiceOf(m.cue({ patch: saw, stagger: () => delay }));
  m.sync(40);
  m.probe(a);
  const at = m.now;
  m.sync(100);
  m.drop(a);
  delay = 20;
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);

  m.seek(at);
  m.sync(m.timestamp + 10);
  m.cue({ patch: saw, subjects: [b] });
  m.seek(at);
  const branch = m.tape?.branches().find(({ label }) => label === 'drop');
  if (branch === undefined) throw new Error('missing saved drop branch');
  m.tape?.switchBranch(branch.id);
  delay = 40;
  m.seek(100);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);
});

it.each([false, true])(
  'keeps a dropped mix’s answers with the branch its drop leaves (in a call %s)',
  (grouped) => {
    const t = transport({ history: { ms: 100_000, every: 50, tape } });
    const other = mix<Part, Pose>(K, { transport: t, name: 'other' });
    const m = mix<Part, Pose>(K, { transport: t, name: 'm' });
    let delay = 20;
    t.sync(0);
    const v = voiceOf(
      m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => delay }),
    );
    t.sync(40);
    t.sync(60);
    other.cue({ patch: saw, subjects: [b] });
    m.probe(a);
    t.seek(40);
    t.sync(t.timestamp + 10);
    if (grouped) other.call('leave', () => t.drop(m));
    else t.drop(m);
    t.seek(40);
    const tape0 = other.tape as NonNullable<typeof other.tape>;
    expect(t.has(m)).toBe(true);
    const cue = tape0.branches().find((x) => !x.current);
    tape0.switchBranch(cue?.id as number);
    delay = 80;
    t.seek(60);
    m.probe(a);
    expect(v.subjects.get(a)?.delay).toBe(20);
  },
);

describe('two branches that each asked `stagger` after a drop', () => {
  /** Dropped at 100 with answers of 20, then at 50 with 60, and sought back to 40, before either. */
  function forked(reduce?: () => boolean) {
    const says = { delay: 0 };
    const m = mix<Part, Pose>(K, { ...kept(), ...(reduce === undefined ? {} : { reduce }) });
    m.sync(0);
    // Stateful, so a subject first met after the moment sought is met afresh.
    const patch = drift() as unknown as Patch<Part, Pose>;
    const v = voiceOf(m.cue({ patch, stagger: () => says.delay }));
    m.sync(40);
    m.probe(a);
    const dropAt = (at: number, delay: number) => {
      m.sync(m.timestamp + at - m.now);
      m.drop(a);
      says.delay = delay;
      m.probe(a);
      m.probe(b);
      m.seek(40);
    };
    dropAt(100, 20);
    dropAt(50, 60);
    says.delay = 80;
    // Recorded in this order, whichever is selected now.
    const ids = (m.tape?.branches() ?? []).map(({ id }) => id).sort((x, y) => x - y);
    const pick = (branch: 'first' | 'second') =>
      m.tape?.switchBranch(ids[branch === 'first' ? 0 : 1] as number);
    /** The answers the drop on a branch is met with again, sought from 40 and back. */
    const met = (branch: 'first' | 'second') => {
      pick(branch);
      m.seek(100);
      m.probe(a);
      m.probe(b);
      const delays = [a, b].map((s) => v.subjects.get(s)?.delay);
      m.seek(40);
      return delays;
    };
    return { m, v, says, pick, met };
  }

  it('gives each branch its own on every visit', () => {
    const { met } = forked();
    for (let i = 0; i < 2; i++) {
      expect(met('first')).toEqual([20, 20]);
      expect(met('second')).toEqual([60, 60]);
    }
  });

  it('gives a branch the host starts straight after `switchBranch` neither, and keeps both', () => {
    const { m, v, pick, met } = forked();
    pick('first');
    m.sync(m.timestamp + 5);
    m.drop(a);
    m.probe(a);
    m.probe(b);
    expect([a, b].map((s) => v.subjects.get(s)?.delay)).toEqual([80, 80]);
    m.seek(40);
    expect(met('first')).toEqual([20, 20]);
    expect(met('second')).toEqual([60, 60]);
  });

  it('gives a probe or a read ahead straight after `switchBranch` the picked branch’s', () => {
    const { m, v, pick, met } = forked();
    pick('first');
    const ahead = [100, 150, 190].map((t) => [a, b].map((s) => m.project(t).probe(s).x));
    pick('second');
    expect(met('second')).toEqual([60, 60]);
    pick('first');
    for (const [i, t] of [100, 150, 190].entries()) {
      m.seek(t);
      expect([a, b].map((s) => m.probe(s).x)).toEqual(ahead[i]);
    }
    m.seek(40);
    pick('second');
    m.probe(b);
    expect(v.subjects.get(b)?.delay).toBe(60);
  });

  it.each(['first', 'second'] as const)(
    'retains the %s branch for a projection first read after a switch',
    (from) => {
      const { m, pick } = forked();
      pick(from);
      const wanted = m.project(190).probe(b).x;
      const kept = m.project(190);
      pick(from === 'first' ? 'second' : 'first');
      m.probe({ id: 'settle' });
      expect(kept.probe(b).x).toBe(wanted);
    },
  );

  it('retains the selected branch for a projection first read after a fork', () => {
    const { m, pick } = forked();
    pick('second');
    const wanted = m.project(190).probe(b).x;
    const kept = m.project(190);
    m.call('new branch', () => {});
    expect(kept.probe(b).x).toBe(wanted);
  });

  it('reads ahead past two forks with the answers of the branch picked at each', () => {
    const { m, says, pick } = forked();
    pick('first');
    m.seek(100);
    m.probe(a);
    // Forks the first branch past its drop: dropped again at 150, then in its place at 130.
    for (const [at, delay] of [
      [150, 10],
      [130, 30],
    ] as const) {
      m.sync(m.timestamp + at - m.now);
      m.drop(a);
      says.delay = delay;
      m.probe(a);
      m.seek(110);
    }
    says.delay = 80;
    m.tape?.switchBranch(m.tape.branches().find((x) => !x.current)?.id as number);
    m.seek(40);
    pick('second');
    m.seek(60);
    m.seek(40);
    pick('first');
    const ahead = [110, 140, 180].map((t) => m.project(t).probe(a).x);
    const live = [110, 140, 180].map((t) => {
      m.seek(t);
      return m.probe(a).x;
    });
    expect(ahead).toEqual(live);
    expect(new Set(live).size).toBe(3);
  });

  it('leaves both as they were when a seek into the picked one throws', () => {
    let fails = false;
    const { m, met, pick } = forked(() => {
      if (!fails) return false;
      fails = false;
      throw new Error('reduce');
    });
    for (const branch of ['first', 'second', 'first'] as const) {
      pick(branch);
      fails = true;
      expect(() => m.seek(100)).toThrow('reduce');
      expect(m.now).toBe(40);
      expect(met(branch)).toEqual(branch === 'first' ? [20, 20] : [60, 60]);
    }
    pick('first');
    fails = true;
    expect(() => m.seek(100)).toThrow('reduce');
    expect(met('second')).toEqual([60, 60]);
    expect(met('first')).toEqual([20, 20]);
  });
});

it.each([false, true])('discards an unprobed revival on drop (history=%s)', (history) => {
  const m = mix<Part, Pose>(K, history ? kept() : undefined);
  let delay = 0;
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const handle = m.cue({ patch: motion, stagger: () => delay });
  const v = voiceOf(handle);
  m.sync(40);
  m.probe(a);
  handle.fade({ subject: a, over: 0 });
  m.sync(100);
  delay = 20;
  motion.to(a, 30);
  m.drop(a);
  delay = 40;
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(40);
});

it('moves a shared motion clock to the surviving voice as soon as its owner retires', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const older = voiceOf(m.cue({ patch: motion }));
  const latest = m.cue({ patch: motion });
  expect(older.motion?.ownerId).toBe(voiceOf(latest).id);
  latest.fade({ over: 0 });
  expect(older.motion?.ownerId).toBe(older.id);
  expect(older.motion?.owner).not.toBeNull();
});

it('replays a revival with its own delay before replaying a later drop', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  let delay = 0;
  m.sync(0);
  const handle = m.cue({ patch: motion, stagger: () => delay });
  const v = voiceOf(handle);
  m.sync(40);
  m.probe(a);
  handle.fade({ subject: a, over: 0 });
  m.sync(60);
  const parted = m.now;
  m.sync(100);
  delay = 20;
  motion.to(a, 30);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);
  m.sync(140);
  m.drop(a);
  delay = 40;
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(40);

  m.seek(parted);
  m.sync(180);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);
  m.sync(220);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(40);
});

it('reuses the delay reserved by a revival that was never probed', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  let delay = 0;
  m.sync(0);
  const h = m.cue({ patch: motion, stagger: () => delay });
  m.sync(40);
  m.probe(a);
  h.fade({ subject: a, over: 0 });
  m.sync(60);
  const saved = m.seq;
  m.sync(100);
  delay = 20;
  motion.to(a, 30);
  m.sync(140);

  delay = 40;
  m.seek({ frame: saved });
  m.seek(140);
  m.probe(a);
  expect(voiceOf(h).subjects.get(a)?.delay).toBe(20);
});

it('projects a revived motion from its fresh run', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 40 });
  m.sync(0);
  const h = m.cue({ patch: motion });
  m.cue({ patch: patch<Part, Pose>(0, () => ({ gain: 1 }), { writes: ['gain'] }) });
  m.sync(50);
  m.probe(a);
  motion.to(a, 50, 50);
  m.sync(100);
  expect(m.probe(a).x).toBe(50);
  const saved = m.seq;
  m.sync(110);
  h.fade({ subject: a, over: 20 });
  m.sync(150);
  motion.to(a, 100, 150);
  m.sync(180);
  const after = m.probe(a).x;
  m.seek({ frame: saved });
  expect(m.project(180).probe(a).x).toBeCloseTo(after);
  expect(motion.read(a, 100)?.value).toBe(50);
});

it('drops a retired voice’s subject while a shared motion keeps playing', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const first = m.cue({ patch: motion, subjects: [a] });
  m.cue({ patch: motion, subjects: [b] });
  m.probe(a);
  m.probe(b);
  first.fade({ over: 0 });
  m.sync(40);
  expect(motion.read(a, 50)).toBeDefined();
  m.drop(a);
  expect(motion.read(a, 50)).toBeUndefined();
  expect(motion.read(b, 50)).toBeDefined();
});

it('drops a retained run after its only voice retires', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const h = m.cue({ patch: motion, subjects: [a] });
  m.probe(a);
  h.fade({ over: 0 });
  m.sync(40);
  expect(motion.read(a, 50)).toBeDefined();
  m.drop(a);
  expect(motion.read(a, 50)).toBeUndefined();
});

it('keeps the other retained run when the last stray is dropped before retirement', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const first = m.cue({ patch: motion, subjects: [a] });
  const second = m.cue({ patch: motion, subjects: [b] });
  m.probe(a);
  m.probe(b);
  first.fade({ over: 0 });
  m.sync(40);
  m.drop(a);
  second.fade({ over: 0 });
  m.sync(80);
  expect(motion.read(b, 50)).toBeDefined();
});

it('preserves a run on another mix when the patch’s last two voices retire here', () => {
  const other = mix<Part, Pose>(K);
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  other.sync(0);
  other.cue({ patch: motion, subjects: [a] });
  m.sync(0);
  const first = m.cue({ patch: motion, subjects: [a] });
  const second = m.cue({ patch: motion, subjects: [b] });
  other.probe(a);
  motion.set(a, 30);
  const run = motion.read(a, 50);
  expect(run).toBeDefined();
  first.fade({ over: 0 });
  m.sync(40);
  second.fade({ over: 0 });
  m.sync(80);
  expect(motion.read(a, 50)).toEqual(run);
});

it('uses the next answer after the last leaving reached by a projected stage', () => {
  const journal = new Staggers<string>();
  journal.give('a', 0, 1, 10, -1);
  journal.leave('a', 20, 2, -1);
  journal.give('a', 30, 3, 20, -1);
  journal.leave('a', 40, 4, -1);
  journal.give('a', 50, 5, 30, -1);
  journal.back(1);
  expect(journal.next('a', true, { k: -Infinity, t: 30, u: Infinity, seq: 3 })).toBe(20);
  expect(journal.next('a', true, { k: -Infinity, t: 50, u: Infinity, seq: 5 })).toBe(30);
  expect(journal.next('a', true, { k: -Infinity, t: 30, u: Infinity, seq: 3 })).toBe(20);
});

/** The bundled tape, giving each call the id its branch has. */
const withIds: TapeMaker = (adapter, opts) => {
  const made = tape(adapter, opts);
  return {
    ...made,
    idAt(i) {
      const { undo, redo } = made.entries();
      return (i < undo.length ? undo[i] : redo[i - undo.length])?.id;
    },
  };
};

describe.each([
  ['a tape with no ids', tape],
  ['a tape with ids', withIds],
])('an answer given before branches part, on %s', (_name, maker) => {
  /** Branches cued on `b` at `starts` in turn from 30, `a` met at 45 on the first with a delay of 20. */
  function forked(...starts: number[]) {
    const says = { delay: 20 };
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 50, tape: maker }, stepMs: 4 });
    m.sync(0);
    const v = voiceOf(
      m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => says.delay }),
    );
    m.sync(30);
    const pick = (at: number) => {
      const branch = m.tape?.branches().find(({ label }) => label === `${at}`);
      m.tape?.switchBranch(branch?.id as number);
    };
    const [first] = starts as [number];
    for (const at of starts) {
      if (at === first) {
        m.sync(m.timestamp + 15);
        m.probe(a);
      } else pick(first);
      m.sync(m.timestamp + at - m.now);
      m.call(`${at}`, () => {});
      m.seek(30);
    }
    says.delay = 80;
    /** The delay `a` is met with at 120, sought from 30 and back, and read ahead from 30. */
    const met = (at: number) => {
      pick(at);
      const ahead = m.project(120).probe(a).x;
      m.seek(120);
      const x = m.probe(a).x;
      expect(x, `${at} read ahead`).toBe(ahead);
      const delay = v.subjects.get(a)?.delay;
      m.seek(30);
      return delay;
    };
    return { m, says, pick, met };
  }

  it('serves each that starts after it, whatever order they are made and picked in', () => {
    for (const starts of [
      [100, 60, 40],
      [100, 40, 60],
      [100, 60, 50, 35],
    ]) {
      const { met } = forked(...starts);
      const all = starts.map((at) => [at, at > 45 ? 20 : 80]);
      for (const order of [all, all.slice().reverse(), all])
        for (const [at, delay] of order) expect(met(at as number), `${starts}: ${at}`).toBe(delay);
    }
  });

  it('is asked for afresh on one that starts before it, and still serves the others', () => {
    const { met } = forked(100, 60, 40);
    expect(met(40)).toBe(80);
    expect(met(60)).toBe(20);
    expect(met(100)).toBe(20);
    expect(met(40)).toBe(80);
  });

  it('serves the others once a seek into one of them has thrown', () => {
    const { m, met, pick } = forked(100, 60, 40);
    pick(100);
    const taped = m.tape as NonNullable<typeof m.tape>;
    const redo = taped.redo;
    taped.redo = () => {
      redo();
      throw new Error('redo');
    };
    expect(() => m.seek(120)).toThrow('redo');
    taped.redo = redo;
    expect(met(60)).toBe(20);
    expect(met(100)).toBe(20);
  });
});

it.each([false, true])('gives a branch no answer from a later paused frame (lanes %s)', (lanes) => {
  const says = { delay: 20 };
  const m = mix<Part, Pose>(K, { ...kept(), lanes });
  m.sync(0);
  const v = voiceOf(
    m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => says.delay }),
  );
  m.sync(40);
  m.rate = 0;
  m.sync(50);
  const early = m.seq;
  m.probe(b);
  m.sync(60);
  m.sync(70);
  m.probe(a);
  m.sync(80);
  m.call('old', () => {});
  m.seek({ frame: early });
  says.delay = 40;
  m.call('new', () => {});
  const ahead = m.project(m.now).probe(a).x;
  expect(m.probe(a).x).toBe(ahead);
  expect(v.subjects.get(a)?.delay).toBe(40);
  // The one given by then serves both.
  m.probe(b);
  expect(v.subjects.get(b)?.delay).toBe(20);
  m.seek({ frame: early });
  m.tape?.switchBranch(m.tape.branches().find(({ label }) => label === 'old')?.id as number);
  says.delay = 80;
  m.sync(m.timestamp + 20);
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);
});

it('keeps the frame of an answer in a store, and reads one stored without it', () => {
  const journal = new Staggers<string>();
  journal.give('a', 40, 3, 20, -1, -1, { k: 1, t: 40, u: 70, seq: 3 });
  journal.leave('a', 40, 4, -1, -1, false, { k: 1, t: 40, u: 80, seq: 4 });
  const packed = journal.pack((key) => key);
  const ahead = (p: typeof packed, u: number, seq: number) => {
    const read = Staggers.unpack(p, (key) => key);
    read.back(1);
    read.fork({ k: 1, t: 40, u, seq });
    return read.queued('a').length;
  };
  expect([ahead(packed, 60, 2), ahead(packed, 70, 3), ahead(packed, 90, 5)]).toEqual([0, 1, 2]);
  const old = structuredClone(packed);
  for (const e of old.entries) e.place?.splice(2);
  expect(ahead(old, 60, 2)).toBe(1);
});

describe('a seek ahead that throws', () => {
  function failing(shared = false) {
    const says = { delay: 20, fails: false };
    const m = mix<Part, Pose>(K, {
      ...kept(),
      reduce: () => {
        if (says.fails && m.now >= 100) throw new Error('reduce');
        return false;
      },
    }) as Mixer<Part, Pose>;
    m.sync(0);
    const cue = () =>
      m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => says.delay });
    if (shared)
      m.call('group', () => {
        cue();
        m.probe(a);
      });
    return { m, says, cue };
  }

  it('leaves the answers it spent on a tape with no branch', () => {
    const { m, says, cue } = failing();
    const v = voiceOf(cue());
    m.sync(60);
    m.probe(a);
    m.sync(100);
    m.drop(a);
    says.delay = 60;
    m.probe(a);
    m.sync(150);
    m.call('later', () => {});
    m.sync(160);
    m.seek(40);
    says.delay = 80;
    says.fails = true;
    for (let i = 0; i < 2; i++) expect(() => m.seek(160)).toThrow('reduce');
    says.fails = false;
    expect(m.now).toBe(40);
    m.seek(60);
    m.probe(a);
    expect(v.subjects.get(a)?.delay).toBe(20);
    m.seek(160);
    m.probe(a);
    expect(v.subjects.get(a)?.delay).toBe(60);
  });

  it('keeps none of the journals made on the way', () => {
    const { m, says } = failing();
    m.sync(40);
    m.sync(60);
    m.call('group', () => {
      m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => 20 });
      m.probe(a);
    });
    m.sync(150);
    m.call('later', () => {});
    m.sync(160);
    m.seek(40);
    const journals = [...m.staggerJournals];
    says.fails = true;
    for (let i = 0; i < 3; i++) {
      expect(() => m.seek(160)).toThrow('reduce');
      expect([...m.staggerJournals]).toEqual(journals);
    }
    says.fails = false;
    m.seek(160);
    expect([...m.staggerJournals]).toEqual(journals);
  });
});

it('shares an answer given before branches part once the tape has let go of the call before it', () => {
  const says = { delay: 20 };
  const m = mix<Part, Pose>(K, kept(400));
  m.sync(0);
  const v = voiceOf(
    m.cue({ patch: drift() as unknown as Patch<Part, Pose>, stagger: () => says.delay }),
  );
  for (let t = 50; t <= 1250; t += 50) {
    m.sync(t);
    if (t === 950) m.probe(a);
    if (t === 500 || t === 1200) m.call(`${t}`, () => {});
  }
  expect(m.tape?.undoDepth()).toBe(1);
  m.seek(900);
  says.delay = 80;
  m.sync(m.timestamp + 80);
  m.call('new', () => {});
  m.probe(a);
  expect(v.subjects.get(a)?.delay).toBe(20);
});

describe('a host call that ends unrecorded after a seek back', () => {
  function ahead(back = 40) {
    const says = { delay: 20, fails: false };
    const m = mix<Part, Pose>(K, kept());
    const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
    m.sync(0);
    const h = m.cue({
      patch: motion,
      stagger: () => {
        if (says.fails) throw new Error('stagger');
        return says.delay;
      },
    });
    const v = voiceOf(h);
    m.sync(20);
    m.probe(a);
    h.fade({ subject: a, over: 0 });
    m.sync(40);
    m.sync(60);
    m.probe(b);
    m.sync(100);
    m.call('later', () => {});
    m.seek(back);
    says.delay = 80;
    return { m, motion, h, v, says };
  }

  it('leaves the picked branch its answers and the subject faded out, when a retarget throws', () => {
    const { m, motion, v, says } = ahead();
    says.fails = true;
    expect(() => motion.to(a, 30)).toThrow('stagger');
    says.fails = false;
    expect(v.parted?.has(a)).toBe(true);
    expect(m.probe(a).x).toBe(0);
    m.probe(b);
    expect(v.subjects.get(b)?.delay).toBe(20);
    m.seek(30);
    m.seek(40);
    motion.to(a, 30);
    expect(v.parted?.has(a) ?? false).toBe(false);
    m.sync(m.timestamp + 90);
    m.probe(a);
    m.probe(b);
    // `a` as the retarget asked, and `b` as it was met above, before the branch began.
    expect([a, b].map((s) => v.subjects.get(s)?.delay)).toEqual([80, 20]);
    expect(m.probe(a).x).toBeGreaterThan(0);
  });

  it('keeps the shared answer when an unrecorded fork is followed by an earlier fork', () => {
    const { m, motion, v, says } = ahead(80);
    const t = (m as Mixer<Part, Pose>).transport;
    says.fails = true;
    expect(() => motion.to(a, 30)).toThrow('stagger');
    says.fails = false;
    expect(nextStamp(t)?.stagger).toBeDefined();
    m.seek(40);
    expect(nextStamp(t)?.stagger).toBeDefined();
    m.sync(m.timestamp + 5);
    m.call('earlier', () => {});
    m.seek(40);
    const original = m.tape?.branches().find(({ label }) => label === 'later');
    expect(original).toBeDefined();
    m.tape?.switchBranch(original?.id as number);
    const journal = v.staggers;
    if (journal == null) throw new Error('missing stagger journal');
    expect(
      queuedOn(
        journal,
        b,
        branchAhead(t, nextStamp(t), undefined),
        (m as Mixer<Part, Pose>).slot,
        v.id,
      ).map(({ delay }) => delay),
    ).toContain(20);
    m.sync(m.timestamp + 30);
    m.probe(b);
    expect(v.subjects.get(b)?.delay).toBe(20);
  });
});

it.each(['seek', 'sync'] as const)(
  'leaves a sibling branch’s stagger answers intact when a fade ends by %s',
  (by) => {
    const m = mix<Part, Pose>(K, kept());
    let delay = 0;
    m.sync(0);
    const h = m.cue({ patch: drift(), stagger: () => delay });
    const v = voiceOf(h);
    m.probe(a);
    m.sync(40);
    h.fade({ subject: a, over: 100 });
    m.sync(80);
    m.sync(140);
    m.sync(150);
    m.announce('first branch');
    m.seek(80);
    m.sync(m.timestamp + 50);
    m.drop(a);
    delay = 20;
    m.probe(a);
    expect(v.subjects.get(a)?.delay).toBe(20);
    m.seek(80);
    const first = m.tape?.branches().find(({ label }) => label === 'announce');
    const second = m.tape?.branches().find(({ label }) => label === 'drop');
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    m.tape?.switchBranch(first?.id as number);
    if (by === 'seek') m.seek(140);
    else m.sync(m.timestamp + 60);
    expect(v.staggers?.queued(a).some((entry) => entry.delay === 20)).toBe(false);
    m.seek(80);
    m.tape?.switchBranch(second?.id as number);
    m.probe(b);
    expect(v.staggers?.queued(a).map((entry) => (entry.leaves ? 'left' : entry.delay))).toEqual([
      'left',
      20,
    ]);
  },
);

it.each(['seek', 'sync'] as const)(
  'reuses a grouped cue’s recorded stagger answers by %s',
  (by) => {
    const m = mix<Part, Pose>(K, kept());
    const { asks, stagger } = asking();
    const p = drift();
    let h: Handle<Part> | undefined;
    m.sync(0);
    m.sync(100);
    m.call('cue', () => {
      h = m.cue({ patch: p, stagger });
    });
    m.sync(200);
    m.probe(a);
    const original = h === undefined ? undefined : voiceOf(h).subjects.get(a)?.delay;
    expect(original).toBe(40);
    m.seek(0);
    if (by === 'seek') m.seek(200);
    else m.sync(m.timestamp + 200);
    m.probe(a);
    expect(h === undefined ? undefined : voiceOf(h).subjects.get(a)?.delay).toBe(original);
    expect(asks).toEqual([a]);
  },
);

it('restores a saved branch’s stagger answers after its voice is paged out and back', async () => {
  const store = memoryStore();
  let delay = 0;
  const p = patch<Part, Pose, { x: number }>(400, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
    pack: (s) => s,
    unpack: (s) => s as { x: number },
  });
  const spec = { patch: p, loop: false, stagger: () => delay };
  const m = mix<Part, Pose>(K, {
    history: { ms: 100, every: 50, tape, store, revive: () => spec },
    name: 'paged stagger',
    keyOf: (s) => s.id,
  });
  m.sync(0);
  const h = m.cue({ ...spec, as: { kind: 'staggered', data: null } });
  m.probe(a);
  m.sync(80);
  m.sync(130);
  m.drop(a);
  delay = 20;
  m.probe(b);
  expect(voiceOf(h).subjects.get(b)?.delay).toBe(20);
  m.seek(80);
  m.sync(m.timestamp + 30);
  m.announce('replacement');
  delay = 60;
  for (const at of [140, 200, 400, 550, 700, 900]) {
    m.sync(m.timestamp + at - m.now);
    m.probe(a);
  }
  expect([...store.held.values()].some((page) => page.stream === 'voice')).toBe(true);
  await m.prepare(80);
  m.seek(80);
  const saved = m.tape?.branches().find(({ label }) => label === 'drop');
  expect(saved).toBeDefined();
  m.tape?.switchBranch(saved?.id as number);
  m.seek(140);
  m.probe(b);
  expect(voiceOf(h).subjects.get(b)?.delay).toBe(20);
});

it('keeps the stagger journal bounded when repeatedly detaching a branch at one frame', () => {
  const journal = new Staggers<string>();
  journal.give('common', 0, 1, 10, -1);
  journal.give('future', 40, 2, 20, -1, -1, { k: 1, t: 40, u: 2, seq: 2 });
  journal.back(1);
  for (let i = 0; i < 128; i++) {
    const future = journal.fork({ k: 1, t: 0, u: 1, seq: 1 });
    expect(future).toBeDefined();
    if (future !== undefined) journal.rejoin(future);
  }
  expect(journal.next('future')).toBe(20);
  const slots = Reflect.get(journal, 'list') as unknown[];
  expect(slots.length).toBeLessThan(34);
});

it('preserves a remade stagger answer before its pending departure when filing history', () => {
  const journal = new Staggers<string>();
  const first = { k: 1, t: 20, u: 2, seq: 2 };
  const drop = { k: 1, t: 40, u: 3, seq: 3 };
  const next = { k: 1, t: 60, u: 4, seq: 4 };
  journal.give('a', 20, 2, 20, -1, -1, first);
  journal.leave('a', 40, 3, -1, -1, false, drop);
  journal.give('a', 60, 4, 40, -1, -1, next);
  journal.back(1);
  journal.meet('a', 20, 2, 20, -1, -1, first);
  journal.back(1);
  expect(journal.next('a')).toBe(20);

  const restored = Staggers.unpack(
    journal.pack((subject) => subject),
    (key) => key,
  );
  expect(restored.next('a')).toBe(20);

  const future = journal.fork({ k: 0, t: 0, u: 1, seq: 1 });
  if (future === undefined) throw new Error('expected a detached future');
  journal.rejoin(future);
  expect(journal.next('a')).toBe(20);
});

it.each([false, true])(
  'uses the standing stagger even before a subject starts (history=%s)',
  (history) => {
    const m = mix<Part, Pose>(K, history ? kept() : {});
    let inside = false;
    let asks = 0;
    m.sync(0);
    const v = voiceOf(
      m.cue({
        patch: saw,
        stagger(subject) {
          asks++;
          if (inside) return 150;
          inside = true;
          m.probe(subject);
          inside = false;
          return 20;
        },
      }),
    );
    const engine = m as unknown as Mixer<Part, Pose>;
    expect(delayAhead(engine, v, a, true)).toBe(150);
    expect(v.subjects.get(a)?.delay).toBe(150);
    expect(delayAhead(engine, v, a, false)).toBe(150);
    expect(asks).toBe(2);
  },
);

it('releases the unprobed revival’s journal when its voice expires', () => {
  const m = mix<Part, Pose>(K, kept(100));
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const h = m.cue({ patch: motion, stagger: () => 20 });
  m.sync(40);
  m.probe(a);
  h.fade({ subject: a, over: 0 });
  motion.to(a, 30);
  h.fade({ over: 0 });
  for (let t = 50; t <= 400; t += 50) m.sync(t);
  const engine = m as unknown as Mixer<Part, Pose>;
  expect(engine.gone).not.toContain(voiceOf(h));
  expect(engine.staggerJournals.size).toBe(0);
});

it('expires history-free trace reservations on sync and keeps adopted ones', () => {
  const m = mix<Part, Pose>(K);
  let delay = 20;
  m.sync(0);
  const v = voiceOf(m.cue({ patch: saw, stagger: () => delay }));
  const engine = m as unknown as Mixer<Part, Pose>;
  expect(delayAhead(engine, v, a, 'trace')).toBe(20);
  expect(delayAhead(engine, v, b, 'trace')).toBe(20);
  expect(delayAhead(engine, v, b, true)).toBe(20);
  delay = 40;
  expect(delayOf(engine, v, a)).toBe(20);
  m.sync(50);
  expect(delayOf(engine, v, a)).toBe(40);
  expect(delayOf(engine, v, b)).toBe(20);
});

it('does not ask a named stagger about an excluded subject on a motion write', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
  m.sync(0);
  m.cue({
    patch: motion,
    subjects: [a],
    stagger: (subject) => {
      expect(subject).toBe(a);
      return 0;
    },
  });
  m.sync(10);
  motion.set(b, 50);
  m.cue({ patch: motion, subjects: [b] });
  m.sync(20);
  expect(m.probe(b).x).toBe(50);
});

it('restores a trace reservation after rolling back its adoption', () => {
  const journal = new Staggers<string>();
  journal.hold('a', 10, 1, 20, -1, -Infinity, true);
  const restore = journal.save();
  journal.retainReservation('a');
  restore();
  journal.prune(100);
  expect(journal.next('a')).toBeUndefined();
});

it.each([
  ['timing', (m: Mixer<Part, Pose>, v: Voice<Part, Pose>) => delayAhead(m, v, a, true)],
  ['meeting', (m: Mixer<Part, Pose>, v: Voice<Part, Pose>) => delayOf(m, v, a)],
  ['GPU planning', (m: Mixer<Part, Pose>, v: Voice<Part, Pose>) => delayAheadUnmet(m, v, a)],
] as const)('keeps nested stagger reservations during %s', (_mode, read) => {
  for (const opts of [undefined, kept()]) {
    const m = mix<Part, Pose>(K, opts) as unknown as Mixer<Part, Pose>;
    let nested = false;
    const v = voiceOf(
      m.cue({
        patch: saw,
        stagger: () => {
          if (nested) return 20;
          nested = true;
          expect(delayAhead(m, v, a, true)).toBe(20);
          return 40;
        },
      }),
    );
    expect(read(m, v)).toBe(20);
    m.sync(50);
    m.probe(a);
    expect(v.subjects.get(a)?.delay).toBe(20);
  }
});

it('keeps paged stagger answers by clock time on a coarse sample grid', () => {
  const journal = new Staggers<string>();
  const place = { k: -Infinity, t: 150, u: 150, seq: 2 };
  journal.give('a', 0, 2, 20, 50, -Infinity, place);
  journal.hold('b', 0, 2, 40, 50, -Infinity, true, false, place);
  const restored = Staggers.unpack(
    journal.pack((key) => key),
    (key) => key,
  );
  restored.prune(60);
  restored.back(1);
  expect(restored.take('a')).toBe(20);
  expect(journal.next('b')).toBe(40);
});

it('restores a dropped run from a retired patch and refuses to project the drop', () => {
  const m = mix<Part, Pose>(K, kept(100));
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 1000 });
  m.sync(0);
  const h = m.cue({ patch: motion, subjects: [a] });
  m.probe(a);
  h.fade({ over: 0 });
  for (const t of [50, 100, 150, 200, 250]) m.sync(t);
  expect((m as unknown as Mixer<Part, Pose>).gone).not.toContain(voiceOf(h));
  const before = m.seq;
  expect(motion.read(a, 20)).toBeDefined();
  m.sync(300);
  m.drop(a);
  expect(motion.read(a, 20)).toBeUndefined();
  m.seek({ frame: before });
  expect(motion.read(a, 20)).toBeDefined();
  expect(() => m.project(350).probe(a)).toThrow(/drop of a subject a motion patch holds/);
});

it('restores paged stagger answers on an ongoing voice', async () => {
  const store = memoryStore();
  const { stagger, asks } = asking();
  const m = mix<Part, Pose>(K, {
    history: { ms: 100, every: 20, tape, store },
    keyOf: (s) => s.id,
  });
  m.sync(0);
  const h = m.cue({ patch: saw, stagger });
  m.sync(50);
  const before = m.seq;
  m.sync(100);
  m.probe(a);
  expect(voiceOf(h).subjects.get(a)?.delay).toBe(40);
  m.sync(150);
  m.drop(a);
  m.sync(200);
  m.probe(a);
  expect(voiceOf(h).subjects.get(a)?.delay).toBe(80);
  for (const t of [250, 300, 350, 400, 450]) m.sync(t);
  expect([...store.held.values()].some((page) => page.stream === 'stagger')).toBe(true);
  await m.prepare({ frame: before });
  m.seek({ frame: before });
  expect(m.project(120).probe(a).x).toBeCloseTo(12);
  m.seek(120);
  m.probe(a);
  expect(voiceOf(h).subjects.get(a)?.delay).toBe(40);
  m.seek(220);
  m.probe(a);
  expect(voiceOf(h).subjects.get(a)?.delay).toBe(80);
  expect(asks).toEqual([a, a]);
});

it('does not retain completed stagger stays in discarded paused frames', () => {
  const m = mix<Part, Pose>(K, kept(100));
  m.sync(0);
  const h = m.cue({ patch: saw, stagger: () => 0 });
  m.sync(20);
  m.rate = 0;
  for (let t = 30; t <= 1800; t += 10) {
    const subject = { id: String(t) };
    m.sync(t);
    m.probe(subject);
    m.drop(subject);
  }
  expect(voiceOf(h).staggers?.size).toBeLessThan(100);
});

it('releases sleeping writes when a history-free motion subject is dropped', () => {
  const m = mix<Part, Pose>(K);
  const motion = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100 });
  m.cue({ patch: motion });
  m.sync(0);
  m.probe(a);
  m.sync(1000);
  m.probe(a);
  expect(m.inert).toBe(true);
  motion.to(a, 20);
  motion.to(a, 30);
  const engine = m as unknown as Mixer<Part, Pose>;
  expect(engine.dozed).toHaveLength(2);
  m.drop(a);
  expect(engine.dozed).toBeNull();
});

it('retargets a shared run from its current value after reviving one voice', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.sync(0);
  m.cue({ patch: motion, subjects: [a] });
  const h = m.cue({ patch: motion, subjects: [a] });
  motion.set(a, 50, 0);
  m.sync(50);
  m.probe(a);
  const before = m.seq;
  m.sync(100);
  h.fade({ subject: a, over: 0 });
  m.sync(150);
  motion.to(a, 100, 150);
  m.sync(200);
  const live = m.probe(a).x;
  m.seek({ frame: before });
  expect(m.project(200).probe(a).x).toBeCloseTo(live);
});

it.each([undefined, kept(100)])(
  'keeps a shared stretch for an unseen delayed subject (%j)',
  (opts) => {
    const first = mix<Part, Pose>(K, opts);
    const second = mix<Part, Pose>(K, opts);
    const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 5000, ease: 'linear' });
    first.cue({ patch: motion });
    second.cue({ patch: motion, stagger: (subject) => (subject === a ? 800 : 0) });
    first.sync(0);
    second.sync(0);
    first.probe(a);
    second.probe(b);
    first.sync(500);
    motion.set(a, 50, 500);
    first.probe(a);
    first.sync(1000);
    second.sync(1000);
    expect(first.probe(a).x).toBeCloseTo(46);
    expect(second.probe(a).x).toBeCloseTo(0.4);
  },
);

it('shows a revived sleeping set only after its recorded wake', () => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100 });
  const h = m.cue({ patch: motion, subjects: [a, b] });
  m.sync(0);
  m.probe(a);
  m.probe(b);
  h.rate = 0;
  h.fade({ subject: a, over: 0 });
  m.sync(900);
  const before = m.seq;
  m.sync(1000);
  expect(m.inert).toBe(true);
  motion.set(a, 50);
  m.sync(1500);
  const live = m.probe(a).x;
  expect(live).toBe(50);
  m.seek({ frame: before });
  expect(m.project(1200).probe(a).x).toBe(0);
  expect(m.project(1500).probe(a).x).toBe(live);
});

it.each([false, true])('keeps a second fade through read-ahead (recorded wake=%s)', (recorded) => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 20, to: 20, ms: 100 });
  const h = m.cue({ patch: motion, subjects: [a, b] });
  m.sync(0);
  m.probe(a);
  m.probe(b);
  h.fade({ subject: a, over: 0 });
  m.sync(900);
  const before = m.seq;
  m.sync(1000);
  expect(m.inert).toBe(true);
  motion.set(a, 50);
  h.fade({ subject: a, over: 0 });
  expect(m.probe(a).x).toBe(0);
  if (recorded) m.sync(1500);
  m.seek({ frame: before });
  expect(m.project(1500).probe(a).x).toBe(0);
});

it.each(['project', 'replay'])('keeps the unseen subject’s delay through a sleeping %s', (mode) => {
  const m = mix<Part, Pose>(K, kept());
  const motion = tween<Part, Pose>('x', { from: 0, to: 0, ms: 100, ease: 'linear' });
  m.cue({ patch: motion, stagger: (subject) => (subject === b ? 1400 : 0) });
  m.sync(0);
  m.probe(a);
  m.sync(900);
  const before = m.seq;
  m.sync(1000);
  expect(m.inert).toBe(true);
  motion.set(b, 50);
  if (mode === 'project') {
    m.seek({ frame: before });
    expect(m.project(1550).probe(b).x).toBe(50);
  } else {
    m.sync(1550);
    expect(m.probe(b).x).toBe(50);
    m.seek({ frame: before });
    m.seek(1100);
    const engine = m as unknown as Mixer<Part, Pose>;
    expect(engine.dozed?.[0]?.change.firstUnclamped).toBe(-400);
    m.announce('branch before wake');
    m.sync(m.timestamp + 450);
    expect(m.probe(b).x).toBe(50);
  }
});

it.each([0, 1])(
  'keeps the first answer after an earlier drop of an unmet subject at rate %s',
  (rate) => {
    const m = mix<Part, Pose>(K, kept());
    const { stagger, asks } = asking();
    m.sync(0);
    const h = m.cue({ patch: saw, stagger });
    m.sync(100);
    m.probe(b);
    if (rate === 0) m.rate = 0;
    m.sync(160);
    const before = m.seq;
    m.sync(180);
    m.drop(a);
    m.sync(200);
    m.probe(a);
    expect(voiceOf(h).subjects.get(a)?.delay).toBe(80);
    m.sync(230);
    m.drop(a);
    m.sync(260);
    m.probe(a);
    expect(voiceOf(h).subjects.get(a)?.delay).toBe(120);
    m.seek({ frame: before });
    m.sync(m.timestamp + 40);
    m.probe(a);
    expect(voiceOf(h).subjects.get(a)?.delay).toBe(80);
    expect(asks).toEqual([b, a, a]);
  },
);

it('projects the current paused frame with its own stagger answer', () => {
  const m = mix<Part, Pose>(K, kept());
  let delay = 20;
  m.sync(0);
  m.cue({ patch: saw, stagger: () => delay });
  m.sync(100);
  m.rate = 0;
  m.sync(160);
  const before = m.seq;
  m.sync(180);
  const first = m.probe(a).x;
  m.sync(200);
  m.drop(a);
  delay = 80;
  m.sync(220);
  expect(m.probe(a).x).not.toBe(first);
  m.seek({ frame: before });
  expect(m.project(m.now).probe(a).x).toBe(first);
});

it('coalesces repeat retarget invalidations within a laned frame', () => {
  const m = mix<Part, Pose>(K, { lanes: true }) as unknown as Mixer<Part, Pose>;
  const motion = tween<Part, Pose>('x', { from: 0, to: 10, ms: 100 });
  m.cue({ patch: motion });
  m.sync(0);
  m.probe(a);
  for (let x = 0; x < 50; x++) motion.to(a, x);
  expect([...(m.unshown ?? [])]).toHaveLength(1);
  m.sync(50);
  expect(m.unshown).toBeNull();
});

it('releases precue stagger reservations when a history-free voice retires', () => {
  const m = mix<Part, Pose>(K) as unknown as Mixer<Part, Pose>;
  const v = voiceOf(m.cue({ patch: saw, loop: false, stagger: () => 20 }));
  expect(delayAhead(m, v, a, true)).toBe(20);
  expect(reservedDelay(m.transport, v, a)).toBe(20);
  m.sync(0);
  m.sync(250);
  m.sync(500);
  expect(v.ref.voice).toBeNull();
  expect(reservedDelay(m.transport, v, a)).toBeUndefined();
});

it('trims weak index scans after a burst and can delete during iteration', () => {
  const entries = new StraySubjects<number>();
  for (let i = 0; i < 500; i++) entries.add(i);
  for (let i = 0; i < 497; i++) entries.delete(i);
  expect([...entries]).toEqual([497, 498, 499]);
  const read = vi.spyOn(Numbers.prototype, 'subject');
  try {
    const seen = [];
    for (const i of entries) {
      entries.delete(i);
      seen.push(i);
    }
    expect(seen).toEqual([497, 498, 499]);
    expect(read).toHaveBeenCalledTimes(3);
    expect(entries.size).toBe(0);
  } finally {
    read.mockRestore();
  }
});

it('releases filed stagger answers when their branch is evicted', () => {
  let history: ReturnType<typeof tape> | undefined;
  const maker: TapeMaker = (adapter, opts) => {
    history = tape(adapter, opts);
    return history;
  };
  const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape: maker } }) as Mixer<Part, Pose>;
  m.sync(0);
  m.cue({ patch: saw, stagger: () => 20 });
  m.sync(40);
  m.sync(100);
  const retained = m.cue({ patch: saw, subjects: [b] });
  const t = m.transport;
  if (history === undefined) throw new Error('missing tape');
  const entry = stampEntry(t, history, history.undoDepth() - 1);
  m.probe(a);
  m.seek(40);
  m.sync(m.timestamp + 10);
  m.call('sibling', () => {});
  m.seek(40);
  const old = history.branches().find(({ current }) => !current);
  if (old === undefined) throw new Error('missing saved branch');
  expect(branchAhead(t, entry?.s, undefined)).toBeDefined();
  history.dropBranch?.(old.id);
  expect(branchAhead(t, entry?.s, undefined)).toBeUndefined();
  expect(retained.weightOf(b)).toBe(0);
});
