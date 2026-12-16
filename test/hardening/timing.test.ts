import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  type Handle,
  type Mix,
  mix,
  type OwnerHandle,
  type Patch,
  sum,
  type VoiceSpec,
} from '../../src/index.js';
import { rng } from './fuzz/rng.js';

interface Pose {
  x: number;
}
// `BLITS_TIMING_SEEDS=60000` sweeps wider.
const SEEDS = Number(process.env.BLITS_TIMING_SEEDS ?? 3000);
const PART = 500;
const SUBJECTS = [0, 1, 2, 3];
const EDGE = 1e-6;

/** Writes 1 wherever it is read, so a pose of 0 says the voice shows the subject nothing. */
const on = (duration: number): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});

interface Scene {
  m: Mix<number, Pose>;
  h: Handle<number>;
  said: string;
  /**
   * Whether play itself shows frames where its own rules say none: an endless voice cued backward,
   * once its owner's owner runs back past that owner's start.
   */
  stray: boolean;
  named: boolean;
}

/** One voice with no freeze, alone or under up to two owners, the nearest of them sometimes a span. */
function scene(seed: number): Scene {
  const r = rng(seed);
  const rnd = () => r.i(1e6) / 1e6;
  const pick = <T>(list: readonly T[]): T => r.pick(list);
  const ms = (lo: number, hi: number) => Math.round((lo + rnd() * (hi - lo)) / 25) * 25;
  const m = mix<number, Pose>(
    { x: sum() },
    rnd() < 0.3 ? { history: { ms: 10_000, tape: createHistory } } : {},
  );
  const log: unknown[] = [];
  let owner: OwnerHandle<number> | undefined;
  let spanned = false;
  let back = false;
  const depth = pick([0, 0, 1, 1, 2]);
  for (let i = 0; i < depth; i++) {
    const last = i === depth - 1;
    const spec = {
      rate: pick([-2, -1, -0.5, 0, 0.5, 1, 1, 2]),
      start: ms(0, 600),
      ...(rnd() < 0.6 ? { seek: ms(-200, 1600) } : {}),
      ...(owner ? { owner } : {}),
    };
    // A span an owner runs back from past its budget is fitted again, and over, as it opens.
    if (last && !back && rnd() < 0.3) {
      spanned = true;
      const span = { ...spec, rate: Math.abs(spec.rate), duration: ms(200, 900) };
      log.push({ ...span, owner: undefined, span: true });
      owner = m.span(span);
      const first = ms(100, 400);
      log.push({ first });
      m.cue({ owner, patch: { ...on(first), at: () => ({ x: 0 }) } });
    } else {
      back ||= spec.rate < 0;
      log.push({ ...spec, owner: undefined });
      owner = m.owns(spec);
    }
  }
  const delays = SUBJECTS.map(() => ms(-200, 300));
  const aimed = SUBJECTS.filter(() => rnd() < 0.7);
  const named = rnd() < 0.5;
  const spec: VoiceSpec<number, Pose> = {
    patch: on(pick([0, 100, 250, 400])),
    loop: pick([false, false, 2, 3, true]),
    rate: pick([-2, -1, -0.5, 0, 0.5, 1, 1, 2]),
    ...(rnd() < 0.5 ? { seek: ms(-300, 1200) } : {}),
    ...(rnd() < 0.5 ? { stagger: (s: number) => delays[s] as number } : {}),
    ...(named ? { subjects: aimed } : rnd() < 0.5 ? { target: (s) => aimed.includes(s) } : {}),
    ...(spanned ? { ballast: rnd() < 0.3 } : { start: ms(0, 800) }),
  };
  if (spanned) {
    spec.rate = Math.abs(spec.rate ?? 1);
    if (spec.patch.duration === 0) spec.patch = on(250);
    if (spec.loop === true) spec.loop = 2;
  }
  log.push({ ...spec, duration: spec.patch.duration, delays, aimed, named });
  const h = m.cue(owner ? { ...spec, owner } : spec);
  const endless = spec.patch.duration === 0 || spec.loop === true;
  const stray = depth === 2 && endless && (spec.rate ?? 1) < 0;
  return { m, h, said: `seed ${seed} ${JSON.stringify(log)}`, stray, named };
}

describe('timing says what plays', () => {
  // Many at once would hold the worker past the time its pool waits to hear from it.
  it.each(Array.from({ length: Math.ceil(SEEDS / PART) }, (_, i) => i * PART + 1))(
    `for ${PART} random voices from seed %s`,
    (first) => {
      let shown = 0;
      let never = 0;
      for (let seed = first; seed < first + PART; seed++) {
        const { m, h, said, stray, named } = scene(seed);
        if (stray) continue;
        const before = m.timing(h, { subjects: SUBJECTS });
        m.sync(0);
        const t = m.timing(h, { subjects: SUBJECTS });
        // A span's child past its passes as it starts, shed or sought there, comes back a frame later
        // for a subject staggered later than any met, where it names none.
        if (!named && t.state === 'never' && said.includes('"span":true')) continue;
        const what = `${said}\n${JSON.stringify(t)}`;
        if (t.state === 'shows') {
          shown++;
          expect(before, what).toEqual(t);
        } else never++;
        const { plays, shows } = t;
        // A voice that doesn't name its subjects counts one with no stagger among them, and the rest
        // hold their last frame until that one's passes end too.
        const undelayed = m.timing(h).shows?.to ?? 0;
        if (plays && shows) {
          expect(shows.from, what).toBeGreaterThanOrEqual(plays.from);
          expect(shows.to, what).toBeLessThanOrEqual(plays.to);
        }
        const from = shows?.from ?? Number.POSITIVE_INFINITY;
        const to = shows?.to ?? Number.NEGATIVE_INFINITY;
        // Frames as it starts and first shows: a voice that names nobody meets its subjects only then,
        // and can be gone by the next frame for want of knowing one is staggered later.
        const frames = Array.from({ length: 214 }, (_, i) => i * 18.7);
        if (shows) frames.push(from + 0.001);
        for (const k of m.marks(0, 4000))
          if (k.voice === h.id && k.mark === 'start') frames.push(k.timestamp + 0.001);
        for (const at of frames.sort((a, b) => a - b)) {
          m.sync(at);
          for (const s of SUBJECTS) {
            const is = m.probe(s).x !== 0;
            const own = t.subjects.find((x) => x.subject === s);
            const wrong = (how: string) => `${what}\nsubject ${s} at ${at}: ${how}`;
            if (is && !own) expect.fail(wrong('shows, and is not reached'));
            // A clock held past a subject's passes, or right at their end, holds a frame for good.
            if (!own || (is && t.rate === 0 && own.to === own.from)) continue;
            if (!is) {
              if (at > Math.max(own.from, from) + EDGE && at < Math.min(own.to, to) - EDGE)
                expect.fail(wrong('shows nothing in its passes'));
            } else if (own.to > own.from && at < own.from - EDGE)
              expect.fail(wrong('shows before its passes'));
            else if (at < own.to - EDGE) {
              if (at < from - EDGE || at > to + EDGE) expect.fail(wrong('shows where cut'));
            } else if (at > Math.max(plays?.to ?? 0, undelayed) + EDGE)
              expect.fail(wrong('holds too long'));
          }
        }
      }
      expect(shown).toBeGreaterThan(PART / 4);
      expect(never).toBeGreaterThan(PART / 20);
    },
    120_000,
  );
});
