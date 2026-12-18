import { describe, expect, it } from 'vitest';
import { crossing, lastRunBack, originOf } from '../../src/engine/time/map.js';
import { ownerReading } from '../../src/engine/time/owner.js';
import { inForce } from '../../src/engine/time/stints.js';
import { type Chain, chain, crossings, type Log, readsAt, TICK } from './fuzz/chains.js';
import { rng } from './fuzz/rng.js';

const [FROM, TO] = (process.env.BLITS_CHAIN_SEEDS ?? '1-2000').split('-').map(Number) as [
  number,
  number,
];

const log = (...frames: (number | [number, number])[]): Log => ({
  opened: frames.map((f) => (typeof f === 'number' ? f : f[0])),
  closed: frames.map((f) => (typeof f === 'number' ? f : f[1])),
});

describe('the scan', () => {
  it('finds a crossing each way', () => {
    const l = log(0, 10, 20, 10, 0);
    expect(crossings(l, 15, 1)).toEqual([{ lo: 1, hi: 2, jumped: false }]);
    expect(crossings(l, 15, -1)).toEqual([{ lo: 2, hi: 3, jumped: false }]);
  });
  it('finds a jump at the frame of its call', () => {
    expect(crossings(log(0, [10, 50], 60), 30, 1)).toEqual([{ lo: 1, hi: 1, jumped: true }]);
  });
  it('dates a plateau from the frame that reached it, and finds nothing never read', () => {
    expect(crossings(log(0, 5, 10, 10, 10, 15), 10, 1)).toEqual([{ lo: 1, hi: 2, jumped: false }]);
    expect(crossings(log(0, 10, 20), 30, 1)).toEqual([]);
  });
});

/** Times to ask about: between what the clock read, so none falls on an edge two answers share. */
function asked(c: Chain, seed: number): number[] {
  const r = rng(seed * 31 + 5);
  return Array.from({ length: 6 }, () => {
    const at = c.log.closed[r.i(c.log.closed.length)] as number;
    return at + r.f() * 0.37 + 0.01;
  }).filter(Number.isFinite);
}

/** What a walk answers that the log does not bear out. */
type Law = (c: Chain, e: number, seed: number) => string | null;

const now = (c: Chain) => (c.log.opened.length - 1) * TICK;

const last: (way: 1 | -1) => Law = (way) => (c, e) => {
  const got = crossing(c.voice, e, -Infinity, now(c), way, true);
  const want = crossings(c.log, e, way)
    .filter((x) => !x.jumped)
    .at(-1);
  if (want === undefined)
    return got === -Infinity || readsAt(c.log, e, got) ? null : `${got}, never crossed`;
  if (got >= want.lo * TICK - 1e-6 && (got <= want.hi * TICK + 1e-6 || readsAt(c.log, e, got)))
    return null;
  return `${got}, crossed by ${want.lo}..${want.hi}`;
};

const LAWS: Record<string, Law> = {
  'crossing, forward': last(1),
  'crossing, backward': last(-1),
  // Its records were rebuilt, so nothing it crossed before counts.
  'crossing, since a rebuild': (c, e) => {
    for (const way of [1, -1]) {
      const got = crossing(c.voice, e, -Infinity, now(c), way);
      if (got < c.rebuiltAt * TICK && got !== -Infinity) return `${got}, rebuilt at ${c.rebuiltAt}`;
    }
    return null;
  },
  originOf: (c, e) => {
    // Run only forward, the clock has one answer; run back, or entered past it, there are several.
    const { opened, closed } = c.log;
    for (let i = 1; i < opened.length; i++)
      if (!((opened[i] as number) >= (closed[i - 1] as number)) || closed[i] !== opened[i])
        return null;
    const want = crossings(c.log, e, 1)[0];
    if (want === undefined || want.jumped) return null;
    const got = originOf(c.voice, e, true);
    if (got >= want.lo * TICK - 1e-6 && (got <= want.hi * TICK + 1e-6 || readsAt(c.log, e, got)))
      return null;
    return `${got}, first crossed by ${want.lo}..${want.hi}`;
  },
  lastRunBack: (c, e, seed) => {
    if (c.voice.owner === null) return null;
    const from = rng(seed).i(c.log.opened.length - 1);
    const a = c.log.closed[from] as number;
    const b = c.log.closed.at(-1) as number;
    if (!(a >= e && b <= e)) return null;
    const got = lastRunBack(c.voice, e, from * TICK, now(c));
    const want = crossings(c.log, e, -1)
      .filter((x) => x.lo > from || (x.lo === from && !x.jumped))
      .at(-1);
    if (want === undefined) return null;
    if (got >= want.lo * TICK - 1e-6 && (got <= want.hi * TICK + 1e-6 || readsAt(c.log, e, got)))
      return null;
    return `${got} from ${from}, crossed by ${want.lo}..${want.hi}${want.jumped ? ' at a jump' : ''}`;
  },
  // By the controls now: not past a ramp's turn, nor a change the voice takes again further on.
  reaches: (c, e) => {
    const { got, t } = c.next(e);
    if (got === undefined) return null;
    const all = [...crossings(c.log, e, 1), ...crossings(c.log, e, -1)];
    const want = all.filter((x) => x.hi * TICK > t).sort((x, y) => x.lo - y.lo)[0];
    if (want === undefined)
      return got <= t || got > now(c) - 2 * TICK || readsAt(c.log, e, got)
        ? null
        : `${got}, not met`;
    if (got >= want.lo * TICK - 1e-6 && got <= want.hi * TICK + 1e-6) return null;
    return got > t && got < want.lo * TICK && readsAt(c.log, e, got)
      ? null
      : `${got} at ${t}, next met by ${want.lo}..${want.hi}`;
  },
};

/**
 * The wrong answers that stand, exactly, so that a fix takes its own off; docs/TODO.md has each cause.
 * `seeds` are chains with nothing a walk is known to lose sight of. `chains` counts the others that
 * answer wrong by what happened in them, one chain under each that did: see `Lost`.
 */
const KNOWN: Record<string, { seeds: number[]; chains: Record<string, number> }> = {
  'crossing, forward': { seeds: [], chains: { behind: 82, rebuilt: 193, sought: 57, still: 21 } },
  // `crossing` takes `backWith` where no clock running back read the time.
  'crossing, backward': {
    seeds: [488, 1174, 1361, 1496],
    chains: { behind: 88, rebuilt: 172, sought: 60, still: 26 },
  },
  // A crossing found hides a jump after it.
  lastRunBack: { seeds: [1303], chains: { behind: 18, rebuilt: 32, sought: 19, still: 30 } },
  // A child put back on a clock from before the seek is asked about it all the same.
  'crossing, since a rebuild': {
    seeds: [],
    chains: { behind: 10, rebuilt: 18, sought: 9, still: 7 },
  },
  originOf: { seeds: [], chains: { still: 1 } },
  reaches: { seeds: [], chains: {} },
};

/** Every answer the log does not bear out: by law, the seeds of chains with nothing known against them, and a count of the rest by what is. */
function wrong(): Record<string, { seeds: Record<number, string>; known: Record<string, number> }> {
  const out = Object.fromEntries(
    Object.keys(LAWS).map((name) => [
      name,
      { seeds: {} as Record<number, string>, known: {} as Record<string, number> },
    ]),
  );
  for (let seed = FROM; seed <= TO; seed++) {
    const c = chain(seed);
    const es = asked(c, seed);
    for (const [name, law] of Object.entries(LAWS)) {
      if (name === 'reaches') c.on(es);
      let why: string | null = null;
      for (const e of es) {
        const said: string | null = why === null ? law(c, e, seed) : null;
        if (said !== null) why = `for ${e}: ${said}`;
      }
      if (why === null) continue;
      const got = out[name] as (typeof out)[string];
      if (c.lost.size === 0) got.seeds[seed] = `${why}\n${c.said}`;
      else for (const l of c.lost) got.known[l] = (got.known[l] ?? 0) + 1;
    }
  }
  return out;
}

describe('the walks answer what the clocks read', () => {
  const got = wrong();
  it.each(Object.keys(LAWS))('%s', (name) => {
    const { seeds, known } = got[name] as (typeof got)[string];
    const want = KNOWN[name] as (typeof KNOWN)[string];
    expect(Object.keys(seeds).map(Number), Object.values(seeds).join('\n\n')).toEqual(
      want.seeds.filter((s) => s >= FROM && s <= TO),
    );
    if (FROM === 1 && TO === 2000) expect(known).toEqual(want.chains);
  });
});

/** Where the stint in force at its owner's time is not the clock a voice's fields have it on. */
function astray(c: Chain): string | null {
  for (let v: Chain['voice'] | null = c.voice; v !== null; v = v.owner) {
    if (v.stints === null) {
      if (v.clocks !== null || v.earlier !== null || v.later !== null) return 'no list';
      continue;
    }
    const t = v.owner === null ? c.m.now : ownerReading(v.owner, c.m.now);
    // Its owner has not started, so it shows nothing on any clock.
    if (t === -Infinity) continue;
    const s = inForce(v.stints, t);
    if (s.n !== v.stint) return `at ${c.m.now}: on ${v.stint}, ${s.n} in force at ${t}`;
    if (s.rate !== v.rate || s.anchorNow !== v.anchorNow || s.anchorElapsed !== v.anchorElapsed)
      return `at ${c.m.now}: stint ${s.n} is not its clock`;
  }
  return null;
}

it('the stint in force is the clock each voice runs on, played and sought back', () => {
  const wrong: Record<number, string> = {};
  for (let seed = FROM; seed <= TO; seed++) {
    let why: string | null = null;
    const c = chain(seed, (at) => {
      why ??= astray(at);
    });
    const r = rng(seed + 3);
    const ats = Array.from({ length: 10 }, () => r.i(c.log.opened.length)).sort((a, b) => b - a);
    for (const at of ats) {
      if (why !== null) break;
      c.m.seek(at * TICK);
      why = astray(c);
      if (why !== null) why = `sought ${at}: ${why}`;
    }
    if (why !== null) wrong[seed] = `${why}\n${c.said}`;
  }
  expect(wrong).toEqual({});
});
