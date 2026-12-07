import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import { slew } from '../src/engine/mix/signals/follow.js';
import { transport } from '../src/engine/time/transport/transport.js';
import type { Handle, Mix, MixOptions } from '../src/types.js';
import { spring } from '../src/values/motion/motion.js';
import { keys, patch } from '../src/values/motion/patch.js';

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
const kept = (): MixOptions => ({ history: { ms: 100_000, every: 50, tape }, stepMs: 4 });

const wave = patch<Part, Pose>(400, (phase) => ({ x: Math.sin(phase * 2 * Math.PI) * 10 }), {
  writes: ['x'],
});
const saw = patch<Part, Pose>(200, (phase) => ({ x: phase * 30 }), { writes: ['x'] });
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

type Scene = (m: Mix<Part, Pose>, t: number, h: Record<string, Handle<Part>>) => void;
const frames: number[] = [];
for (let t = 0; t <= 800; t += 16) frames.push(t);
const probes = (m: { probe(s: Part): Pose }) =>
  [a, b].flatMap((s) => [m.probe(s).x, m.probe(s).gain]);

/** Plays a scene's calls after each frame's sync, keeping what each frame showed. */
function play(scene: Scene) {
  const m = mix<Part, Pose>(K, kept());
  const h: Record<string, Handle<Part>> = {};
  const poses = new Map<number, number[]>();
  const mixT = new Map<number, number>();
  for (const t of frames) {
    m.sync(t);
    scene(m, t, h);
    poses.set(t, probes(m));
    mixT.set(t, m.now);
  }
  return { m, poses, mixT };
}

/** Seeks back to `from` and reads ahead to every later frame, then plays on through them. */
function readsAhead(scene: Scene, from: number) {
  const run = play(scene);
  run.m.seek(run.mixT.get(from) as number);
  const depth = run.m.tape?.undoDepth();
  for (const f of frames.filter((f) => f > from)) {
    const got = probes(run.m.project(run.mixT.get(f) as number));
    const want = run.poses.get(f) as number[];
    for (let i = 0; i < got.length; i++)
      expect(got[i], `project(${f})`).toBeCloseTo(want[i] as number, 9);
  }
  expect(run.m.tape?.undoDepth()).toBe(depth);
  const last = frames[frames.length - 1] as number;
  for (const f of frames.filter((f) => f > from)) {
    run.m.sync(last + (f - from));
    expect(probes(run.m), `frame ${f}`).toEqual(run.poses.get(f));
  }
}

describe('a read ahead after a seek back', () => {
  it('plays cues, handle writes, a mute and a drop the tape holds', () =>
    readsAhead((m, t, h) => {
      if (t === 0) h.wave = m.cue({ patch: wave, fade: { in: 100, out: 150 } });
      if (t === 240) h.drift = m.cue({ patch: drift() });
      if (t === 256) h.ramp = m.cue({ patch: ramp, start: 300, loop: 2, fade: { out: 60 } });
      if (t === 304) (h.wave as { rate: number }).rate = 2;
      if (t === 352) (h.drift as { weight: number }).weight = 0.5;
      if (t === 400) h.wave?.fade({ over: 200 });
      if (t === 432) h.drift?.seek(100);
      if (t === 480) h.wave?.rise({ over: 50 });
      if (t === 528) m.drop(a);
      if (t === 560) h.ramp?.fade({ subject: b, over: 80 });
      if (t === 640) m.mute({ over: 100 });
    }, 208));

  it("plays the mix's rate changes, and a start the host gave by its own clock across them", () =>
    readsAhead((m, t, h) => {
      if (t === 96) h.ramp = m.cue({ patch: ramp, start: 196, loop: 2, freeze: 'both' });
      if (t === 304) m.rate = 2;
      if (t === 400) m.ramp(0.5, 100);
    }, 96));

  it('plays spring retargets and pushes, timed and not, and leaves the patch as it was', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    readsAhead((m, t) => {
      if (t === 0) m.cue({ patch: s });
      if (t === 96) s.to(a, 20, 500);
      if (t === 304) s.to(a, -40);
      if (t === 352) s.to(a, 60, 380);
      if (t === 400) s.push(b, 300);
    }, 208);
  });

  it('plays a cue under an owner, and a blend, made after the moment', () =>
    readsAhead((m, t, h) => {
      if (t === 0) h.wave = m.cue({ patch: wave });
      if (t === 256) {
        h.owner = m.owns({ fade: { in: 50 } });
        m.cue({ patch: drift(), owner: h.owner });
      }
      if (t === 320) m.blend([wave, saw], (s) => (s === a ? 0.25 : 1), { loop: true });
      if (t === 480) h.owner?.fade({ over: 100 });
    }, 208));

  it('meets a subject at the call that cued its voice, for a signal that keeps state', () =>
    readsAhead((m, t) => {
      if (t === 304) m.cue({ patch: wave, weight: slew(() => 1, { riseMs: 200, from: 0 }) });
      if (t === 400)
        m.cue({ patch: saw, start: 448, weight: slew(() => 0.5, { riseMs: 300, from: 0 }) });
    }, 208));

  it('reads every mix on a transport, an anchor across them answering', () => {
    const run = () => {
      const t = transport({ history: { ms: 100_000, tape } });
      const one = mix<Part, Pose>(K, { transport: t, name: 'one' });
      const two = mix<Part, Pose>(K, { transport: t, name: 'two' });
      const shown = new Map<number, number[]>();
      for (const f of frames) {
        t.sync(f);
        if (f === 256) one.cue({ patch: ramp, name: 'lead', score: 's' });
        if (f === 304)
          two.cue({ patch: wave, score: 's', anchor: { start: { of: 'lead', mark: 'end' } } });
        shown.set(f, [...probes(one), ...probes(two)]);
      }
      return { t, one, two, shown };
    };
    const r = run();
    r.t.seek(208);
    for (const f of frames.filter((f) => f > 208)) {
      const p = r.t.project(f);
      const got = [...probes(p.of(r.one)), ...probes(p.of(r.two))];
      const want = r.shown.get(f) as number[];
      for (let i = 0; i < got.length; i++)
        expect(got[i], `project(${f})`).toBeCloseTo(want[i] as number, 9);
    }
  });

  it('seeks forward onto a call the tape holds without landing its frame twice', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 160)
        h.ramp = m.cue({
          patch: ramp,
          fade: { in: 50, out: 150 },
          weight: 0.5,
          seek: 130,
          start: 208,
        });
      // The voice ended at 378 and is fading: a second landing at 512 would begin the fade again.
      if (t === 512) h.ramp?.rise({ over: 0 });
    };
    const run = play(scene);
    run.m.seek(96);
    run.m.seek(512);
    expect(probes(run.m)).toEqual(run.poses.get(512));
  });

  it('refuses a drop of a subject a motion patch holds, and leaves the tape holding it', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const m = mix<Part, Pose>(K, kept());
    m.cue({ patch: s });
    const shown = new Map<number, number[]>();
    for (const t of frames) {
      m.sync(t);
      if (t === 304) m.drop(a);
      shown.set(t, probes(m));
    }
    m.seek(208);
    expect(() => m.project(400)).toThrow(/tape holds a drop/);
    expect(probes(m.project(288))).toEqual(shown.get(288));
    m.seek(400);
    expect(probes(m)).toEqual(shown.get(400));
  });
});

describe('a read ahead past many known events', () => {
  it('meets voices starting many stops on as playing on does, a drop on the way', () =>
    readsAhead((m, t) => {
      if (t === 0) {
        m.cue({ patch: drift() });
        for (let k = 0; k < 12; k++)
          m.cue({
            patch: k % 2 === 0 ? saw : wave,
            start: 40 + 50 * k,
            fade: { in: 30 },
            loop: 2,
            freeze: k % 3 === 0 ? 'before' : undefined,
            stagger: k % 4 === 1 ? (s) => (s === a ? 0 : 25) : undefined,
          });
      }
      if (t === 304) m.drop(b);
      if (t === 400) m.cue({ patch: ramp, start: 480, weight: slew(() => 1, { riseMs: 100 }) });
    }, 16));

  // The wave rests at its start, 200, which no frame lands on: only a frame takes it out at rest.
  for (const lanes of [true, false])
    it(`takes a subject out at rest only where a frame finds it resting, not at a stop${lanes ? '' : ', without lanes'}`, () => {
      const run = (withWave: boolean) => {
        const m = mix<Part, Pose>(K, { ...kept(), lanes });
        m.sync(0);
        m.cue({ patch: drift() });
        if (withWave) m.cue({ patch: wave, start: 200 }).fade({ at: 'rest', deadline: 1000 });
        m.sync(16);
        m.probe(a);
        const ahead = m.project(208).probe(a).x;
        m.sync(208);
        return { ahead, played: m.probe(a).x };
      };
      const { ahead, played } = run(true);
      expect(ahead).toBe(played);
      // Play's first frame of the wave, 8 ms in, shows it.
      expect(played - run(false).played).toBeCloseTo(10 * Math.sin((8 / 400) * 2 * Math.PI), 9);
    });

  // The ramp rests at its start, the time of the call that cued it. A frame reading after the call
  // finds it resting there; one read before it leaves the ramp to the next frame, which does not.
  for (const lanes of [true, false])
    for (const before of [true, false])
      it(`takes a subject out at rest at a call's own time only where its frame read after the call${before ? '' : ', the frame read first'}${lanes ? '' : ', without lanes'}`, () => {
        const m = mix<Part, Pose>(K, { ...kept(), lanes });
        m.sync(0);
        m.probe(a);
        m.sync(16);
        if (!before) m.probe(a);
        m.cue({ patch: ramp }).fade({ at: 'rest', deadline: 1000 });
        if (before) m.probe(a);
        m.sync(48);
        const played = m.probe(a).gain;
        m.seek(0);
        expect(m.project(48).probe(a).gain).toBe(played);
        expect(played).toBe(before ? 1 : 1 - (0.8 * 32) / 300);
      });

  // The drop asks the saw's copy at its stop for b, so `carry` walks back to that copy, past the
  // copies at later stops (the ramp's cue makes one) that held nothing while the saw waited.
  it('meets a voice from the stop a drop asked it at, past stops that never read it', () =>
    readsAhead((m, t) => {
      if (t === 0) {
        m.cue({ patch: drift() });
        m.cue({ patch: saw, start: 300 });
      }
      if (t === 96) m.drop(b);
      if (t === 160) m.cue({ patch: ramp, start: 200 });
    }, 16));

  // `target` reaches b only on its first ask, which the live mix made, so the read must take b's
  // record from the live voice, past the stops before the saw starts where no copy read it.
  it('meets a voice first read many stops on with the record the live voice holds', () => {
    let asked = 0;
    readsAhead((m, t) => {
      if (t === 0) {
        m.cue({ patch: drift() });
        m.cue({ patch: saw, start: 300, target: (s) => s === a || asked++ === 0 });
      }
      if (t === 96) m.cue({ patch: ramp, start: 120 });
      if (t === 160) m.cue({ patch: ramp, start: 200 });
      if (t === 224) m.cue({ patch: ramp, start: 250 });
    }, 32);
  });

  // Each ask answers anew, so a read ahead that asked again for a subject would place it elsewhere.
  it('asks `stagger` for no subject the live mix had asked, one dropped on the way included', () => {
    const asks: Part[] = [];
    const stagger = (s: Part) => {
      asks.push(s);
      return 40 * asks.length;
    };
    const run = play((m, t) => {
      if (t === 0) {
        m.cue({ patch: drift() });
        m.cue({ patch: saw, start: 300, stagger });
      }
      if (t === 96) m.drop(b);
      if (t === 160) m.cue({ patch: ramp, start: 200 });
    });
    run.m.seek(run.mixT.get(16) as number);
    for (const f of frames.filter((f) => f > 16))
      expect(probes(run.m.project(run.mixT.get(f) as number)), `project(${f})`).toEqual(
        run.poses.get(f),
      );
    expect(asks).toEqual([a, b]);
  });
});

describe('a read ahead restaging at a stop', () => {
  type P = { x: number };
  const KP = kit<P>({ x: sum() });
  const climb = (ms: number) => patch<unknown, P>(ms, (ph) => ({ x: 1 + ph }), { writes: ['x'] });

  it('keeps an around voice reading its plot after a call the tape holds', () => {
    const m = mix<{ id: number }, P>(KP, kept());
    const s = { id: 0 };
    m.plot([s, { id: 1 }], new Float64Array([0, 0, 1, 0]));
    let shown = -1;
    for (const t of [0, 16, 32, 48, 64]) {
      m.sync(t);
      if (t === 0)
        m.cue({ patch: climb(1000), weight: m.around({ x: 0, y: 0, r: 2 }), loop: true });
      if (t === 48) m.cue({ patch: climb(1000), weight: 0 });
      shown = m.probe(s).x;
    }
    m.seek(16);
    expect(m.project(64).probe(s).x).toBe(shown);
  });

  it('reads nothing of a subject at the moment of its instant fade on a voice cued on the way', () => {
    const m = mix<Part, Pose>(K, kept());
    let h: Handle<Part> | undefined;
    let shown = -1;
    for (const t of [0, 16, 32, 48, 64]) {
      m.sync(t);
      if (t === 32) h = m.cue({ patch: drift() });
      if (t === 64) h?.fade({ subject: a, over: 0 });
      shown = m.probe(a).x;
    }
    m.seek(16);
    expect(m.project(64).probe(a).x).toBe(shown);
  });

  it('starts a voice anchored after a fading span where play starts it', () => {
    const scene = (x: Mix<string, P>, t: number) => {
      if (t === 0) x.span({ name: 's', duration: 300, fade: { in: 100, out: 100 } });
      if (t === 160)
        x.cue({ patch: climb(1000), subjects: ['a'], anchor: { start: { after: 's' } } });
    };
    const played = mix<string, P>(KP, { stepMs: 4 });
    let shown = 0;
    for (let t = 0; t <= 352; t += 16) {
      played.sync(t);
      scene(played, t);
      shown = played.probe('a').x;
    }
    const ahead = mix<string, P>(KP, { stepMs: 4 });
    for (let t = 0; t <= 256; t += 16) {
      ahead.sync(t);
      scene(ahead, t);
      ahead.probe('a');
    }
    expect(ahead.project(352).probe('a').x).toBe(shown);
  });

  for (const lanes of [true, false])
    it(`holds a mix the tape drops on the way where it was dropped (lanes ${lanes})`, () => {
      const t = transport({ history: { ms: 100_000, tape } });
      const one = mix<Part, Pose>(K, { transport: t, lanes, stepMs: 4, name: 'one' });
      const two = mix<Part, Pose>(K, { transport: t, lanes, stepMs: 4, name: 'two' });
      let shown = -1;
      for (const at of [0, 16, 32, 48, 64, 96]) {
        t.sync(at);
        if (at === 0) {
          one.cue({ patch: drift() });
          two.cue({ patch: drift() });
        }
        if (at === 48) t.drop(two);
        shown = two.probe(a).x;
      }
      t.seek(16);
      expect(t.project(96).of(two).probe(a).x).toBe(shown);
    });

  it('meets afresh a subject faded out on the way and brought back by a retarget', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    readsAhead((m, t, h) => {
      if (t === 0) m.cue({ patch: drift() });
      if (t === 32) h.s = m.cue({ patch: s });
      if (t === 64) h.s?.fade({ subject: a, over: 0 });
      if (t === 128) s.to(a, 20);
      if (t === 192) s.push(a, 300);
    }, 16);
  });

  for (const seekAt of [96, 208])
    it(`brings back a child an owner kept quiet where a seek at ${seekAt} put its clock`, () =>
      readsAhead((m, t, h) => {
        if (t === 0) {
          h.o = m.owns({});
          m.cue({ patch: wave, loop: true, owner: h.o, subjects: [b] });
        }
        if (t === 64) {
          h.w = m.cue({ patch: wave, owner: h.o, loop: 2, fade: { in: 80, out: 80 } });
          (h.w as { rate: number }).rate = -1;
        }
        if (t === seekAt) h.w?.seek(336);
      }, 16));

  it('meets afresh a subject whose ramp out ended on the way, brought back by a set', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    readsAhead((m, t, h) => {
      if (t === 32) h.s = m.cue({ patch: s });
      if (t === 64) h.s?.fade({ subject: a, over: 100 });
      if (t === 224) s.set(a, 20);
    }, 16);
  });
});

describe('a read ahead of an untimed change to a subject no frame has met', () => {
  it('stamps it at the voice time it reads, as the first live read does, its voice staggered', () => {
    const run = () => {
      const m = mix<Part, Pose>(K, kept());
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      m.sync(0);
      m.cue({ patch: s, stagger: () => 100 });
      m.sync(50);
      s.set(a, 40);
      return m;
    };
    const want = run();
    want.sync(120);
    expect(run().project(120).probe(a).x).toBeCloseTo(want.probe(a).x, 9);
  });

  it('keeps it beside a later change a seek back replays', () => {
    const run = () => {
      const m = mix<Part, Pose>(K, kept());
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      for (const t of [0, 25, 50, 75, 100]) {
        m.sync(t);
        if (t === 0) m.cue({ patch: s });
        if (t === 50) s.set(a, 40);
        if (t === 100) s.to(a, 10, 300);
      }
      return m;
    };
    const want = run();
    want.sync(150);
    const m = run();
    m.seek(75);
    expect(m.project(150).probe(a).x).toBeCloseTo(want.probe(a).x, 9);
  });
});
