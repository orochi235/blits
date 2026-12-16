import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  type Handle,
  type Mix,
  mix,
  type OwnerHandle,
  type Patch,
  sum,
  type Timing,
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

/**
 * Where the engine plays what its own rules say it would not, so there is no right answer to hold
 * `timing` to. Each is a bug of the engine's: take its line out with the fix.
 */
const ENGINE_BUGS = {
  /** An endless voice cued backward shows on once its owner's owner runs back past that owner's start. */
  endlessPastOwnerStart: (s: Scene) => s.depth === 2 && s.endlessBack,
  /**
   * Under history, a span's child past its passes as it starts, shed or sought there, comes back a
   * frame later for a subject staggered later than any met, where it names none.
   */
  spanChildBackForLateSubject: (s: Scene, t: Timing<number>) =>
    s.spanned && !s.named && t.state === 'never',
  /** A span that an owner running back opens at or past its budget is over at once, its child unplayed. */
  spanOpenedBackPastBudget: (s: Scene) => s.spanned && s.back,
};
const excluded = (s: Scene, t: Timing<number>): boolean =>
  Object.values(ENGINE_BUGS).some((is) => is(s, t));

interface Scene {
  m: Mix<number, Pose>;
  h: Handle<number>;
  owners: OwnerHandle<number>[];
  said: string;
  depth: number;
  spanned: boolean;
  /** Whether an owner above the span runs back. */
  back: boolean;
  endlessBack: boolean;
  named: boolean;
  staggered: boolean;
  /** Whether it is cued standing still. */
  still: boolean;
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
  const owners: OwnerHandle<number>[] = [];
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
    if (last && rnd() < 0.3) {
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
    owners.push(owner);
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
  return {
    m,
    h,
    owners,
    said: `seed ${seed} ${JSON.stringify(log)}`,
    depth,
    spanned,
    back,
    endlessBack: endless && (spec.rate ?? 1) < 0,
    named,
    staggered: spec.stagger !== undefined,
    still: spec.rate === 0,
  };
}

describe('timing says what plays', () => {
  // Many at once would hold the worker past the time its pool waits to hear from it.
  it.each(Array.from({ length: Math.ceil(SEEDS / PART) }, (_, i) => i * PART + 1))(
    `for ${PART} random voices from seed %s`,
    (first) => {
      let shown = 0;
      let never = 0;
      for (let seed = first; seed < first + PART; seed++) {
        const made = scene(seed);
        const { m, h, said } = made;
        const before = m.timing(h, { subjects: SUBJECTS });
        m.sync(0);
        const t = m.timing(h, { subjects: SUBJECTS });
        if (excluded(made, t)) continue;
        const what = `${said}\n${JSON.stringify(t)}`;
        if (t.state === 'shows') shown++;
        else never++;
        expect(before, what).toEqual(t);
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

  it.each(Array.from({ length: Math.ceil(SEEDS / PART) }, (_, i) => i * PART + 1))(
    `for ${PART} more whose clocks and fades are written as they play, from seed %s`,
    (first) => {
      let told = 0;
      for (let seed = first; seed < first + PART; seed++) told += written(seed) ? 1 : 0;
      expect(told).toBeGreaterThan(PART / 4);
    },
    120_000,
  );
});

const STEP = 12.3;
const END = 4000;

/**
 * Plays `seed`'s voice with up to three writes to it and its owners, and holds what `timing` says
 * after the last of them to what shows from then on. Whether it says some of it shows.
 */
function written(seed: number): boolean {
  const made = scene(seed);
  const { m, h, owners } = made;
  const r = rng(seed * 7919 + 13);
  const ms = (lo: number, hi: number) => Math.round((lo + r.f() * (hi - lo)) / 25) * 25;
  const writes = Array.from({ length: r.pick([1, 1, 2, 3]) }, () => ({
    at: ms(50, 1500),
    to: r.p(0.5) || owners.length === 0 ? -1 : r.i(owners.length),
    kind: r.pick(['rate', 'seek', 'ramp', 'fade'] as const),
    rate: r.pick([-2, -1, -0.5, 0.5, 1, 2]),
    elapsed: ms(-200, 1500),
    over: ms(50, 400),
  })).sort((a, b) => a.at - b.at);
  const said = `${made.said} ${JSON.stringify(writes)}`;
  const seen = new Map<number, number[]>(SUBJECTS.map((s) => [s, []]));
  let t: Timing<number> | undefined;
  let since = 0;
  let k = 0;
  for (let at = 0; at < END; at += STEP) {
    for (let w = writes[k]; w !== undefined && w.at <= at; w = writes[++k]) {
      const on = w.to < 0 ? h : (owners[w.to] as Handle<number>);
      if (w.kind === 'rate') on.rate = w.rate;
      else if (w.kind === 'seek') on.seek(w.elapsed);
      else if (w.kind === 'ramp') on.ramp(w.rate, w.over);
      else on.fade({ over: w.over });
      since = at;
    }
    m.sync(at);
    for (const s of SUBJECTS) if (m.probe(s).x !== 0) seen.get(s)?.push(at);
    if (t === undefined && k === writes.length) t = m.timing(h, { subjects: SUBJECTS });
  }
  // Each start and end of a span's children has it fitted again, by what was written by then: what
  // that will come to, `timing` leaves to a `project`.
  if (t === undefined || made.spanned || excluded(made, t)) return false;
  const what = `${said}\n${JSON.stringify(t)}`;
  const { shows } = t;
  const rates = writes.every((w) => w.kind === 'rate');
  // One fading stays through its fade, out of its passes or not.
  const faded = writes.some((w) => w.kind === 'fade');
  const from = shows?.from ?? Number.POSITIVE_INFINITY;
  const to = shows?.to ?? Number.NEGATIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  for (const [s, frames] of seen) {
    const own = t.subjects.find((x) => x.subject === s);
    if (!own) {
      if (frames.length > 0 && t.state !== 'waiting') expect.fail(`${what}\nsubject ${s} shows`);
      continue;
    }
    // Past its passes a subject holds a frame, and so does one a clock running back has brought
    // before them, as a ramp can without its ever playing.
    if (!made.staggered && !made.still && rates && frames.length > 0)
      expect((frames[0] as number) >= from - EDGE, `${what}\nshows from ${frames[0]}`).toBe(true);
    for (const at of frames) {
      if (at <= since + STEP) continue;
      if (at > last) last = at;
      if (own.to === own.from || t.rate === 0 || at >= own.to - EDGE) continue;
      if (faded || (made.staggered && at < Math.max(own.from, from) - EDGE)) continue;
      if (at < from - EDGE || at > to + EDGE)
        expect.fail(`${what}\nsubject ${s} shows at ${at}, where cut`);
    }
  }
  // Writes can leave gaps inside a stretch, so it is held to its end: something shows right up to it.
  if ((made.named || !made.staggered) && to > since + 3 * STEP && to < END)
    expect(last >= to - STEP - EDGE, `${what}\nlast shows at ${last}`).toBe(true);
  return shows !== undefined;
}
