import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../src/engine/mix/mixer.js';
import { MOST } from '../../src/engine/time/limits.js';
import { endReached, originOf } from '../../src/engine/time/map.js';
import { type Stint, stintCount, stintsAt } from '../../src/engine/time/stints.js';
import type { Voice } from '../../src/engine/voice/voice.js';
import { patch } from '../../src/values/motion/patch.js';
import { rng } from './fuzz/rng.js';

interface Pose {
  x: number;
}
interface Part {
  delay: number;
}
const K = kit<Pose>({ x: sum() });
const FRAME = 10;
const LATEST = 400;
const counted = (duration: number) =>
  patch<Part, Pose, { x: number }>(duration, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += dt;
    },
  });

/**
 * Plays one voice through hundreds of rate writes, ramps and seeks, of its own and of the mix's,
 * beside a list of every clock it has left. After each, its origins for delays up to the latest met
 * must be what the whole list gives; and a late first probe, a projection and a seek back must show
 * what was shown live.
 */
function run(seed: number): string | null {
  const { f: r, pick } = rng(seed);
  const ms = pick([undefined, 600, 1e6]);
  const back = r() < 0.5;
  const rates = back ? [0, 0.5, 1, 2, 3, -1] : [0, 0.5, 1, 2, 3];
  const ends = seed % 2 === 0;
  const seeking = pick([0, 0.01, 0.1]);
  const m = mix<Part, Pose>(K, {
    stepMs: 4,
    ...(ms === undefined ? {} : { history: { ms, every: 50, tape } }),
  }) as Mixer<Part, Pose>;
  const delays = [0, 50, 350, LATEST];
  const met = delays.map((delay) => ({ delay }));
  const read = () => met.map((s) => m.probe(s).x);
  m.sync(0);
  const h = m.cue({
    patch: counted(ends ? 1500 : 0),
    freeze: ends ? 'after' : undefined,
    start: 0,
    seek: pick([undefined, 130, 1000]),
    stagger: (s) => s.delay,
  });
  const voice = m.cued[0] as Voice<Part, Pose>;
  let whole: Stint[] = [];
  let shown: { at: number; x: number[] }[] = [];
  let host = 0;
  const differs = (a: readonly number[], b: readonly number[]) =>
    a.some((x, i) => !(Math.abs(x - (b[i] as number)) <= 1e-6));
  const frames = MOST * 2 + Math.floor(r() * MOST * (seed % 10 === 0 ? 20 : 2));
  for (let i = 1; i <= frames; i++) {
    host += FRAME;
    m.sync(host);
    const roll = r();
    const at = `seed ${seed}, frame ${i}`;
    if (roll < seeking) h.seek(pick([0, 20, 130, 400, 1000]), { state: 'keep' });
    else if (roll < seeking * 1.3) h.seek(pick([0, 130, 1000]));
    else if (roll < 0.8) h.rate = pick(rates);
    else if (roll < 0.9) h.ramp(pick(rates), pick([5, 25, 60]));
    // A frame after a seek back may play the tape's calls rather than one made here.
    // The one it ran on until now was brought up to date as it was left.
    const ran = whole.length - 1;
    for (const p of voice.stints ?? []) if (p.n >= ran) whole[p.n] = p;
    const twin = Object.assign(Object.create(Object.getPrototypeOf(voice)), voice, {
      stints: whole.length > 0 ? whole : null,
    }) as Voice<Part, Pose>;
    for (const delay of [...delays, r() * LATEST])
      for (const rebuilt of [true, false]) {
        const got = originOf(voice, delay, rebuilt);
        const want = originOf(twin, delay, rebuilt);
        if (!Object.is(got, want) && !(Math.abs(got - want) <= 1e-6))
          return `${at}: ${delay} in, ${rebuilt ? 'rebuilt' : 'first'}, at ${got}, not ${want}`;
      }
    // Asked only of one frozen past its end.
    const stands = voice.elapsedAt(m.now);
    for (const delay of ends ? delays : []) {
      if (!(stands > 1500 + delay)) continue;
      const got = endReached(voice, 1500 + delay, m.now);
      const want = endReached(twin, 1500 + delay, m.now);
      if (!Object.is(got, want) && !(Math.abs(got - want) <= 1e-6))
        return `${at}: ended ${delay} in at ${got}, not ${want}`;
    }
    const x = read();
    shown.push({ at: m.now, x });
    if (r() < 0.01) {
      const late = delays.map((delay) => m.probe({ delay }).x);
      if (differs(late, x)) return `${at}: first probed late ${late}, met ${x}`;
    }
    const kept = voice.stints?.length ?? 0;
    if (ms !== 1e6 && kept > 3 * MOST) return `${at}: keeps ${kept} clocks`;
    if (ms === undefined || r() > 0.02) continue;
    const reach = shown.filter((s) => s.at > m.now - Math.min(ms, 3000) + 60);
    const then = pick(reach);
    const read1 = met.map((s) => m.project(then.at).probe(s).x);
    if (differs(read1, then.x)) return `${at}: projected to ${then.at} ${read1}, not ${then.x}`;
    if (r() < 0.5) continue;
    m.seek(then.at);
    const sought = read();
    if (differs(sought, then.x)) return `${at}: sought to ${then.at} ${sought}, not ${then.x}`;
    whole = stintsAt(whole, stintCount(voice.stints))?.slice() ?? [];
    shown = shown.filter((s) => s.at <= then.at);
  }
  return null;
}

it('a voice that lets go of its oldest clocks dates origins as one that keeps them all', () => {
  const failures: string[] = [];
  const seeds = Number(process.env.SEEDS ?? 400);
  const only = process.env.ONLY?.split(',').map(Number);
  for (const seed of only ?? Array.from({ length: seeds }, (_, i) => i + 1)) {
    const failure = run(seed);
    if (failure !== null) failures.push(failure);
  }
  expect(failures).toEqual([]);
}, 180_000);
