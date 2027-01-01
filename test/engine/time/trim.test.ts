import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../src/engine/fold/channels.js';
import { arcMark, partEnd } from '../../../src/engine/marks/arcs.js';
import { markOf } from '../../../src/engine/marks/marks.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { LIMIT, MOST } from '../../../src/engine/time/limits.js';
import {
  endReached,
  lastRunBack,
  originOf,
  ownerZone,
  turnsOf,
} from '../../../src/engine/time/map.js';
import { type Stint, stintCount } from '../../../src/engine/time/stints.js';
import { trimmed } from '../../../src/engine/time/trim.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import type { Handle, VoiceSpec } from '../../../src/types.js';
import { patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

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

  it('keeps no more the longer its owner plays, and its first subject where it began', () => {
    const scene = scenes['a child freezing after'] as Scene;
    const { m } = play(scene, 0, { delay: 0 });
    const child = m.cued.find((v) => v.owner !== null) as Voice<Part, Pose>;
    const handle = child.handle as Handle<Part>;
    for (let i = 1; i <= 20_000; i++) {
      m.sync(i * FRAME);
      handle.rate = wobble(i);
      if (i % 500 > 0) continue;
      expect(child.stints?.length).toBeLessThan(3 * MOST);
      expect(originOf(child, 0, true)).toBe(0);
    }
  });

  for (const lap of ['rebuild', 'keep'] as const)
    it(`dates a child as one that keeps every clock does, its owner sent back each lap by a ${lap} seek`, () => {
      const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
      m.sync(0);
      const owner = m.owns({});
      const h = m.cue({ owner, patch: counted(), start: 0, stagger: (s) => s.delay });
      const child = m.cued.find((v) => v.owner !== null) as Voice<Part, Pose>;
      const whole: Stint[] = [];
      for (let i = 1; i <= MOST * 6; i++) {
        m.sync(i * FRAME);
        if (i % 90 === 0) owner.seek(0, lap === 'keep' ? { state: 'keep' } : {});
        else if (i % 250 === 0) h.seek(20, { state: 'keep' });
        else if (i % 5 > 0) h.rate = [0.5, 1, 2, 3][(i * 7) % 4] as number;
        const ran = whole.length - 1;
        for (const s of child.stints ?? []) if (s.n >= ran) whole[s.n] = s;
        if (i % 13 > 0) continue;
        const twin = Object.assign(Object.create(Object.getPrototypeOf(child)), child, {
          stints: whole,
        }) as Voice<Part, Pose>;
        for (const e of [0, 50, 130, 400, 900])
          for (const rebuilt of [true, false])
            expect(originOf(child, e, rebuilt), `${e} in at frame ${i}`).toBeCloseTo(
              originOf(twin, e, rebuilt),
              6,
            );
      }
      expect(whole.length).toBeGreaterThan(4 * MOST);
      expect(child.stints?.length).toBeLessThan(3 * MOST);
    });
  it('dates a child as one that keeps every clock does, its rate written as its owner seeks back', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ owner, patch: counted(), start: 0, stagger: (s) => s.delay });
    const delays = [0, 50, 130, 200, 400, 900];
    for (const delay of delays) m.probe({ delay });
    const child = m.cued.find((v) => v.owner !== null) as Voice<Part, Pose>;
    const whole: Stint[] = [];
    for (let i = 1; i <= MOST * 6; i++) {
      m.sync(i * FRAME);
      if (i % 120 === 0) {
        // The owner's seek and the child's write share a mix time.
        owner.seek(((i * FRAME) % 700) / 3, { state: 'keep' });
        h.rate = 1.25 + (i % 3) / 10;
      } else if (i % 5 > 0) h.rate = [0.5, 1, 2, 3][(i * 7) % 4] as number;
      const ran = whole.length - 1;
      for (const s of child.stints ?? []) if (s.n >= ran) whole[s.n] = s;
      if (i % 7 > 0) continue;
      const twin = Object.assign(Object.create(Object.getPrototypeOf(child)), child, {
        stints: whole,
      }) as Voice<Part, Pose>;
      for (const e of delays)
        expect(originOf(child, e, true), `${e} in at frame ${i}`).toBeCloseTo(
          originOf(twin, e, true),
          6,
        );
    }
    expect(child.stints?.length).toBeLessThan(3 * MOST);
  });
  // Up past 100 at 2 and back to 10, or back and then up, its child on another rate at each landing.
  for (const [name, first, second] of [
    ['up then back', 200, 10],
    ['back then up', 2, 260],
  ] as const)
    it(`dates a child as one that keeps every clock does, its owner sought ${name} in one frame`, () => {
      const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
      m.sync(0);
      const owner = m.owns({});
      const spec = { patch: counted(100), start: 0, stagger: (s: Part) => s.delay };
      const h = m.cue({ owner, ...spec, freeze: 'after' });
      m.cue({ owner, patch: ten() });
      const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
      for (const delay of [0, 100]) m.probe({ delay });
      const whole: Stint[] = [];
      const keep = () => {
        const ran = whole.length - 1;
        for (const s of child.stints ?? []) if (s.n >= ran) whole[s.n] = s;
      };
      m.sync(10);
      h.rate = 2;
      owner.seek(first, { state: 'keep' });
      h.rate = 0.5;
      owner.seek(second, { state: 'keep' });
      owner.rate = 0;
      keep();
      for (let i = 0; i < 3 * MOST; i++) {
        m.sync(20 + i * FRAME);
        h.rate = 1 + (i % 2);
        keep();
      }
      expect(child.stints?.length).toBeLessThan(whole.length / 2);
      const twin = Object.assign(Object.create(Object.getPrototypeOf(child)), child, {
        stints: whole,
      }) as Voice<Part, Pose>;
      const read = (v: Voice<Part, Pose>) =>
        [5, 50, 100, 150, 300].map((e) => [
          originOf(v, e, true),
          originOf(v, e, false),
          endReached(v, e, m.now),
        ]);
      expect(read(child)).toEqual(read(twin));
      expect(originOf(twin, 100, false)).toBeLessThanOrEqual(10);
    });
  it('joins no clock that would read on through one let go of', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    m.cue({ patch: ten(), marks: { m: 100 } });
    const voice = m.cued[0] as Voice<Part, Pose>;
    const list: Stint[] = [];
    const write = (since: number, at: number, rate: number) => {
      const n = list.length;
      const first = n === 0 ? Number.NEGATIVE_INFINITY : since;
      list.push({
        ...{ anchorNow: n === 0 ? 0 : since, anchorElapsed: at, rate, ramp: null, rebuilds: 0 },
        ...{ skipped: false, rateWritten: false, pendingSeek: false, pendingKeep: false },
        ...{ from: first, since: first, n, sought: false, soughtBy: Number.NEGATIVE_INFINITY },
      });
    };
    write(0, 0, 1);
    write(90, 90, 0.8);
    // Briefly on to 99 and held there, then back to 97, held, and on past the mark at 100.
    write(100, 98, 0.1);
    write(110, 99, 0);
    write(120, 99, -0.02);
    write(220, 97, 0);
    write(320, 97, 0.01);
    write(520, 99, 0.01);
    let t = 720;
    for (let i = 0, e = 101; i < 3 * MOST; i++, t += 100, e += 100 * (1 + (i % 2) / 100))
      write(t, e, 1 + ((i + 1) % 2) / 100);
    const last = list[list.length - 1] as Stint;
    const { anchorNow, anchorElapsed, rate } = last;
    Object.assign(voice, { stints: list, stint: last.n, anchorNow, anchorElapsed, rate });
    m.sync(t);
    expect(originOf(voice, 100, false)).toBeCloseTo(620, 6);
    const count = list.length - MOST / 8;
    voice.stints = [...trimmed(voice, list, count), ...list.slice(count)];
    expect(voice.stints.length).toBeLessThanOrEqual(MOST + MOST / 8);
    expect(originOf(voice, 100, false)).toBeCloseTo(620, 6);
  });
  it('keeps the date of a mark a voice cued running back reads where it turned forward', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const pass = patch<Part, Pose>(1000, () => ({ x: 10 }), { writes: ['x'] });
    const h = m.cue({ patch: pass, loop: true, seek: 9500, rate: -1, marks: { m: 500 } });
    const voice = m.cued[0] as Voice<Part, Pose>;
    let t = 0;
    while (voice.elapsedAt(t) > 3200) {
      t += FRAME;
      m.sync(t);
    }
    // From its low near 3200, the pass that holds the mark is the one from 3000.
    const dates = new Set<number | undefined>();
    for (let i = 0; i < 3 * MOST; i++) {
      t += FRAME;
      m.sync(t);
      h.rate = wobble(i) / 2;
      // Once it has run forward through it.
      if (voice.elapsedAt(t) > 3600) dates.add(markOf(m, voice, 'm'));
    }
    expect(voice.stints?.length).toBeLessThan(3 * MOST);
    expect([...dates]).toHaveLength(1);
  });
});

describe('an owner whose ramp turns it, under an owner that runs back', () => {
  it('turns what it holds each time its own owner takes it through the turn', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 1e5, tape } }) as Mixer<Part, Pose>;
    m.sync(0);
    const outer = m.owns({});
    const inner = m.owns({ owner: outer });
    m.cue({ patch: ten(), owner: inner });
    for (let t = FRAME; t <= 600; t += FRAME) m.sync(t);
    inner.ramp(-1, 200);
    for (let t = 610; t <= 1000; t += FRAME) m.sync(t);
    outer.rate = -1;
    for (let t = 1010; t <= 1400; t += FRAME) m.sync(t);
    const voice = m.cued.find(
      (v) => v.holding !== null && v.owner !== null && v.owner.owner === null,
    );
    // Its ramp peaks at 700 on its owner's clock: at 700 forward, and at 1300 run back.
    expect(turnsOf(voice as Voice<Part, Pose>).sort((a, b) => a - b)).toEqual([700, 1300]);
  });

  for (const how of ['rate', 'seek'])
    it(`keeps the clock a child read furthest on as its owner was taken back over a ${how} write`, () => {
      const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
      m.sync(0);
      const outer = m.owns({});
      const inner = m.owns({ owner: outer });
      const h = m.cue({ owner: inner, patch: ten(), start: 0, stagger: (s) => s.delay });
      m.probe({ delay: 170 });
      const child = m.cued.find((v) => v.holding === null) as Voice<Part, Pose>;
      const at: Record<number, () => void> = {
        100: () => {
          if (how === 'seek') inner.seek(160, { state: 'keep' });
          inner.rate = -1;
        },
        // From here `inner` runs on until 260, where `outer` reads 100 again, and back from there.
        180: () => {
          outer.rate = -1;
        },
        220: () => {
          h.rate = 3;
        },
        300: () => {
          h.rate = 1;
        },
        310: () => {
          outer.rate = 1;
        },
        400: () => {
          inner.rate = 1;
        },
      };
      let reached = Number.NaN;
      for (let t = 1; t <= 1000; t++) {
        m.sync(t);
        at[t]?.();
        if (t === 300) reached = originOf(child, 170, true);
        if (t > 310) h.rate = 0.25 + (t % 2) / 4;
      }
      expect(reached).toBeGreaterThan(220);
      expect(reached).toBeLessThan(260);
      expect(originOf(child, 170, true)).toBeCloseTo(reached, 6);
    });

  // Its clock is written before, at and after the mix time an owner above takes that owner's own over a break.
  for (const breaks of ['over a seek', 'out of its start'])
    for (const off of [-4, 0, 4])
      it(`dates a child as one that keeps every clock does, its owner taken back ${breaks} ${off} ms from a write`, () => {
        const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
        m.sync(0);
        const over = breaks === 'over a seek';
        const outer = m.owns({});
        const beside = patch<Part, Pose>(0, () => ({ x: 0 }), { writes: ['x'] });
        m.cue({ owner: outer, patch: beside, start: -1e4 });
        const inner = m.owns({ owner: outer, start: over ? 0 : 100 });
        m.cue({ owner: inner, patch: beside, start: -1e4 });
        const start = over ? 0 : 100;
        const h = m.cue({
          owner: inner,
          patch: ten(),
          start,
          freeze: 'both',
          stagger: (s) => s.delay,
        });
        const delays = Array.from({ length: 45 }, (_, i) => i * 10);
        for (const delay of [0, 440]) m.probe({ delay });
        const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
        const whole: Stint[] = [];
        // The outer owner turns at 300, and is back over the inner one's seek, or its start, at 500.
        const turns = (t: number) => {
          if (over && t === 100) inner.seek(300, { state: 'keep' });
          if (t === 210) h.rate = 0.25;
          if (t === 300) outer.rate = -1;
          if (t === (over ? 310 : 420)) h.rate = -1;
          if (t === 500 + off) h.rate = over ? -0.5 : -2;
          if (t === 560) outer.rate = 1;
          if (t > 700) h.rate = 0.002 * (1 + (t % 2));
        };
        for (let t = 2; t <= 700 + 3 * MOST; t += t < 700 ? 2 : 1) {
          m.sync(t);
          turns(t);
          const ran = whole.length - 1;
          for (const s of child.stints ?? []) if (s.n >= ran) whole[s.n] = s;
        }
        expect(child.stints?.length).toBeLessThan(whole.length);
        const twin = Object.assign(Object.create(Object.getPrototypeOf(child)), child, {
          stints: whole,
        }) as Voice<Part, Pose>;
        for (const e of delays)
          expect(originOf(child, e, true), `${e} in`).toBeCloseTo(originOf(twin, e, true), 5);
      });

  it('takes in every reading of an owner running back that dates a child running back under it', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({ rate: -1, seek: 100 });
    m.cue({ owner, patch: ten(), rate: -1, seek: 0, start: 80 });
    for (let i = 1; i <= 9; i++) m.sync(i * FRAME);
    const child = m.cued.find((v) => v.owner !== null) as Voice<Part, Pose>;
    const zone = ownerZone(child.owner as Voice<Part, Pose>, child, 0, 40);
    expect([child.elapsedAt(20), child.elapsedAt(60)]).toEqual([0, 40]);
    expect(zone?.[0]).toBeCloseTo(40, 6);
    expect(zone?.[1]).toBeCloseTo(80, 6);
  });
  it('takes in all an owner read before one above it started, for a child sought past that', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const outer = m.owns({ start: 50 });
    const owner = m.owns({ owner: outer });
    m.cue({ owner, patch: ten(), seek: 500 });
    for (let i = 1; i <= 9; i++) m.sync(i * FRAME);
    const child = m.cued.find((v) => v.holding === null) as Voice<Part, Pose>;
    const zone = ownerZone(child.owner as Voice<Part, Pose>, child, 0, 40);
    expect(zone?.[0]).toBe(Number.NEGATIVE_INFINITY);
    expect(zone?.[1]).toBeCloseTo(0, 6);
  });
});

it('lists a ramp’s turn only where the ramp ran as far as it', () => {
  const turns = (cancel: boolean) => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const h = m.cue({ patch: ten() });
    h.ramp(-1, 200);
    m.sync(50);
    if (cancel) h.rate = 1;
    m.sync(150);
    return turnsOf(m.cued[0] as Voice<Part, Pose>);
  };
  expect(turns(true)).toEqual([]);
  expect(turns(false)).toEqual([100]);
});

describe('what a voice last went through, once its clocks are let go of', () => {
  type Read = (m: Mixer<Part, Pose>, voice: Voice<Part, Pose>) => number | undefined;
  interface Case {
    spec: VoiceSpec<Part, Pose>;
    /** What is done at each mix time, and from when its rate is written every 10 ms, by turns. */
    at: Record<number, (h: Handle<Part>) => void>;
    from: number;
    rates: readonly number[];
    read: Read;
  }
  const rate = (to: number) => (h: Handle<Part>) => {
    h.rate = to;
  };
  const steps = (duration: number) => counted(duration);
  const pass = patch<Part, Pose>(1000, () => ({ x: 10 }), { writes: ['x'] });
  const turned = { patch: pass, loop: true, seek: 9500, rate: -1, marks: { m: 500 } } as const;
  const mark: Read = (m, voice) => markOf(m, voice, 'm');
  const end: Read = (m, voice) => endReached(voice, 100, m.now);
  const back: Read = (m, voice) => lastRunBack(voice, 0, Number.NEGATIVE_INFINITY, m.now);
  // To 200, back to 50, held, on to 150, and back to 100 or beside it.
  const ended = (held: number): Case['at'] => ({
    200: rate(-1),
    350: rate(0),
    360: rate(1),
    460: rate(-1),
    [held]: rate(0),
  });
  // Back from 3400, on by 3500 at the faster of two rates, and back to where it is left.
  const marked = (held: number): Case['at'] => ({
    6100: rate(0.5),
    6200: rate(2),
    6300: rate(-1),
    [held]: rate(0),
  });
  const cases: Record<string, Case> = {
    'an end, resting short of it': {
      ...{ spec: { patch: steps(100), freeze: 'after' }, at: ended(530), from: 540 },
      ...{ rates: [0.01, -0.01], read: end },
    },
    'an end, rested at and passed by a seek': {
      ...{ spec: { patch: steps(100), freeze: 'after' }, from: 540, read: end },
      ...{ at: { ...ended(510), 530: (h) => void h.seek(110, { state: 'keep' }) } },
      ...{ rates: [0.01, -0.01] },
    },
    'the second forward arrival before a seek departing at its exact end': {
      spec: { patch: steps(100), freeze: 'after' },
      at: {
        200: rate(-1),
        350: rate(1),
        400: rate(0),
        430: (h) => void h.seek(110, { state: 'keep' }),
      },
      from: 440,
      rates: [0.01, -0.01],
      read: end,
    },
    'an end reached before a seek landing on it from above': {
      spec: { patch: steps(100), freeze: 'after' },
      at: {
        200: rate(-1),
        250: rate(1),
        300: (h) => void h.seek(100, { state: 'keep' }),
      },
      from: 310,
      rates: [0.01, 0.02],
      read: end,
    },
    'an end reached by a seek landing on it from below': {
      spec: { patch: steps(100), freeze: 'after' },
      at: {
        200: rate(-1),
        250: rate(-2),
        300: (h) => {
          h.seek(100, { state: 'keep' });
          h.rate = 1;
        },
      },
      from: 310,
      rates: [0.01, 0.02],
      read: end,
    },
    'an end, resting past it': {
      ...{ spec: { patch: steps(100), freeze: 'after' }, at: ended(490), from: 540 },
      ...{ rates: [0.01, -0.01], read: end },
    },
    'a start it freezes before, run back out of': {
      ...{ spec: { patch: steps(1e9), freeze: 'before' }, from: 830, read: back },
      ...{ at: { 400: rate(-1), 820: rate(1) }, rates: [0.01, -0.01, 0.02, -0.02] },
    },
    'a mark, short of it again': {
      ...{ spec: turned, at: marked(6750), from: 6760, rates: [0.01, 0.02], read: mark },
    },
    'a mark, past it': {
      ...{ spec: turned, at: marked(6310), from: 6320, rates: [0.01, 0.02], read: mark },
    },
  };
  for (const [name, { spec, at, from, rates, read }] of Object.entries(cases))
    it(`keeps when it went through ${name}`, () => {
      const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
      m.sync(0);
      m.cue({ patch: ten() });
      const h = m.cue(spec);
      const voice = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
      let before: number | undefined;
      for (let t = FRAME; t <= from + 4 * MOST * FRAME; t += FRAME) {
        m.sync(t);
        at[t]?.(h);
        if (t === from + 5 * FRAME) before = read(m, voice);
        if (t >= from) h.rate = rates[(t / FRAME) % rates.length] as number;
      }
      expect(voice.stints?.length).toBeLessThan(3 * MOST);
      expect(before).toBeGreaterThan(0);
      expect(read(m, voice)).toBeCloseTo(before as number, 6);
    });

  it.each([false, true])('keeps the return to a delayed first frame (owned: %s)', (owned) => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = owned ? m.owns({}) : undefined;
    const h = m.cue({ owner, patch: counted(), stagger: (s) => s.delay });
    const voice = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
    for (const delay of [0, 100]) m.probe({ delay });
    m.sync(200);
    h.rate = -0.1;
    m.sync(300);
    h.rate = -2;
    m.sync(385);
    const whole = [...(voice.stints ?? [])];
    const crossing = (v: Voice<Part, Pose>) => lastRunBack(v, 100, 200, m.now);
    expect(crossing(voice)).toBeCloseTo(345);
    for (let i = 0; i < 4 * MOST; i++) {
      h.rate = i % 2 === 0 ? -0.001 : -0.002;
      const last = voice.stints?.at(-1);
      if (last) whole[last.n] = last;
      m.sync(386 + i);
    }
    const twin = Object.assign(Object.create(Object.getPrototypeOf(voice)), voice, {
      stints: whole,
    }) as Voice<Part, Pose>;
    expect(crossing(twin)).toBeCloseTo(345);
    expect(crossing(voice)).toBeCloseTo(crossing(twin));
    expect(voice.stints?.length).toBeLessThanOrEqual(LIMIT + MOST);
  });

  it("keeps where a plain owner's ramp ran back out of its start", () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({});
    m.cue({ owner, patch: counted(), freeze: 'before' });
    m.cue({ owner, patch: counted(), start: 500 });
    const voice = m.cued.find((v) => v.handle === owner) as Voice<Part, Pose>;
    m.sync(200);
    owner.rate = -0.25;
    m.sync(300);
    owner.rate = -2;
    owner.ramp(2, 1000);
    m.sync(400);
    const crossing = (v: Voice<Part, Pose>) => lastRunBack(v, 0, 0, m.now);
    const before = crossing(voice);
    expect(before).toBeGreaterThan(300);
    expect(before).toBeLessThan(400);
    for (let i = 0; i < 4 * MOST; i++) owner.ramp(2 + (i % 2) / 10, 1000);
    expect(crossing(voice)).toBeCloseTo(before);
  });

  it('keeps a seek forward that landed short of a stagger as where a record starts over from', () => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const h = m.cue({ patch: counted(), stagger: (s) => s.delay });
    const voice = m.cued[0] as Voice<Part, Pose>;
    for (const delay of [0, 100]) m.probe({ delay });
    const at: Record<number, () => void> = {
      200: () => {
        h.rate = -1;
      },
      345: () => void h.seek(60, { state: 'keep' }),
      355: () => {
        h.rate = 1;
      },
    };
    for (let t = 5; t <= 500; t += 5) {
      m.sync(t);
      at[t]?.();
    }
    const met = originOf(voice, 100, true);
    expect(met).toBeCloseTo(405, 6);
    for (let i = 1; i <= 6 * MOST; i++) {
      m.sync(500 + i * 200);
      h.rate = 1 + (i % 2) / 10;
    }
    expect(voice.stints?.length).toBeLessThan(3 * MOST);
    expect(originOf(voice, 100, true)).toBeCloseTo(met, 6);
  });
});

describe('a child whose owner takes it back onto older clocks within history', () => {
  it('keeps those a later control ran on, though its first in history ran on a newer', () => {
    const run = (writes: number) => {
      const m = mix<Part, Pose>(K, { history: { ms: 1000, every: 50, tape } }) as Mixer<Part, Pose>;
      m.sync(0);
      const owner = m.owns({});
      const h = m.cue({ owner, patch: ten(), start: 0 });
      const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
      const at: Record<number, () => void> = {
        400: () => {
          h.rate = -1;
        },
        550: () => {
          h.rate = 0;
        },
        560: () => {
          h.rate = 1;
        },
        610: () => {
          h.rate = 0;
        },
        1500: () => {
          owner.rate = -10;
        },
        1610: () => {
          owner.rate = 1;
        },
      };
      const shown = new Map<number, number>();
      for (let t = 5; t <= 1700; t += 5) {
        m.sync(t);
        shown.set(t, child.elapsedAt(m.now));
        at[t]?.();
      }
      for (let i = 0; i < writes; i++) {
        m.sync(1700 + (i + 1) * (850 / writes));
        h.rate = 1 + (i % 2) / 10;
      }
      return { m, child, shown };
    };
    const { m, child, shown } = run(6 * MOST);
    m.seek(1550);
    for (let host = 2555; host <= 2620; host += 5) {
      m.sync(host);
      expect(child.elapsedAt(m.now), `at ${m.now}`).toBeCloseTo(shown.get(m.now) as number, 6);
    }
  });

  it('keeps no more the longer its owner is sent back each lap', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 200, every: 50, tape } }) as Mixer<Part, Pose>;
    m.sync(0);
    const owner = m.owns({});
    const h = m.cue({ owner, patch: ten(), start: 0 });
    const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
    let most = 0;
    for (let i = 1; i <= 16 * MOST; i++) {
      m.sync(i * FRAME);
      if (i % 40 === 0) owner.seek(0);
      else if (i % 40 > 20) h.rate = wobble(i);
      most = Math.max(most, child.stints?.length ?? 0);
    }
    expect(stintCount(child.stints)).toBeGreaterThan(7 * MOST);
    expect(most).toBeLessThan(3 * MOST);
  });

  for (const how of ['rate', 'seek'])
    it(`holds a ${how} written as its owner ran back, once a store gives it back`, async () => {
      const store = memoryStore();
      const m = mix<Part, Pose>(K, { history: { ms: 200, every: 50, tape, store } }) as Mixer<
        Part,
        Pose
      >;
      m.sync(0);
      const owner = m.owns({});
      const h = m.cue({ owner, patch: ten(), start: 0 });
      const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
      const at: Record<number, () => void> = {
        500: () => {
          owner.rate = -1;
        },
        600: () => {
          if (how === 'rate') h.rate = 1.2;
          else h.seek(450, { state: 'keep' });
        },
        // Noted again on the same clock, later than it was written.
        640: () => {
          h.weight = 0.5;
        },
        900: () => {
          owner.rate = 1;
        },
        // Its records start over from here, so nothing dates by the clocks before.
        1000: () => void h.seek(-250, { state: 'keep' }),
      };
      const shown = new Map<number, number>();
      let host = 0;
      for (let t = FRAME; t <= 1400; t += FRAME) {
        host = t;
        m.sync(t);
        shown.set(t, child.elapsedAt(t));
        at[t]?.();
      }
      for (let i = 0; i < 5 * MOST; i++) {
        host += FRAME;
        m.sync(host);
        h.rate = 1 + (i % 2) / 10;
      }
      const stint = child.log?.[0]?.stint as number;
      expect(stint).toBeGreaterThan(1);
      expect(child.stints?.some(({ n }) => n === 1)).toBe(false);
      await m.prepare(650);
      m.seek(650);
      expect(child.stints?.find(({ n }) => n === child.stint)).toMatchObject({
        ...{ from: Number.NEGATIVE_INFINITY, since: 600, sought: how === 'seek' },
      });
      for (let t = 660; t < 1000; t += FRAME) {
        host += FRAME;
        m.sync(host);
        expect(child.elapsedAt(t), `at ${t}`).toBeCloseTo(shown.get(t) as number, 6);
      }
    });
});

it.each(['keep', 'rebuild'] as const)(
  'keeps the first stagger crossing after a %s seek closes an owner',
  (state) => {
    const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
    m.sync(0);
    const root = m.owns({});
    const owner = m.owns({ owner: root, start: 100 });
    const h = m.cue({ owner, patch: counted(), loop: true, stagger: (s) => s.delay });
    const child = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
    const subject = { delay: 50 };
    m.sync(600);
    m.probe(subject);
    root.seek(0, { state });
    m.sync(710);
    h.rate = 2;
    m.sync(760);
    h.rate = 0;
    root.rate = 0.01;
    expect(originOf(child, 50, true)).toBeCloseTo(730, 6);
    for (let i = 1; i <= 6 * MOST; i++) {
      m.sync(760 + i * 10);
      h.rate = i % 2 === 0 ? 0.02 : 0.01;
    }
    expect(child.stints?.length).toBeLessThan(3 * MOST);
    expect(originOf(child, 50, true)).toBeCloseTo(730, 6);
  },
);

it('preserves a stagger origin needed before a later keep seek within history', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 300, every: 50, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const h = m.cue({ patch: counted(), stagger: (s) => s.delay });
  const subject = { delay: 100 };
  const v = m.cued.find((voice) => voice.handle === h) as Voice<Part, Pose>;
  m.probe(subject);
  m.sync(200);
  h.rate = -1;
  m.sync(350);
  h.rate = 0;
  m.sync(800);
  h.seek(60, { state: 'keep' });
  h.rate = 1;
  m.sync(870);
  m.probe(subject);
  h.rate = 0;
  m.sync(1499);
  m.probe(subject);
  const seq = m.seq;
  const met = originOf(v, 100, true);
  const shown = m.probe(subject).x;
  expect(met).toBeCloseTo(840, 6);
  m.sync(1500);
  h.seek(0, { state: 'keep' });
  for (let i = 1; i <= 4 * MOST; i++) {
    m.sync(1500 + i / 32);
    h.rate = i % 2 === 0 ? 0.02 : 0.01;
  }
  expect(m.project({ frame: seq }).probe(subject).x).toBeCloseTo(shown, 6);
  m.seek({ frame: seq });
  expect(originOf(v, 100, true)).toBeCloseTo(met, 6);
});

it('keeps a used freeze date when unrelated seeks fill the clock budget', () => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const h = m.cue({ patch: counted(100), freeze: 'after' });
  const voice = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
  m.sync(80);
  h.seek(40, { state: 'keep' });
  h.rate = 2;
  m.sync(200);
  expect(endReached(voice, 100, m.now)).toBeCloseTo(110, 6);
  for (let i = 1; i <= LIMIT + 2 * MOST; i++) {
    m.sync(200 + i * 16);
    h.seek(h.elapsed - 1, { state: 'keep' });
  }
  expect(voice.stints?.length).toBeLessThanOrEqual(LIMIT + MOST);
  expect(endReached(voice, 100, m.now)).toBeCloseTo(110, 6);
});

it.each([
  [false, false],
  [true, false],
  [false, true],
])('keeps a released arc’s forward coast date (owned: %s, sought: %s)', (owned, sought) => {
  const m = mix<Part, Pose>(K) as Mixer<Part, Pose>;
  m.sync(0);
  const owner = owned ? m.owns({}) : undefined;
  const h = m.arc({
    owner,
    enter: { patch: counted(300) },
    active: { patch: counted(200), loop: true },
    exit: { patch: counted(1000) },
    hold: 'open',
    blend: 100,
  });
  const arc = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
  m.sync(600);
  h.rate = -1;
  m.sync(750);
  h.release();
  m.sync(760);
  h.rate = 1;
  m.sync(860);
  if (sought) {
    h.seek(460, { state: 'keep' });
    m.sync(950);
  }
  h.rate = -1;
  m.sync(1090);
  const read = (v: Voice<Part, Pose>) => [arcMark(m, v, 0, 'coast'), arcMark(m, v, 0, 'out')];
  const coast = sought ? 900 : 820;
  expect(read(arc)).toEqual([coast, coast]);
  const whole = [...(arc.stints ?? [])];
  for (let i = 0; i < 4 * MOST; i++) {
    h.rate = i % 2 ? -0.02 : 0.01;
    const last = arc.stints?.at(-1);
    if (last) whole[last.n] = last;
    m.sync(1091 + i);
  }
  const twin = Object.assign(Object.create(Object.getPrototypeOf(arc)), arc, {
    stints: whole,
  }) as Voice<Part, Pose>;
  expect(read(arc)).toEqual(read(twin));
  expect(read(twin)).toEqual([coast, coast]);
});

it('keeps where the enter finishes blending into an active arc part', () => {
  const m = mix<Part, Pose>(K, { history: { ms: 300, every: 50, tape } }) as Mixer<Part, Pose>;
  m.sync(0);
  const h = m.arc({
    enter: { patch: counted(500), duration: 1000 },
    active: { patch: counted(100), loop: true },
    hold: 'open',
    blend: 200,
  });
  const arc = m.cued.find((v) => v.handle === h) as Voice<Part, Pose>;
  const enter = arc.holding?.children.find((v) => v.part === 0) as Voice<Part, Pose>;
  let date = Infinity;
  for (let i = 1; i <= 4 * MOST; i++) {
    m.sync(i * FRAME);
    h.rate = wobble(i);
    if (i === 150) {
      date = partEnd(m, enter);
      expect(date).toBeGreaterThan(1000);
      expect(date).toBeLessThan(i * FRAME);
    }
  }
  expect(partEnd(m, enter)).toBeCloseTo(date, 6);
});
