import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, mul, sum } from '../../../../src/engine/fold/channels.js';
import { BATCH_WIDTH } from '../../../../src/engine/fold/step-batches.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { slew } from '../../../../src/engine/mix/signals/follow.js';
import type { BookedHit, Handle, Mix, MixOptions, OwnerHandle } from '../../../../src/types.js';
import { spring } from '../../../../src/values/motion/motion.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';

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

const every = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let t = from; t <= to + 1e-9; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
};

type Handles = Record<string, Handle<Part>> & { o?: OwnerHandle<Part>; owner?: OwnerHandle<Part> };
type Scene = (m: Mix<Part, Pose>, t: number, h: Handles) => void;

/** Plays a scene frame by frame, the host making its calls at frame `t` only up to `until`. */
function play(
  scene: Scene,
  frames: number[],
  subjects: Part[],
  opts: MixOptions,
  until = Number.POSITIVE_INFINITY,
) {
  const m = mix<Part, Pose>(K, opts);
  const h: Handles = {};
  const poses = new Map<number, Pose[]>();
  for (const t of frames) {
    m.sync(t);
    if (t <= until) scene(m, t, h);
    poses.set(
      t,
      subjects.map((s) => ({ ...m.probe(s) })),
    );
  }
  return { m, h, poses };
}

const a = { id: 'a' };
const b = { id: 'b' };
const probes = (m: Mix<Part, Pose>) => [a, b].map((s) => ({ ...m.probe(s) }));

const busy: Scene = (m, t, h) => {
  if (t === 0) {
    h.wave = m.cue({ patch: wave, fade: { in: 100, out: 150 } });
    h.drift = m.cue({ patch: drift(), weight: slew(() => 1, { riseMs: 300 }) });
    h.ramp = m.cue({ patch: ramp, start: 200, loop: 2, fade: { out: 60 } });
  }
  if (t === 240) (h.wave as { rate: number }).rate = 2;
  if (t === 320) (h.drift as { weight: number }).weight = 0.5;
  if (t === 400) h.wave?.fade();
  if (t === 480) h.drift?.seek(100);
  if (t === 560) h.late = m.cue({ patch: wave, weight: 0.5 });
  if (t === 640) m.rate = 0.5;
};

const kept = (): MixOptions => ({
  history: { ms: 5000, every: 50, tape },
  stepMs: 4,
});

/**
 * Seeks a run back to the frame the host synced at `t`, mix time `at`, and plays it on, each frame
 * equal to what the run showed there.
 */
function replays(run: ReturnType<typeof play>, frames: number[], t: number, at = t) {
  run.m.seek(at);
  expect(probes(run.m)).toEqual(run.poses.get(t));
  const last = frames[frames.length - 1] as number;
  for (const f of frames.filter((f) => f > t)) {
    run.m.sync(last + (f - t));
    expect(probes(run.m)).toEqual(run.poses.get(f));
  }
}

/** Where `busy` puts the mix clock at host time `t`: its rate halves at 640. */
const busyAt = (t: number) => (t <= 640 ? t : 640 + (t - 640) / 2);

describe('seek', () => {
  for (const lanes of [true, false])
    it(`plays the host's calls again as it plays on from where it went back to${lanes ? '' : ', without lanes'}`, () => {
      const frames = every(0, 1200, 16);
      for (const t of [208, 400, 496, 592, 656]) {
        const run = play(busy, frames, [a, b], { ...kept(), lanes });
        replays(run, frames, t, busyAt(t));
      }
    });

  it('goes forward through what it recorded, as a sync would', () => {
    const frames = every(0, 1200, 16);
    const run = play(busy, frames, [a, b], kept());
    run.m.seek(208);
    run.m.seek(608);
    expect(probes(run.m)).toEqual(run.poses.get(608));
    run.m.seek(304);
    expect(probes(run.m)).toEqual(run.poses.get(304));
    for (const f of frames.filter((f) => f > 304)) {
      run.m.sync(1200 + (f - 304));
      expect(probes(run.m)).toEqual(run.poses.get(f));
    }
  });

  it('goes ahead of anything recorded as a sync to there would', () => {
    const m = mix<Part, Pose>(K, kept());
    const twin = mix<Part, Pose>(K, kept());
    for (const x of [m, twin]) {
      x.cue({ patch: drift() });
      x.cue({ patch: wave });
    }
    for (const t of every(0, 100, 20)) {
      m.sync(t);
      twin.sync(t);
      expect(probes(m)).toEqual(probes(twin));
    }
    m.seek(300);
    twin.sync(300);
    expect(probes(m)).toEqual(probes(twin));
    // The host's clock reads on from its last sync: 150 later is mix 350.
    m.sync(150);
    twin.sync(350);
    expect(probes(m)).toEqual(probes(twin));
  });

  it('needs history with a tape, reaches only as far as history keeps, and not before the first sync', () => {
    const plain = mix<Part, Pose>(K);
    plain.sync(0);
    expect(() => plain.seek(0)).toThrow(/history/);
    const untaped = mix<Part, Pose>(K, { history: { ms: 500 } });
    untaped.sync(0);
    expect(() => untaped.seek(0)).toThrow(/tape/);
    const m = mix<Part, Pose>(K, { history: { ms: 500, tape } });
    expect(() => m.seek(0)).toThrow(/never synced/);
    m.cue({ patch: wave, loop: true });
    for (const t of every(0, 1000, 100)) m.sync(t);
    expect(() => m.seek(400)).toThrow(/older/);
    expect(() => m.seek(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    m.seek(700);
    expect(m.probe(a).x).toBeCloseTo(-10, 9);
  });

  it('keeps the handles the host holds: a voice that left comes back on its own', async () => {
    const m = mix<Part, Pose>(K, kept());
    m.sync(0);
    const h = m.cue({ patch: wave, loop: false });
    const first = h.played;
    for (const t of every(0, 600, 20)) m.sync(t);
    expect(h.state).toBe('done');
    expect(await first).toBe(true);
    m.seek(200);
    expect(h.state).toBe('live');
    expect(m.voices()).toEqual([h]);
    // Settled after the moment it went back to, so it starts over.
    expect(h.played).not.toBe(first);
    let played: boolean | undefined;
    void h.played.then((p) => {
      played = p;
    });
    await Promise.resolve();
    expect(played).toBeUndefined();
    for (const t of every(620, 900, 20)) m.sync(t);
    await Promise.resolve();
    expect(played).toBe(true);
    expect(h.state).toBe('done');
  });

  it('holds a voice cued after the moment pending, and cues it again on its handle as the mix plays past', () => {
    const m = mix<Part, Pose>(K, kept());
    m.sync(0);
    m.cue({ patch: wave });
    m.sync(100);
    const later = m.cue({ patch: ramp });
    m.sync(200);
    const gain = m.probe(a).gain;
    m.seek(50);
    expect(later.state).toBe('pending');
    expect(m.voices()).toHaveLength(1);
    expect(m.probe(a).gain).toBe(1);
    // 150 of the host's ms later the mix reads 200, having cued it again at 100.
    m.sync(350);
    expect(later.state).toBe('live');
    expect(m.voices()).toEqual([m.voices()[0], later]);
    expect(m.probe(a).gain).toBe(gain);
  });

  it('plays a spring retarget made after the moment again, and one made before it for later', () => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const scene: Scene = (m, t) => {
      if (t === 0) m.cue({ patch: s });
      if (t === 96) s.to(a, 20, 500);
      if (t === 304) s.to(a, -40);
      if (t === 400) s.push(b, 300);
    };
    const frames = every(0, 800, 16);
    replays(play(scene, frames, [a, b], kept()), frames, 208);
  });

  it('drops undrained events from after the moment, and sends them again as it plays past it', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs: 10 });
    const beat = patch<Part, Pose, { n: number }>(0, () => ({}), {
      writes: [],
      state: () => ({ n: 0 }),
      step: (s, _dt, _subject, setting) => {
        s.n++;
        if (s.n % 10 === 0) setting.send(s.n);
      },
    });
    m.cue({ patch: beat });
    for (const t of every(0, 300, 20)) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.drain().map((e) => e.timestamp)).toEqual([100, 200, 300]);
    for (const t of every(320, 400, 20)) {
      m.sync(t);
      m.probe(a);
    }
    m.seek(300);
    expect(m.drain()).toEqual([]);
    for (const t of every(420, 520, 20)) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.drain().map((e) => e.event)).toEqual([40]);
  });

  // Sends its count at every step.
  const counter = () =>
    patch<Part, Pose, { n: number }>(0, () => ({}), {
      writes: [],
      state: () => ({ n: 0 }),
      step: (s, _dt, _subject, setting) => {
        s.n++;
        setting.send(s.n);
      },
    });

  it('hands over once each event a later frame stamped before the moment, drained after it', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs: 10 });
    m.sync(0);
    m.cue({ patch: counter(), tags: ['count'] });
    m.cue({ patch: counter(), tags: ['other'] });
    for (const t of [0, 100, 200]) {
      m.sync(t);
      m.probe(a);
    }
    // A drain by tag leaves the other voice's events in the queue, each still with its frame.
    m.drain('other');
    // Between two frames: the one at 200 sent the steps from 110 on.
    m.seek(155);
    m.sync(245);
    m.probe(a);
    expect(m.now).toBe(200);
    expect(m.drain('count').map((e) => e.timestamp)).toEqual(every(10, 200, 10));
    expect(m.drain('other').map((e) => e.timestamp)).toEqual(every(110, 200, 10));
  });

  for (const stepMs of [10, undefined])
    it(`hands over once what a voice cued later in a pause sent (stepMs ${stepMs})`, () => {
      const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs });
      m.sync(0);
      m.sync(100);
      m.rate = 0;
      m.sync(110);
      const before = m.seq;
      m.sync(120);
      m.cue({ patch: counter(), start: 60 });
      m.probe(a);
      m.seek({ frame: before });
      expect(m.drain()).toEqual([]);
      for (const t of [130, 140, 150]) {
        m.sync(t);
        m.probe(a);
      }
      expect(m.drain().map((e) => e.timestamp)).toEqual(stepMs ? [70, 80, 90, 100] : [100]);
    });

  for (const pause of [false, true])
    it(`sends what waits on a second handle seek, sought back to before its read (${pause ? 'paused' : 'playing'})`, () => {
      const run = (seeks: boolean) => {
        const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 100, tape }, stepMs: 10 });
        let host = 0;
        const play = (ms: number, read = true) => {
          host += ms;
          m.sync(host);
          if (read) m.probe(a);
        };
        m.sync(0);
        const h = m.cue({ patch: counter() });
        play(50);
        play(50);
        if (pause) m.rate = 0;
        h.seek(50);
        play(20);
        // Read again only after the frame gone back to, so its steps are still to be sent.
        h.seek(30);
        play(20, false);
        const frame = m.seq;
        play(20);
        play(20);
        if (seeks) {
          m.seek({ frame });
          play(20);
          play(20);
        }
        return m.drain().map((e) => `${e.timestamp}:${e.event}`);
      };
      expect(run(true)).toEqual(run(false));
    });

  it('keeps what `at` sent in a later frame of a pause, which is held back by its stamp', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape } });
    const says = patch<Part, Pose>(
      0,
      (_p, _s, setting) => {
        setting.send('at');
        return {};
      },
      { writes: [] },
    );
    m.sync(100);
    m.rate = 0;
    m.sync(110);
    const before = m.seq;
    m.sync(120);
    m.cue({ patch: says });
    m.probe(a);
    m.seek({ frame: before });
    for (const t of [130, 140]) {
      m.sync(t);
      m.probe(a);
    }
    expect(m.drain().map((e) => e.event)).toEqual(['at']);
  });

  for (const lanes of [true, false])
    for (const how of ['seek', 'start', 'handle'] as const)
      it(`sends again an event stamped before the moment but first sent after it (${how}, lanes ${lanes})`, () => {
        // Sends once, 50 ms into a subject: a voice that reaches that before the moment sought, but
        // only in a frame after it, sends with a stamp from before it.
        const sender = patch<Part, Pose, { n: number }>(0, () => ({}), {
          writes: [],
          state: () => ({ n: 0 }),
          step: (st, dt, _s, setting) => {
            st.n += dt;
            if (st.n >= 50 && st.n - dt < 50) {
              m.probe(b);
              setting.send('half');
            }
          },
        });
        const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 50, tape }, stepMs: 4, lanes });
        let h: Handle<Part> | undefined;
        // Played again, the tape makes the calls.
        const frame = (host: number, t: number) => {
          m.sync(host);
          if (host !== t) {
            m.probe(a);
            return m.drain().map((e) => e.timestamp);
          }
          if (t === 0)
            m.cue({
              patch: patch<Part, Pose, object>(0, () => ({}), {
                writes: [],
                state: () => ({}),
                step: () => {},
              }),
              subjects: [b],
            });
          if (t === 0 && how === 'handle') h = m.cue({ patch: sender, subjects: [a] });
          if (t === 48) {
            if (how === 'seek') m.cue({ patch: sender, seek: 100, subjects: [a] });
            if (how === 'start') m.cue({ patch: sender, start: -60, subjects: [a] });
            if (how === 'handle') h?.seek(100);
          }
          m.probe(a);
          m.probe(b);
          return m.drain().map((e) => e.timestamp);
        };
        const sent = [0, 16, 32, 48, 64].map((t) => frame(t, t));
        expect(sent[3]).toHaveLength(1);
        expect(sent[3]?.[0]).toBeLessThan(32);
        m.seek(32);
        m.drain();
        expect([frame(80, 48), frame(96, 64)]).toEqual(sent.slice(3));
      });

  for (const lanes of [true, false])
    it(`sends again what a record put back steps after the moment, stamped before it (lanes ${lanes})`, () => {
      // Sends at each 50 ms of steps. Run back past the subject's start and turned forward after
      // the moment, its record catches up in one frame from where its start was, before the moment.
      // A second subject keeps the voice alive while the staggered subject runs past its start.
      const sender = patch<Part, Pose, { n: number }>(200, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (st, dt, _s, setting) => {
          const before = Math.floor(st.n / 50);
          st.n += dt;
          if (Math.floor(st.n / 50) !== before) setting.send(Math.floor(st.n / 50));
        },
      });
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, tape }, stepMs: 8, lanes });
      let h: Handle<Part> | undefined;
      const frame = (host: number, t: number) => {
        m.sync(host);
        if (host === t && t === 0)
          h = m.cue({
            patch: sender,
            subjects: [a, { id: 'unstaggered' }],
            seek: 130,
            rate: -1,
            stagger: (subject) => (subject === a ? 80 : 0),
          });
        if (host === t && t === 48) h?.ramp(0.5, 100);
        m.probe(a);
        return m.drain().map((e) => `${e.timestamp}:${e.event}`);
      };
      const ts = Array.from({ length: 20 }, (_, i) => i * 16);
      const sent = ts.map((t) => frame(t, t));
      // All four first sent at 208, the first stamped 56.
      expect(sent[13]).toEqual(['56:1', '104:2', '152:3', '200:4']);
      m.seek(80);
      m.probe(a);
      m.drain();
      const again = ts.slice(6).map((t, i) => frame(320 + 16 * i, t));
      expect(again).toEqual(sent.slice(6));
    });

  for (const lanes of [true, false])
    it(`sends again what a record rebuilt by a handle seek steps after the moment (lanes ${lanes})`, () => {
      const sender = patch<Part, Pose, { n: number }>(0, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (st, _dt, _s, setting) => {
          st.n++;
          if (st.n % 4 === 0) setting.send(st.n);
        },
      });
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 16, tape }, stepMs: 8, lanes });
      let h: Handle<Part> | undefined;
      const frame = (host: number, t: number) => {
        m.sync(host);
        if (host === t && t === 0) h = m.cue({ patch: sender, subjects: [a] });
        // Back to its start, its steps count from 0 again.
        if (host === t && t === 128) h?.seek(0);
        m.probe(a);
        return m.drain().map((e) => `${e.timestamp}:${e.event}`);
      };
      const ts = Array.from({ length: 16 }, (_, i) => i * 16);
      const sent = ts.map((t) => frame(t, t));
      m.seek(144);
      m.probe(a);
      m.drain();
      const again = ts.slice(10).map((t, i) => frame(256 + 16 * i, t));
      expect(again).toEqual(sent.slice(10));
    });

  for (const lanes of [true, false])
    it(`holds back what a record put back from before a handle seek steps up to play's count (lanes ${lanes})`, () => {
      const sender = patch<Part, Pose, { n: number }>(0, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (st, _dt, _s, setting) => {
          st.n++;
          if (st.n % 4 === 0) setting.send(st.n);
        },
      });
      // No copy kept between the handle seek and the moment sought.
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 1000, tape }, stepMs: 8, lanes });
      let h: Handle<Part> | undefined;
      const frame = (host: number, t: number) => {
        m.sync(host);
        if (host === t && t === 0) h = m.cue({ patch: sender, subjects: [a] });
        // Ahead, its steps count from 0 again and catch up in this frame.
        if (host === t && t === 64) h?.seek(200);
        m.probe(a);
        return m.drain().map((e) => `${e.timestamp}:${e.event}`);
      };
      const ts = Array.from({ length: 24 }, (_, i) => i * 16);
      const sent = ts.map((t) => frame(t, t));
      m.seek({ frame: 6 });
      m.probe(a);
      expect(m.drain()).toEqual([]);
      const again = ts.slice(6).map((t, i) => frame(384 + 16 * i, t));
      expect(again).toEqual(sent.slice(6));
    });

  for (const lanes of [true, false])
    it(`sends what a record put back steps after a handle seek made before its first read (lanes ${lanes})`, () => {
      const sender = patch<Part, Pose, { n: number }>(0, () => ({}), {
        writes: [],
        state: () => ({ n: 0 }),
        step: (st, _dt, _s, setting) => {
          st.n++;
          if (st.n % 4 === 0) setting.send(st.n);
        },
      });
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 1000, tape }, stepMs: 8, lanes });
      let h: Handle<Part> | undefined;
      for (const t of every(0, 368, 16)) {
        m.sync(t);
        if (t === 0) h = m.cue({ patch: sender, subjects: [a] });
        if (t === 64) h?.seek(200);
        m.probe(a);
      }
      m.drain();
      // Put back from before play's rebuild at 64, then sought to its start before any read.
      m.seek({ frame: 6 });
      h?.seek(0);
      const sent: unknown[] = [];
      for (const t of every(384, 448, 16)) {
        m.sync(t);
        m.probe(a);
        sent.push(...m.drain().map((e) => e.event));
      }
      expect(sent).toEqual([4, 8]);
    });

  for (const lanes of [true, false])
    it(`puts back a record faded at rest still at rest, so it steps where play's rose (lanes ${lanes})`, () => {
      // At rest on `a` only, so the voice lives on through `b`.
      const sender = patch<Part, Pose, { n: number }>(0, (_p, s) => ({ gain: s === a ? 1 : 0.5 }), {
        writes: ['gain'],
        state: () => ({ n: 0 }),
        step: (st, _dt, _s, setting) => {
          st.n++;
          if (st.n % 4 === 0) setting.send(st.n);
        },
      });
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 1000, tape }, stepMs: 8, lanes });
      let h: Handle<Part> | undefined;
      const frame = (host: number, t: number) => {
        m.sync(host);
        if (host === t && t === 0) h = m.cue({ patch: sender, subjects: [a, b] });
        // At rest from its next read, it stands still until the rise.
        if (host === t && t === 16) h?.fade({ at: 'rest' });
        if (host === t && t === 160) h?.rise();
        m.probe(a);
        m.probe(b);
        return m.drain().map((e) => `${(e.subject as Part).id}@${e.timestamp}:${e.event}`);
      };
      const ts = Array.from({ length: 14 }, (_, i) => i * 16);
      const sent = ts.map((t) => frame(t, t));
      m.seek(64);
      m.probe(a);
      m.probe(b);
      expect(m.drain()).toEqual([]);
      const again = ts.slice(5).map((t, i) => frame(224 + 16 * i, t));
      expect(again).toEqual(sent.slice(5));
    });

  it('brings back a subject faded out of a voice after the moment as it stood, until the fade plays again', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, tape }, stepMs: 5 });
    m.sync(0);
    const h = m.cue({ patch: drift() });
    for (const t of every(0, 200, 20)) {
      m.sync(t);
      m.probe(a);
    }
    m.sync(220);
    h.fade({ subject: a, over: 0 });
    m.sync(240);
    expect(m.probe(a).x).toBe(0);
    expect(h.weightOf(a)).toBe(0);
    m.seek(180);
    m.sync(245);
    // Its record is back; on a fixed grid it matches one played from the voice's start.
    const fresh = mix<Part, Pose>(K, { stepMs: 5 });
    fresh.sync(0);
    fresh.cue({ patch: drift() });
    fresh.sync(185);
    expect(m.probe(a).x).toBeCloseTo(fresh.probe(a).x, 9);
    expect(h.weightOf(a)).toBe(1);
    m.sync(285);
    expect(h.weightOf(a)).toBe(0);
  });

  it('puts the mix rate and announced marks back, and makes the later ones again', () => {
    const m = mix<Part, Pose>(K, kept());
    m.cue({ patch: wave });
    m.sync(0);
    m.sync(100);
    m.announce('cue');
    m.sync(200);
    m.rate = 0.5;
    m.announce('late');
    m.sync(300);
    m.seek(100);
    expect(m.rate).toBe(1);
    const named = () =>
      m
        .marks(0, 1000)
        .filter((k) => k.voice === undefined)
        .map((k) => k.name);
    expect(named()).toEqual(['cue']);
    // 150 ms of the host's clock later: mix 200 at rate 1, then 50 more at 0.5.
    m.sync(450);
    expect(m.rate).toBe(0.5);
    expect(named()).toEqual(['cue', 'late']);
    expect(m.probe(a).x).toBeCloseTo(Math.sin((225 / 400) * 2 * Math.PI) * 10, 9);
  });

  it('does not book again a hit before the moment that a later frame booked', () => {
    const m = mix<Part, Pose>(K, kept());
    const took: number[] = [];
    m.book({
      clock: () => m.timestamp,
      ahead: 0,
      late: 200,
      take(item) {
        if ('hit' in item) took.push(item.timestamp);
      },
    });
    m.sync(0);
    const hits = [50, 130, 180].map((at) => ({ at, event: at }));
    m.cue({ patch: wave, loop: false, hits });
    m.sync(100);
    m.sync(200);
    expect(took.splice(0)).toEqual([50, 130, 180]);
    // Between the two frames: the one at 200 booked the hit at 130.
    m.seek(155);
    m.sync(245);
    expect(m.now).toBe(200);
    expect(took).toHaveLength(1);
  });

  it('books hits after the moment again as the mix reaches them again', () => {
    const m = mix<Part, Pose>(K, kept());
    let host = 0;
    const took: { hit: BookedHit; canceled: boolean }[] = [];
    m.book({
      clock: () => host,
      ahead: 50,
      late: 40,
      take(item) {
        const t = { hit: item as BookedHit, canceled: false };
        if ('hit' in item) took.push(t);
        return {
          cancel: () => {
            t.canceled = true;
          },
        };
      },
    });
    const sync = (t: number) => {
      host = t;
      m.sync(t);
    };
    m.cue({
      patch: wave,
      loop: false,
      hits: [
        { at: 100, event: 'a' },
        { at: 300, event: 'b' },
      ],
    });
    for (const t of every(0, 200, 20)) sync(t);
    expect(took.map((t) => t.hit.event)).toEqual(['a']);
    m.seek(80);
    for (const t of every(220, 520, 20)) sync(t);
    expect(took.map((t) => [t.hit.event, t.hit.timestamp])).toEqual([
      ['a', 100],
      ['a', 220],
      ['b', 420],
    ]);
  });
});

describe('seek, branching', () => {
  const frames = every(0, 1200, 16);
  const weaker: Scene = (_m, t, h) => {
    if (t === 416) (h.drift as { weight: number }).weight = 0.2;
  };

  it('keeps the old future when the host makes a call after going back, and plays the new one', () => {
    const run = play(busy, frames, [a, b], kept());
    const ref = play(
      (m, t, h) => {
        if (t <= 400) busy(m, t, h);
        weaker(m, t, h);
      },
      frames,
      [a, b],
      kept(),
    );
    run.m.seek(400);
    run.m.sync(1216);
    weaker(run.m, 416, run.h);
    expect(probes(run.m)).toEqual(ref.poses.get(416));
    for (const f of frames.filter((f) => f > 416)) {
      run.m.sync(1200 + (f - 400));
      expect(probes(run.m)).toEqual(ref.poses.get(f));
    }
    // Back before the new call, the old future is there to pick.
    run.m.seek(408);
    const tape = run.m.tape;
    const branches = tape?.branches() ?? [];
    expect(branches.map((x) => [x.label, x.timestamp, x.current])).toEqual([
      ['seek', 480, false],
      ['weight', 416, true],
    ]);
    tape?.switchBranch((branches[0] as { id: number }).id);
    for (const f of frames.filter((f) => f > 408)) {
      run.m.sync(2000 + (f - 408));
      expect(probes(run.m)).toEqual(run.poses.get(f));
    }
  });
});

describe('seek, again and through owners', () => {
  it('goes back twice before a subject is read again, and plays on exactly', () => {
    const frames = every(0, 1200, 16);
    const run = play(busy, frames, [a, b], kept());
    run.m.seek(800);
    replays(run, frames, 304);
  });

  it('pulls what it probes after going back', () => {
    const live = play(busy, every(0, 800, 16), [a, b], kept());
    const x = new Float64Array(2);
    const gain = new Float64Array(2);
    live.m.pull([a, b], { x, gain });
    live.m.seek(400);
    live.m.sync(816);
    live.m.pull([a, b], { x, gain });
    expect([x[0], x[1]]).toEqual([live.m.probe(a).x, live.m.probe(b).x]);
    expect([gain[0], gain[1]]).toEqual([live.m.probe(a).gain, live.m.probe(b).gain]);
  });

  it('brings an owner back with its children, and has it play once they all have again', async () => {
    const m = mix<Part, Pose>(K, kept());
    m.sync(0);
    const o = m.owns({});
    const one = m.cue({ patch: wave, loop: false, owner: o });
    const two = m.cue({ patch: ramp, loop: false, owner: o });
    for (const t of every(20, 600, 20)) m.sync(t);
    expect([o.state, one.state, two.state]).toEqual(['done', 'done', 'done']);
    expect(await o.played).toBe(true);
    m.seek(350);
    // Under history, the child whose passes ran out stays with its owner, quiet, until it leaves.
    expect([o.state, one.state, two.state]).toEqual(['live', 'live', 'live']);
    let played: boolean | undefined;
    void o.played.then((p) => {
      played = p;
    });
    for (const t of every(620, 700, 20)) m.sync(t);
    await Promise.resolve();
    expect(played).toBe(true);
    expect([o.state, one.state, two.state]).toEqual(['done', 'done', 'done']);
  });

  it('brings back a child its owner kept quiet, which the owner turned back then runs back', () => {
    const m = mix<Part, Pose>(K, kept());
    m.sync(0);
    const o = m.owns({});
    const one = m.cue({ patch: ramp, loop: false, owner: o, start: 0, subjects: [a] });
    m.cue({ patch: ramp, loop: false, owner: o, start: 300, subjects: [b] });
    let at250 = Number.NaN;
    for (const t of every(20, 700, 10)) {
      m.sync(t);
      if (t === 250) at250 = m.probe(a).gain;
      m.probe(b);
    }
    expect([o.state, one.state]).toEqual(['done', 'done']);
    m.seek(450);
    expect([o.state, one.state, m.probe(a).gain]).toEqual(['live', 'live', 1]);
    o.rate = -1;
    // The host's clock reads on from 700, so mix 650 is host 900.
    for (const t of every(710, 900, 10)) m.sync(t);
    expect(m.probe(a).gain).toBeCloseTo(at250, 9);
  });

  it('cues an owner and its children again after going back before them', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 0) m.cue({ patch: drift() });
      if (t === 96) {
        h.o = m.owns({ rate: 2 });
        m.cue({ patch: wave, owner: h.o });
        m.cue({ patch: ramp, owner: h.o, loop: false });
      }
      if (t === 192) (h.o as { weight: number }).weight = 0.5;
    };
    const frames = every(0, 600, 16);
    replays(play(scene, frames, [a, b], kept()), frames, 48);
  });

  it('reads project by mix time, which a seek moves the host clock against', () => {
    const m = mix<Part, Pose>(K, kept());
    m.cue({ patch: wave });
    for (const t of every(0, 300, 20)) m.sync(t);
    m.seek(100);
    m.sync(320);
    const ahead = { ...m.project(260).probe(a) };
    m.sync(460);
    expect(m.probe(a)).toEqual(ahead);
  });
});

describe('seek, by mix time where voice time runs back', () => {
  /** A spring whose host makes `calls` at each frame, and the x it shows at each. */
  const sprung = (
    calls: (s: ReturnType<typeof spring<Part, Pose>>, h: Handle<Part>, t: number) => void,
  ) => {
    const s = spring<Part, Pose>('x', { from: 0, to: 100 });
    const frames = every(0, 800, 16);
    const run = play(
      (m, t, h) => {
        if (t === 0) h.s = m.cue({ patch: s });
        calls(s, h.s as Handle<Part>, t);
      },
      frames,
      [a, b],
      kept(),
    );
    replays(run, frames, 208);
  };

  it('plays a retarget made after the moment again, though a seek put its voice time before it', () =>
    sprung((s, h, t) => {
      if (t === 304) h.seek(0);
      if (t === 352) s.to(a, -40);
    }));

  it('keeps a retarget made before the moment, though a seek put its voice time after it', () =>
    sprung((s, h, t) => {
      if (t === 160) s.to(a, -40);
      if (t === 176) h.seek(0);
    }));

  it('plays a retarget made after the moment again for a subject no frame had met', () => {
    const c = { id: 'c' };
    const run = () => {
      const s = spring<Part, Pose>('x', { from: 0, to: 100 });
      const m = mix<Part, Pose>(K, kept());
      m.cue({ patch: s });
      for (const t of every(0, 400, 16)) {
        m.sync(t);
        if (t === 304) s.to(c, -40);
        m.probe(a);
      }
      return m;
    };
    const live = run();
    const ref = run();
    live.seek(208);
    for (const f of every(224, 800, 16)) {
      live.sync(400 + (f - 208));
      if (f >= 416) {
        ref.sync(f);
        expect(live.probe(c).x).toBe(ref.probe(c).x);
      }
    }
  });

  it('finds again whether a subject has rested, for a fade to rest', () => {
    const steps = patch<Part, Pose>(800, (p) => ({ x: p >= 0.5 ? 0 : 50 }), { writes: ['x'] });
    const frames = every(0, 640, 16);
    const run = () => {
      const m = mix<Part, Pose>(K, kept());
      m.sync(0);
      const h = m.cue({ patch: steps });
      h.fade({ at: 'rest' });
      const states = new Map<number, string>();
      for (const t of frames) {
        m.sync(t);
        m.probe(a);
        states.set(t, h.state);
      }
      return { m, h, states };
    };
    const live = run();
    const ref = run();
    expect(live.h.state).toBe('done');
    live.m.seek(304);
    for (const f of frames.filter((f) => f > 304)) {
      live.m.sync(640 + (f - 304));
      live.m.probe(a);
      expect(live.h.state).toBe(ref.states.get(f));
    }
  });

  it('keeps a subject that rested before the moment out, though it plays on from rest there', () => {
    // Up for the first 60% of each pass and at rest for the rest, so a subject that rested just
    // after the fade is moving again a frame or two after that.
    const hop = patch<Part, Pose>(
      1000,
      (p) => ({ x: p < 0.6 ? Math.sin((Math.PI * p) / 0.6) : 0 }),
      {
        writes: ['x'],
      },
    );
    const F = 1000 / 60;
    const parts = [0, 1, 2, 3, 4].map((i) => ({ id: `p${i}`, i }));
    const m = mix<Part & { i: number }, Pose>(K, { history: { ms: 8000, every: F, tape } });
    const h = m.cue({ patch: hop, loop: true, stagger: (p) => p.i * 170 });
    const seqs: number[] = [];
    const seen: number[][] = [];
    for (let k = 0; k <= 360; k++) {
      if (k * F >= 1900 && (k - 1) * F < 1900) h.fade({ at: 'rest', deadline: 2500 });
      m.sync(k * F);
      seqs[k] = m.seq;
      seen[k] = parts.map((p) => m.probe(p).x);
    }
    for (const k of [300, 200, 150, 144, 130, 120, 60]) {
      m.seek({ frame: seqs[k] as number });
      expect(parts.map((p) => m.probe(p).x)).toEqual(seen[k]);
    }
  });
});

describe('sync', () => {
  it('counts no time going back, as a rebase does', () => {
    const m = mix<Part, Pose>(K);
    m.sync(100);
    m.sync(50);
    expect(m.now).toBe(100);
    m.sync(100);
    expect(m.now).toBe(150);
    m.rebase();
    m.sync(20);
    m.sync(40);
  });

  it('plays on from exactly where a seek left the mix, across a rebase', () => {
    const frame = 1000 / 60;
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, tape } });
    let wall = frame;
    m.sync(wall);
    const first = m.seq;
    for (let i = 0; i < 3000; i++) {
      wall += frame;
      m.sync(wall);
    }
    m.sync(wall + 30);
    m.rebase();
    m.seek({ frame: first });
    m.sync(wall + frame);
    expect(m.now).toBe(frame);
    m.seek(m.now);
  });
});

describe('a call in the frame after a rebase', () => {
  const up = patch<Part, Pose>(1000, (ph) => ({ x: 1 + ph }), { writes: ['x'] });
  for (const lanes of [true, false])
    it(`plays again in that frame, not the one before it (lanes ${lanes})`, () => {
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, every: 50, tape }, stepMs: 4, lanes });
      const shown: number[] = [];
      const seqs: number[] = [];
      for (const h of [0, 16, 32, 48, 364, 380]) {
        if (h === 364) m.rebase();
        m.sync(h);
        if (h === 364) m.cue({ patch: up, subjects: [a] });
        seqs.push(m.seq);
        shown.push(m.probe(a).x);
      }
      expect(shown[3]).toBe(0);
      expect(shown[4]).toBe(1);
      m.seek({ frame: seqs[4] as number });
      expect(m.probe(a).x).toBe(shown[4]);
      m.seek({ frame: seqs[3] as number });
      expect(m.probe(a).x).toBe(shown[3]);
      m.seek(16);
      const again: number[] = [];
      for (const h of [396, 412, 428]) {
        m.sync(h);
        again.push(m.probe(a).x);
      }
      expect(again).toEqual([shown[2], shown[3], shown[5]]);
    });
});

describe('project', () => {
  it('reads by mix time, which a rebase leaves where it was', () => {
    const rise = keys<Part, Pose>(1000, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 100 } },
    ]);
    const m = mix<Part, Pose>(K, { history: { ms: 5000 } });
    m.cue({ patch: rise });
    m.sync(0);
    m.sync(200);
    m.rebase();
    m.sync(10_200);
    expect(m.probe(a).x).toBeCloseTo(20, 9);
    expect(m.project(200).probe(a).x).toBeCloseTo(20, 9);
    expect(m.project(100).probe(a).x).toBeCloseTo(10, 9);
  });
});

describe('seek back over a rise', () => {
  it('reads what playing straight through read, after a seek to before the cue', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 50, tape }, stepMs: 4 });
    let h: Handle<Part> | undefined;
    const seen = new Map<number, number>();
    for (const t of every(0, 700, 16)) {
      m.sync(t);
      if (t === 128) h = m.cue({ patch: wave, loop: 2, fade: { out: 60 }, start: 176 });
      if (t === 384 && h) h.rate = 3;
      // During the voice's own fade out at the end of its last pass.
      if (t === 640) h?.rise({ over: 60 });
      seen.set(t, m.probe({ id: 'a' }).x);
    }
    for (const t of [96, 320, 0, 256]) {
      m.seek(t);
      expect(m.probe({ id: 'a' }).x).toBeCloseTo(seen.get(t) as number, 9);
    }
  });
});

describe('seek, how sure', () => {
  const rising = () => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 100, tape } });
    m.cue({ patch: wave, weight: slew(() => 1, { riseMs: 600, from: 0 }) });
    for (const t of every(0, 480, 16)) {
      m.sync(t);
      m.probe(a);
    }
    return m;
  };

  it('says stepped for a slew a seek stepped on from a copy, and exact played straight', () => {
    const m = rising();
    expect(m.project(m.now).assess(a).x).toBe('exact');
    m.seek(240);
    expect(m.project(m.now).assess(a).x).toBe('stepped');
    m.probe(a);
    m.sync(560);
    m.probe(a);
    expect(m.project(m.now).assess(a).x).toBe('stepped');
  });

  it('says exact after a seek to the moment a copy was kept, with nothing stepped', () => {
    const m = rising();
    m.seek(224);
    expect(m.project(m.now).assess(a).x).toBe('exact');
  });
});

describe('read back to a frame a drop came in before anything read it', () => {
  it('shows the subject met afresh, as the frame did', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 50, tape } });
    const seen = new Map<number, number>();
    const seqs = new Map<number, number>();
    for (const t of every(0, 480, 16)) {
      m.sync(t);
      seqs.set(t, m.seq);
      if (t === 0)
        m.cue({ patch: ramp, loop: true, weight: slew(() => 1, { riseMs: 600, from: 0 }) });
      if (t === 320) m.drop(a);
      seen.set(t, m.probe(a).gain);
    }
    for (const t of [304, 320, 336]) {
      expect(m.project(t).probe(a).gain, `project(${t})`).toBeCloseTo(seen.get(t) as number, 9);
      expect(m.project({ frame: seqs.get(t) as number }).probe(a).gain).toBeCloseTo(
        seen.get(t) as number,
        9,
      );
    }
  });
});

describe('read back past a drop to a subject faded out of a voice that never met it', () => {
  const flat = patch<Part, Pose>(1000, () => ({ x: 7 }), { writes: ['x'] });
  /** Fades `a` out of a voice at 100 with nothing having read it, then drops it at 200. */
  const faded = (opts: MixOptions) => {
    const m = mix<Part, Pose>(K, { history: { ms: 5000, every: 50, tape }, ...opts });
    m.sync(0);
    const h = m.cue({ patch: flat });
    for (let t = 20; t <= 400; t += 20) {
      m.sync(t);
      if (t === 100) h.fade({ subject: a, over: 0 });
      if (t === 200) m.drop(a);
    }
    return m;
  };
  for (const lanes of [true, false]) {
    it(`finds it reached before the fade and gone after${lanes ? '' : ', lanes off'}`, () => {
      const m = faded({ lanes });
      expect(m.project(60).probe(a).x).toBe(7);
      expect(m.project(150).probe(a).x).toBe(0);
      m.seek(60);
      expect(m.probe(a).x).toBe(7);
    });
    it(`finds it gone after a seek to between the fade and the drop${lanes ? '' : ', lanes off'}`, () => {
      const m = faded({ lanes });
      m.seek(150);
      expect(m.probe(a).x).toBe(0);
    });
  }
});

describe('read back past a drop into a subject fading out of a voice', () => {
  const flat = patch<Part, Pose>(1000, () => ({ x: 8 }), { writes: ['x'] });
  for (const lanes of [true, false])
    for (const dropAt of [200, 400])
      it(`shows the ramp as played, dropped ${dropAt < 300 ? 'during' : 'after'} it${lanes ? '' : ', lanes off'}`, () => {
        const m = mix<Part, Pose>(K, { lanes, history: { ms: 5000, every: 50, tape } });
        const seen = new Map<number, number>();
        m.sync(0);
        const h = m.cue({ patch: flat });
        for (let t = 20; t <= 500; t += 20) {
          m.sync(t);
          if (t === 100) h.fade({ subject: a, over: 200 });
          if (t === dropAt) m.drop(a);
          seen.set(t, m.probe(a).x);
        }
        for (const t of [60, 140, 180, 260, 340].filter((t) => t < dropAt))
          expect(m.project(t).probe(a).x, `project(${t})`).toBeCloseTo(seen.get(t) as number, 9);
        m.seek(180);
        expect(m.probe(a).x).toBeCloseTo(seen.get(180) as number, 9);
      });
});

const kept100k = (): MixOptions => ({ history: { ms: 100_000, every: 50, tape }, stepMs: 4 });

/** The mix time at each host frame of `scene`. */
function mixTimes(scene: Scene, frames: number[]): Map<number, number> {
  const m = mix<Part, Pose>(K, kept100k());
  const h: Handles = {};
  const out = new Map<number, number>();
  for (const t of frames) {
    m.sync(t);
    scene(m, t, h);
    out.set(t, m.now);
  }
  return out;
}

/** Plays `scene` through, seeks back to the frame the host synced at `t` and plays on. */
function seeksBack(scene: Scene, t: number) {
  const frames = every(0, 1200, 16);
  const run = play(scene, frames, [a, b], kept100k());
  const ref = play(scene, frames, [a, b], kept100k());
  const at = mixTimes(scene, frames).get(t) as number;
  replays(run, frames, t, at);
  return { ref, at };
}

const projected = (m: Mix<Part, Pose>, at: number) => {
  const p = m.project(at);
  return [a, b].map((s) => ({ ...p.probe(s) }));
};

describe('seek and read back, by the frame a change was decided in', () => {
  it('keeps a voice whose fade was given a time before the moment but decided after it', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 64)
        h.v = m.cue({
          patch: wave,
          fade: { in: 50, out: 60 },
          freeze: 'before',
          start: m.now - 30,
        });
      if (t === 128) h.v?.fade({ over: 0, at: m.now - 40 });
    };
    const { ref, at } = seeksBack(scene, 96);
    expect(projected(ref.m, at)).toEqual(ref.poses.get(96));
  });

  it('keeps a voice a handle sought past its end after the moment', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 96) h.v = m.cue({ patch: wave, loop: false, fade: { in: 50 }, freeze: 'before' });
      if (t === 224) h.v?.seek(800);
    };
    const { ref } = seeksBack(scene, 96);
    expect(projected(ref.m, 160)).toEqual(ref.poses.get(160));
  });

  it('keeps a fade begun before its voice starts, so a later rise turns it', () => {
    seeksBack((m, t, h) => {
      if (t === 32)
        h.v = m.cue({
          patch: wave,
          loop: 2,
          fade: { out: 0 },
          freeze: 'after',
          start: m.now + 100,
        });
      if (t === 64) h.v?.fade({ over: 200, at: m.now - 40 });
      if (t === 320) h.v?.rise({ over: 150 });
    }, 96);
  });

  it('lands on the last frame at a mix time rate 0 held there', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 480) m.rate = 0;
      if (t === 576)
        h.v = m.cue({
          patch: drift(),
          loop: false,
          fade: { out: 60 },
          freeze: 'both',
          rate: 0.5,
          start: m.now + 100,
        });
      if (t === 640) m.rate = 1;
    };
    // Mix time 480 stands from the frame at 480 to the one at 640.
    const frames = every(0, 1200, 16);
    const run = play(scene, frames, [a, b], kept100k());
    expect(projected(run.m, 480)).toEqual(run.poses.get(640));
    replays(run, frames, 640, 480);
  });

  it('goes forward through frames rate 0 held at a mix time, to the last of them', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 480) m.rate = 0;
      if (t === 576) h.v = m.cue({ patch: drift(), loop: false, rate: 0.5, start: m.now });
      if (t === 640) m.rate = 1;
    };
    const run = play(scene, every(0, 800, 16), [a, b], kept100k());
    const ref = play(scene, every(0, 800, 16), [a, b], kept100k());
    run.m.seek(96);
    run.m.seek(480);
    expect(probes(run.m)).toEqual(ref.poses.get(640));
  });

  it('plays a call made while rate 0 held the clock again at its own frame', () => {
    seeksBack((m, t, h) => {
      if (t === 160) m.rate = 0;
      if (t === 224)
        h.v = m.cue({
          patch: wave,
          loop: false,
          fade: { out: 150 },
          weight: 0.5,
          rate: 2,
          start: m.now,
        });
      if (t === 320) m.rate = 2;
    }, 96);
  });

  it('finds the rate unset again before the frame that first set it', () => {
    seeksBack((m, t, h) => {
      if (t === 96)
        h.v = m.cue({ patch: wave, fade: { out: 60 }, freeze: 'before', start: m.now + 100 });
      if (t === 160) (h.v as { rate: number }).rate = 2;
      if (t === 192) m.rate = 0.5;
    }, 96);
  });

  it('lands at the end of a frame its calls changed, and leaves what follows to the next', () => {
    seeksBack((m, t, h) => {
      if (t === 512) {
        h.v = m.cue({
          patch: ramp,
          loop: false,
          fade: { out: 150 },
          weight: 0.5,
          rate: 2,
          start: m.now - 30,
        });
        h.v.seek(350);
      }
      if (t === 640) m.rate = 0.5;
    }, 512);
  });

  it('jumps a seek ahead past where rate 0 holds the clock, playing the calls on the way', () => {
    const line = patch<Part, Pose>(1000, (p) => ({ x: p * 1000 }), { writes: ['x'] });
    const m = mix<Part, Pose>(K, { history: { ms: 100_000, every: 50, tape } });
    m.sync(0);
    m.cue({ patch: line });
    for (let t = 20; t <= 300; t += 20) {
      m.sync(t);
      if (t === 100) m.rate = 0;
      if (t === 200) m.cue({ patch: line, weight: 0.5 });
    }
    m.seek(50);
    // The second voice, cued at mix time 100 while paused, is 50 ms in at half weight.
    m.seek(150);
    expect([m.now, m.probe(a).x, m.rate]).toEqual([150, 175, 0]);
    m.sync(320);
    expect([m.now, m.probe(a).x, m.rate]).toEqual([150, 175, 0]);
  });
});

describe('a voice clock moved outright', () => {
  it('fades in from where a handle seek put the voice origin', () => {
    seeksBack((m, t, h) => {
      if (t === 32)
        h.v = m.cue({
          patch: drift(),
          loop: false,
          fade: { in: 50, out: 150 },
          freeze: 'both',
          start: m.now + 48,
        });
      if (t === 64) m.rate = 0;
      if (t === 224) h.v?.seek(800);
      if (t === 480) m.rate = 2;
    }, 480);
  });

  it('reads the same projected ahead as played, once a pinned start moves its clock', () => {
    const scene: Scene = (m, t, h) => {
      if (t === 96) m.rate = 2;
      if (t === 320) m.rate = 0;
      if (t === 448)
        h.v = m.cue({
          patch: wave,
          loop: false,
          fade: { out: 150 },
          freeze: 'before',
          weight: 0.5,
          rate: 2,
          start: m.now - 30,
        });
      if (t === 512) h.v?.seek(100);
    };
    const full = play(scene, every(0, 800, 16), [a, b], kept100k());
    const early = play(scene, every(0, 656, 16), [a, b], kept100k());
    expect(projected(early.m, early.m.now)).toEqual(full.poses.get(672));
  });
});

describe.each([true, false])(
  'seek and read back over a subject leaving a voice, lanes %s',
  (lanes) => {
    const line = patch<Part, Pose>(1000, (phase) => ({ x: 1 + phase }), { writes: ['x'] });
    const made = () => mix<Part, Pose>(K, { ...kept(), lanes });
    const xs = (m: { probe(s: Part): Pose }) => [a, b].map((s) => m.probe(s).x);

    it('reaches a subject again that faded out before the voice had met it', () => {
      const m = made();
      const h = m.cue({ patch: line });
      for (const t of [50, 100]) {
        m.sync(t);
        m.probe(a);
      }
      h.fade({ subject: b, over: 0 });
      m.sync(200);
      expect(xs(m)).toEqual([1.2, 0]);
      expect(xs(m.project(60))).toEqual([1.06, 1.06]);
      m.seek(60);
      expect(xs(m)).toEqual([1.06, 1.06]);
      expect(h.weightOf(b)).toBe(1);
      // 100 of the host's ms later the mix reads 160, having faded it out again at 100.
      m.sync(300);
      expect(xs(m)).toEqual([1.16, 0]);
    });

    it('puts back the ramp a subject was leaving on, once the ramp has ended', () => {
      const m = made();
      const h = m.cue({ patch: line });
      const seen = new Map<number, number[]>();
      for (const t of [0, 100, 120, 140, 160, 200, 220]) {
        m.sync(t);
        seen.set(t, xs(m));
        if (t === 100) h.fade({ subject: b, over: 80 });
      }
      expect(seen.get(140)?.[1]).toBeCloseTo(1.14 * 0.5, 12);
      expect(seen.get(220)).toEqual([1.22, 0]);
      expect(xs(m.project(140))).toEqual(seen.get(140));
      m.seek(140);
      expect(xs(m)).toEqual(seen.get(140));
      m.sync(240);
      expect(xs(m)).toEqual(seen.get(160));
      m.sync(300);
      expect(xs(m)).toEqual(seen.get(220));
      expect(h.weightOf(b)).toBe(0);
    });

    it('reports no weight for a subject until it is probed again', () => {
      const m = made();
      const h = m.cue({ patch: line });
      for (const t of [50, 100, 150, 200]) {
        m.sync(t);
        xs(m);
        if (t === 100) h.weight = 0.4;
      }
      m.seek(60);
      m.seek(200);
      expect(h.weightOf(b)).toBe(0);
      m.probe(b);
      expect(h.weightOf(b)).toBe(0.4);
      expect(h.weightOf(a)).toBe(0);
    });
  },
);

describe('seek back to before a cue', () => {
  it('leaves the voice waiting for its cue whatever the host writes to its handle', () => {
    const m = mix<Part, Pose>(K, kept());
    m.sync(0);
    m.cue({ patch: wave });
    m.sync(100);
    const later = m.cue({ patch: ramp });
    m.sync(200);
    const gain = m.probe(a).gain;
    m.seek(50);
    later.weight = 0.5;
    later.rate = 2;
    later.seek(100);
    later.fade({ over: 100 });
    later.rise();
    expect(later.state).toBe('pending');
    expect(m.tape?.branches()).toHaveLength(1);
    m.sync(240);
    expect(later.state).toBe('pending');
    expect(m.probe(a).gain).toBe(1);
    // 150 of the host's ms after the seek the mix reads 200, having cued it again at 100.
    m.sync(350);
    expect(later.state).toBe('live');
    expect(later.weight).toBe(1);
    expect(m.probe(a).gain).toBe(gain);
  });
});

describe('a voice seek to a time that is not a number', () => {
  it('throws, leaving the voice where it was', () => {
    const m = mix<Part, Pose>(K);
    const p = { id: 'p' };
    const h = m.cue({ patch: wave, subjects: [p], loop: true });
    m.sync(100);
    const before = m.probe(p).x;
    expect(() => h.seek(Number.NaN)).toThrow(RangeError);
    expect(() => h.seek(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    m.sync(100);
    expect(m.probe(p).x).toBe(before);
  });
});

describe('seek back, forward past a voice ending, and back again', () => {
  it('finds the voice playing again each time', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    const p = { id: 'p' };
    m.sync(0);
    for (let t = 16; t <= 1000; t += 16) m.sync(t);
    const h = m.cue({ patch: wave, subjects: [p] });
    for (let t = 1016; t <= 2000; t += 16) m.sync(t);
    m.seek(1200);
    const x = m.probe(p).x;
    expect(h.state).toBe('live');
    // The forward seek plays the voice to its end; the seek after it goes back from there.
    m.seek(1700);
    expect(h.state).toBe('done');
    m.seek(1200);
    expect(h.state).toBe('live');
    expect(m.probe(p).x).toBe(x);
    m.seek(1300);
    expect(h.state).toBe('live');
  });
});

describe('a patch that takes to `setting.keep` partway', () => {
  // Open, in docs/TODO.md: the voice stays marked as keeping state, so its fade in counts from its
  // last seek. Clearing the mark alone breaks a seek forward past the frames that set it.
  it.fails('plays as it did before it kept any, sought back to then', () => {
    const owner = {};
    const late = patch<Part, Pose>(
      0,
      (_p, _s, setting) => {
        if (setting.elapsed > 250) setting.keep(owner, () => 1);
        return { gain: setting.weight };
      },
      { writes: ['gain'] },
    );
    const a = { id: 'a' };
    const m = mix<Part, Pose>(K, { history: { ms: 1e6, tape } });
    m.sync(0);
    const h = m.cue({ patch: late, fade: { in: 300 } });
    const live = new Map<number, number>();
    for (const t of every(0, 600, 50)) {
      m.sync(t);
      if (t === 100) h.seek(50);
      live.set(t, m.probe(a).gain);
    }
    m.seek(150);
    m.sync(650);
    expect(m.probe(a).gain).toBe(live.get(200));
  });

  it('keeps counting from a handle seek after a seek back and forward that read nothing', () => {
    const run = (seeks: boolean) => {
      const a = { id: 'a' };
      const m = mix<Part, Pose>(K, { history: { ms: 1e6, tape } });
      m.sync(0);
      const h = m.cue({
        patch: patch<Part, Pose>(0, () => ({ x: 1 }), { writes: ['x'] }),
        fade: { in: 300 },
        weight: slew(() => 1, { riseMs: 400, from: 0 }),
      });
      for (const t of [100, 150, 200]) {
        m.sync(t);
        m.probe(a);
      }
      if (seeks) {
        m.seek(50);
        m.seek(200);
      }
      h.seek(20);
      return [250, 300, 350].map((t) => {
        m.sync(t);
        return m.probe(a).x;
      });
    };
    expect(run(true)).toEqual(run(false));
  });
});

describe('a change made while the mix sleeps, sought back to its frame after the wake', () => {
  const a = { id: 'a' };
  /** Sleeps from 2000, changes there, wakes at 3000 and plays on; then again from the change. */
  const twice = (
    cue: (m: Mix<Part, Pose>) => () => void,
  ): { live: number[]; again: number[]; inert: boolean } => {
    const m = mix<Part, Pose>(K, { history: { ms: 1e6, tape } });
    m.sync(0);
    const change = cue(m);
    for (const t of [500, 1500, 2000]) {
      m.sync(t);
      m.probe(a);
    }
    const { inert, seq: frame } = m;
    change();
    const play = (from: number) =>
      [1000, 1100, 1200, 1300].map((d) => {
        m.sync(from + d);
        return m.probe(a).x;
      });
    const live = play(2000);
    m.seek({ frame });
    return { live, again: play(3300), inert };
  };
  const ramps = (ms: number, from = 0) =>
    keys<Part, Pose>(ms, [
      { at: 0, delta: { x: from } },
      { at: 1, delta: { x: 100 - from } },
    ]);

  it('counts a handle seek from the wake again', () => {
    const { live, again, inert } = twice((m) => {
      const h = m.cue({ patch: ramps(1000), freeze: 'after' });
      return () => h.seek(200);
    });
    expect(inert).toBe(true);
    expect(live).toEqual([20, 30, 40, 50]);
    expect(again).toEqual(live);
  });

  it('counts a rate from the wake again', () => {
    const { live, again, inert } = twice((m) => {
      const h = m.cue({ patch: ramps(1000), freeze: 'after' });
      return () => {
        h.seek(200);
        h.rate = 0.5;
      };
    });
    expect(inert).toBe(true);
    expect(again).toEqual(live);
  });

  it('releases an arc at the wake again', () => {
    const { live, again, inert } = twice((m) => {
      const arc = m.arc({ active: { patch: ramps(100), loop: false }, hold: 'open' });
      return () => arc.release();
    });
    expect(inert).toBe(true);
    expect(live).toEqual([0, 0, 0, 0]);
    expect(again).toEqual(live);
  });

  it('retargets a spring at the wake again', () => {
    const { live, again, inert } = twice((m) => {
      const s = spring<Part, Pose, number>('x', { from: 0, to: 0 });
      m.cue({ patch: s });
      return () => s.to(a, 50);
    });
    expect(inert).toBe(true);
    expect(new Set(live).size).toBeGreaterThan(1);
    expect(again).toEqual(live);
  });
});

it('restores capped steps only on frames that read the subject', () => {
  const m = mix<Part, Pose>(K, {
    lanes: false,
    stepMs: 10,
    maxDt: 20,
    history: { ms: 500, every: 200, tape },
  });
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose, { steps: number }>(
      0,
      (_phase, _subject, setting) => ({
        x: setting.state.steps,
      }),
      {
        writes: ['x'],
        state: () => ({ steps: 0 }),
        step: (state) => {
          state.steps++;
        },
      },
    ),
  });
  m.probe(a);
  for (let t = 10; t <= 120; t += 10) {
    m.sync(t);
    if (t === 100) expect(m.probe(a).x).toBe(2);
  }
  expect(m.probe(a).x).toBe(4);
  m.seek(100);
  expect(m.probe(a).x).toBe(2);
  m.sync(140);
  expect(m.probe(a).x).toBe(4);
});

it('takes sixty fixed steps under a one-second cap on a 60 Hz grid', () => {
  const m = mix<Part, Pose>(K, { lanes: false, stepMs: 1000 / 60, maxDt: 1000 });
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose, { steps: number }>(
      0,
      (_phase, _subject, setting) => ({ x: setting.state.steps }),
      {
        writes: ['x'],
        state: () => ({ steps: 0 }),
        step: (state) => {
          state.steps++;
        },
      },
    ),
  });
  expect(m.probe(a).x).toBe(0);
  m.sync(1000);
  expect(m.probe(a).x).toBe(60);
});

function countedSteps(
  opts: { maxDt?: number; historyMs?: number; frames?: boolean; reduce?: () => boolean } = {},
  step: (at: number, dt: number, weight: number) => number = () => 1,
) {
  const m = mix<Part, Pose>(K, {
    lanes: false,
    stepMs: 10,
    maxDt: opts.maxDt,
    reduce: opts.reduce,
    history: { ms: opts.historyMs ?? 500, every: 200, tape },
  });
  m.sync(0);
  const h = m.cue({
    catchUp: opts.frames ? 'frames' : 'exact',
    patch: patch<Part, Pose, { steps: number }>(
      0,
      (_, __, setting) => ({ x: setting.state.steps }),
      {
        writes: ['x'],
        state: () => ({ steps: 0 }),
        step: (state, dt, _subject, setting) => {
          state.steps += step(setting.timestamp, dt, setting.weight);
        },
      },
    ),
  });
  const count = () => m.probe(a).x;
  expect(count()).toBe(0);
  return { m, h, count };
}

it('does not invent intermediate reads before the first recorded fixed batch', () => {
  const { m, count } = countedSteps({ maxDt: 20 });
  for (let t = 10; t <= 120; t += 10) m.sync(t);
  m.seek(100);
  expect(count()).toBe(2);
});

it('replays only the completed part of a capped batch that threw', () => {
  let broken = true;
  const { m, count } = countedSteps({ maxDt: 20 }, (at) => {
    if (at === 100 && broken) throw new Error('step');
    return 1;
  });
  m.sync(100);
  expect(count).toThrow('step');
  broken = false;
  m.sync(120);
  expect(count()).toBe(3);
  m.sync(140);
  m.seek(120);
  expect(count()).toBe(3);
});

it('restores a read in the generation before a handle rebuild', () => {
  const { m, h, count } = countedSteps({ maxDt: 20 });
  for (let t = 10; t <= 120; t += 10) {
    m.sync(t);
    if (t === 100) expect(count()).toBe(2);
  }
  h.seek(0);
  count();
  m.seek(100);
  expect(count()).toBe(2);
});

it('restores recorded batches before stepping the first new frame after a seek', () => {
  const { m, count } = countedSteps({ maxDt: 20 });
  for (const [time, steps] of [
    [40, 2],
    [80, 4],
    [100, 6],
    [120, 8],
  ] as const) {
    m.sync(time);
    expect(count()).toBe(steps);
  }
  m.seek(100);
  m.sync(160);
  expect(count()).toBe(8);
});

it('restores the weights that historical steps received', () => {
  const { m, h, count } = countedSteps({ maxDt: 20 }, (_, __, weight) => weight);
  h.weight = 0.5;
  m.sync(40);
  expect(count()).toBe(0.5);
  h.weight = 1;
  m.sync(80);
  expect(count()).toBe(3);
  m.sync(100);
  m.seek(80);
  expect(count()).toBe(3);
});

it('restores one reduced callback in place of its fixed ticks', () => {
  let reduced = false;
  const { m, count } = countedSteps({ maxDt: 20, reduce: () => reduced }, (_, dt) =>
    dt === Infinity ? 100 : 1,
  );
  reduced = true;
  m.sync(43);
  expect(count()).toBe(100);
  reduced = false;
  m.sync(50);
  expect(count()).toBe(101);
  m.sync(60);
  m.seek(50);
  expect(count()).toBe(101);
});

it('retries a reduced callback that throws while replaying fixed steps', () => {
  let reduced = false;
  let fail = false;
  const { m, count } = countedSteps({ maxDt: 20, reduce: () => reduced }, (_, dt) => {
    if (dt !== Infinity) return 1;
    if (fail) {
      fail = false;
      throw new Error('reduced step');
    }
    return 100;
  });
  reduced = true;
  m.sync(43);
  expect(count()).toBe(100);
  reduced = false;
  m.sync(50);
  expect(count()).toBe(101);
  m.sync(60);
  m.seek(50);
  fail = true;
  expect(count).toThrow('reduced step');
  expect(count()).toBe(101);
});

it.each([false, true])(
  'restores the read timestamp at a frozen endpoint (reduced: %s)',
  (restoreReduced) => {
    let reduced = false;
    const m = mix<Part, Pose>(K, {
      lanes: false,
      stepMs: 10,
      reduce: () => reduced,
      history: { ms: 500, every: 200, tape },
    });
    m.sync(0);
    m.cue({
      loop: false,
      freeze: 'after',
      patch: patch<Part, Pose, { at: number }>(25, (_, __, setting) => ({ x: setting.state.at }), {
        writes: ['x'],
        state: () => ({ at: 0 }),
        step: (state, _dt, _subject, setting) => {
          state.at = setting.timestamp;
        },
      }),
    });
    expect(m.probe(a).x).toBe(0);
    reduced = true;
    m.sync(30);
    expect(m.probe(a).x).toBe(30);
    reduced = restoreReduced;
    m.sync(60);
    m.sync(90);
    m.seek(restoreReduced ? 60 : 30);
    expect(m.probe(a).x).toBe(30);
  },
);

it('steps a new branch with its own weight', () => {
  const { m, h, count } = countedSteps({}, (_, __, weight) => weight);
  m.sync(50);
  expect(count()).toBe(5);
  m.seek(0);
  h.weight = 0.5;
  m.sync(100);
  expect(count()).toBe(1.25);
});

it.each([false, true])(
  'catches up retained unread frames after the last recorded batch (read in gap: %s)',
  (read) => {
    const { m, count } = countedSteps({ maxDt: 20, frames: true });
    for (let t = 10; t <= 120; t += 10) {
      m.sync(t);
      if (read && t === 40) expect(count()).toBe(4);
    }
    m.seek(100);
    expect(count()).toBe(10);
  },
);

it('replays a catch-up read after the intervening frames expired', () => {
  const { m, count } = countedSteps({ maxDt: 20, historyMs: 150, frames: true });
  for (let t = 10; t <= 250; t += 10) {
    m.sync(t);
    if (t === 100) expect(count()).toBe(10);
  }
  m.seek(100);
  expect(count()).toBe(10);
});

it('keeps fixed-step history bounded when the sampler always throws', () => {
  const m = mix<Part, Pose>(K, {
    lanes: false,
    stepMs: 10,
    maxDt: 20,
    history: { ms: 50, every: 20, tape },
  }) as Mixer<Part, Pose>;
  m.cue({
    patch: patch<Part, Pose>(
      0,
      () => {
        throw new Error('sampler');
      },
      {
        writes: ['x'],
        step: () => {},
      },
    ),
  });
  for (let t = 0; t <= 1000; t += 10) {
    m.sync(t);
    expect(() => m.probe(a)).toThrow('sampler');
  }
  const held = m.chains.get(a);
  expect(held?.snaps?.length).toBeGreaterThan(1);
  const log = held === undefined ? undefined : m.stepBatches?.get(held)?.at(-1);
  expect(log).toBeDefined();
  expect((log?.rows.length ?? 0) - (log?.head ?? 0)).toBeLessThanOrEqual(8 * BATCH_WIDTH);
});

it('checkpoints completed ticks when a later tick throws', () => {
  const m = mix<Part, Pose>(K, {
    lanes: false,
    stepMs: 10,
    maxDt: 20,
    history: { ms: 50, every: 20, tape },
  }) as Mixer<Part, Pose>;
  m.sync(0);
  m.cue({
    patch: patch<Part, Pose, { calls: number }>(0, () => ({ x: 0 }), {
      writes: ['x'],
      state: () => ({ calls: 0 }),
      step: (state) => {
        if (++state.calls % 2 === 0) throw new Error('step');
      },
    }),
  });
  for (let t = 20; t <= 1000; t += 20) {
    m.sync(t);
    expect(() => m.probe(a)).toThrow('step');
  }
  const held = m.chains.get(a);
  expect(held?.snaps?.length).toBeGreaterThan(1);
  const log = held === undefined ? undefined : m.stepBatches?.get(held)?.at(-1);
  expect(log).toBeDefined();
  expect((log?.rows.length ?? 0) - (log?.head ?? 0)).toBeLessThanOrEqual(8 * BATCH_WIDTH);
});

it.each([false, true])(
  'bounds fixed-step generations while a paused handle is scrubbed (sync: %s)',
  (sync) => {
    const m = mix<Part, Pose>(K, {
      lanes: false,
      stepMs: 10,
      maxDt: 20,
      history: { ms: 50, every: 20, tape },
    }) as Mixer<Part, Pose>;
    m.sync(0);
    const h = m.cue({
      patch: patch<Part, Pose>(1000, () => ({ x: 1 }), { writes: ['x'], step: () => {} }),
    });
    m.sync(20);
    m.probe(a);
    m.rate = 0;
    for (let t = 30; t <= 3020; t += 10) {
      if (sync) m.sync(t);
      h.seek(t % 100);
      m.probe(a);
    }
    const held = m.chains.get(a);
    const logs = held === undefined ? undefined : m.stepBatches?.get(held);
    expect(logs).toBeDefined();
    expect(logs?.length).toBeLessThan(40);
  },
);

it.each(['rate', 'ramp', 'pause', 'owner'] as const)(
  'recomputes reusable step state when its %s changes after a seek',
  (change) => {
    const subject = { id: 'a' };
    const read = (rewind: boolean) => {
      const m = mix<Part, Pose>(K, {
        lanes: false,
        stepMs: 10,
        history: { ms: 1000, every: 200, tape },
      });
      const owner = change === 'owner' ? m.owns({}) : undefined;
      const h = m.cue({
        owner,
        weight: 1,
        patch: patch<Part, Pose, { x: number }>(
          1000,
          (_, _subject, setting) => ({ x: setting.state.x }),
          {
            writes: ['x'],
            state: () => ({ x: 0 }),
            step: (state, _dt, _subject, setting) => {
              state.x += setting.elapsed;
            },
          },
        ),
      });
      m.sync(0);
      m.probe(subject);
      if (rewind) {
        m.sync(50);
        expect(m.probe(subject).x).toBe(150);
        m.seek(0);
      }
      if (change === 'owner' && owner !== undefined) owner.rate = 2;
      else if (change === 'ramp') h.ramp(2, 50);
      else h.rate = change === 'pause' ? 0 : 2;
      m.sync(rewind ? 100 : 50);
      return m.probe(subject).x;
    };
    expect(read(true)).toBe(read(false));
  },
);
