import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { LIMIT, MOST } from '../../../src/engine/time/limits.js';
import type { Handle, VoiceSpec } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
interface Part {
  delay: number;
}
const K = kit<Pose>({ x: sum() });
const FRAME = 10;

const ten = () => patch<Part, Pose>(1e9, () => ({ x: 10 }), { writes: ['x'] });
// Counts the seconds it is stepped.
const counted = (duration = 1e9) =>
  patch<Part, Pose, { x: number }>(duration, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt / 1000;
    },
  });

/** A rate no two frames share, faster from frame 150 on, so no later clock answers for an early one. */
const wobble = (i: number) => 1 + 0.5 * Math.sin(i / 7) + (i > 150 ? 3 : 0) + (i % 2) / 100;

interface Scene {
  spec: () => VoiceSpec<Part, Pose>;
  owned?: boolean;
  write: (voice: Handle<Part>, frame: number, owner: Handle<Part> | undefined) => void;
}
const rated: Scene['write'] = (voice, i) => {
  voice.rate = wobble(i);
};
const fade = { in: 1e5 };
const scenes: Record<string, Scene> = {
  'a voice freezing after': { spec: () => ({ patch: ten(), freeze: 'after', fade }), write: rated },
  'a voice turned back and forth': {
    spec: () => ({ patch: ten(), seek: 1e6, fade }),
    write: (voice, i) => {
      voice.rate = wobble(i) * (i % 3 ? 1 : -1);
    },
  },
  'a scrubbed voice': {
    spec: () => ({ patch: ten(), fade }),
    write: (voice, i) => void voice.seek(500 + i * 3 * wobble(i)),
  },
  'a staggered voice': {
    spec: () => ({ patch: ten(), stagger: (s) => s.delay, fade }),
    write: rated,
  },
  'a stepped voice': { spec: () => ({ patch: counted() }), write: rated },
  'a stepped voice past its end': {
    spec: () => ({ patch: counted(2500), freeze: 'after' }),
    write: rated,
  },
  'a child freezing after': {
    owned: true,
    spec: () => ({ patch: ten(), freeze: 'after', fade }),
    write: rated,
  },
  "a child under its owner's rate": {
    owned: true,
    spec: () => ({ patch: ten(), start: 400, fade }),
    write: (_voice, i, owner) => {
      if (owner) owner.rate = wobble(i);
    },
  },
};

/** Plays a scene with a write every frame, `met` probed each; what each frame showed for it. */
function play(scene: Scene, frames: number, met: Part, ms?: number) {
  const m = mix<Part, Pose>(
    K,
    ms === undefined ? {} : { history: { ms, every: 50, tape } },
  ) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = scene.owned ? m.owns({}) : undefined;
  const voice = m.cue(owner ? { ...scene.spec(), owner } : scene.spec());
  const shown: number[] = [];
  for (let i = 0; i <= frames; i++) {
    if (i > 0) m.sync(i * FRAME);
    shown.push(m.probe(met).x);
    if (i > 0) scene.write(voice, i, owner);
  }
  return { m, shown };
}

describe(`a voice whose clock changes more than ${MOST} times`, () => {
  for (const [name, scene] of Object.entries(scenes)) {
    it(`${name}: a subject first probed late shows what one met at the start does`, () => {
      for (const frames of [300, 700, 2000]) {
        const met = { delay: 900 };
        const { m } = play(scene, frames, met);
        m.sync((frames + 1) * FRAME);
        expect(m.probe({ delay: 900 }).x).toBeCloseTo(m.probe(met).x, 9);
      }
    });

    it(`${name}: a seek back and a projection find the clocks from before`, () => {
      const { m, shown } = play(scene, 700, { delay: 0 }, 1e7);
      for (const i of [50, 180, 690])
        expect(m.project(i * FRAME).probe({ delay: 0 }).x).toBeCloseTo(shown[i] as number, 9);
      m.seek(50 * FRAME);
      expect(m.probe({ delay: 0 }).x).toBeCloseTo(shown[50] as number, 9);
    });

    it(`${name}: keeps no more clocks the longer it plays`, () => {
      for (const ms of [undefined, 1000]) {
        const { m } = play(scene, 4000, { delay: 900 }, ms);
        for (const v of m.cued) expect(v.stints?.length ?? 0).toBeLessThan(3 * MOST);
      }
    });
  }

  it('keeps no more than the limit where the delays in use would need more', () => {
    const scene = scenes['a staggered voice'] as Scene;
    const slow: Scene = {
      spec: scene.spec,
      write: (voice, i) => {
        voice.rate = 1 + (i % 2) / 100;
      },
    };
    const { m } = play(slow, LIMIT + 3 * MOST, { delay: 100000 });
    const kept = m.cued[0]?.stints?.length ?? 0;
    expect(kept).toBeGreaterThan(LIMIT / 2);
    expect(kept).toBeLessThanOrEqual(LIMIT + MOST);
  });

  for (const how of ['rate', 'seek', 'seek past'])
    it(`dates an end reached again from the last time, gone back from by ${how === 'rate' ? 'its rate' : 'a seek'}${how === 'seek past' ? ' and passed by another' : ''}`, () => {
      const rate = (to: number) => (h: Handle<Part>) => {
        h.rate = to;
      };
      const keep = (to: number) => (h: Handle<Part>) => void h.seek(to, { state: 'keep' });
      // Past the end at 300 to 400, back to 200, and by it again no further than it read before.
      const at: Record<number, (h: Handle<Part>) => void> =
        how === 'rate' ? { 40: rate(-1), 60: rate(1), 73: rate(1.5) } : { 60: keep(100) };
      if (how === 'seek past') at[70] = keep(350);
      const scene: Scene = {
        spec: () => ({ patch: counted(300), freeze: 'after' }),
        write: (h, i) => {
          if (i >= 100) h.rate = 1 + (i % 2);
          else at[i]?.(h);
        },
      };
      const { m } = play(scene, 100 + MOST * 2, { delay: 0 });
      const whole = play(scene, 100, { delay: 0 });
      const want = whole.m.probe({ delay: 0 }).x;
      expect(want).toBeGreaterThan(0.5);
      expect(m.probe({ delay: 0 }).x).toBeCloseTo(want, 9);
    });

  it('spreads the work of voices written every frame together over many frames', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const voices = Array.from({ length: MOST / 4 }, () => m.cue({ patch: counted() }));
    let most = 0;
    for (let i = 1; i <= MOST * 3; i++) {
      m.sync(i * FRAME);
      const before = m.cued.map((v) => v.stints?.length ?? 0);
      for (const h of voices) h.rate = wobble(i);
      most = Math.max(
        most,
        m.cued.filter((v, k) => (v.stints?.length ?? 0) < (before[k] as number)).length,
      );
    }
    expect(m.cued.every((v) => (v.stints?.length ?? 0) < MOST * 3)).toBe(true);
    expect(most).toBe(1);
  });

  it('holds a frozen pose still', () => {
    const { shown } = play(scenes['a stepped voice past its end'] as Scene, 2000, { delay: 0 });
    const end = shown[400] as number;
    for (const x of shown.slice(400)) expect(x).toBe(end);
  });

  it('dates a delay no subject had yet within the frames around it', () => {
    // At rates near 4, its clock reads 30 s some 8 s in; what it kept of then is joined by now.
    const scene = scenes['a staggered voice'] as Scene;
    const { m } = play(scene, 6000, { delay: 0 });
    const early = play(scene, 6000, { delay: 30000 });
    expect(Math.abs(m.probe({ delay: 30000 }).x - (early.shown[6000] as number))).toBeLessThan(
      (10 * 2 * FRAME) / fade.in,
    );
  });
});
