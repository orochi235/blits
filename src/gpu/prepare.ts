import type { Mixer } from '../engine/mix/mixer.js';
import type { Voice } from '../engine/voice/voice.js';
import { type Answers, delayAnchorOf, varies } from './answers.js';
import { Col, ROW } from './columns.js';
import type { Room } from './eligible.js';
import { type Hosted, slotsOf } from './hosted.js';
import { type Mirror, type MotionRead, readableAt, timeAt } from './mirror.js';
import type { Mirrors } from './mirrors.js';
import type { Reads } from './reads.js';
import type { Entry, Placement, Regions } from './region.js';
import { type ChannelLookup, type Packed, packOf, type Runner, unpack } from './runner.js';
import { ROLE_PLACEHOLDER } from './stand-in.js';
import { elapsedOf, type Slot, type Table, voiceTable } from './table.js';
import { fadeCurve, sizeOf, type Timings } from './timings.js';
import { unreadOf } from './unread.js';
import { perSubject, type Weighs, weighsOf } from './weight.js';

const NO_VALUES = new Float32Array();
// The table stores a runner's number as f32. This exact integer has no kernel switch case.
const NO_RUNNER = 0x1000000;

export interface Preparing<I> {
  readonly mix: Mixer<I, unknown>;
  readonly voices: readonly Voice<I, unknown>[];
  readonly runners: readonly Runner[];
  readonly index: ReadonlyMap<string, number>;
  readonly codes: ChannelLookup;
  readonly list: readonly I[];
  readonly answers: Answers<I>;
  readonly mirrors: Mirrors;
  readonly timings: Timings;
  readonly reads: Reads<I>;
  readonly regions: Regions;
  readonly limit: number;
  readonly hosted: Hosted<I>;
  /** The voices folded through the host runner, `runners` giving it for each. */
  readonly hosting: ReadonlySet<Voice<I, unknown>>;
}

/** What a voice takes of the values buffer and the per-subject buffer, for `n` subjects. */
export function roomOf<I>(
  v: Voice<I, unknown>,
  codes: ChannelLookup,
  n: number,
  answers: Answers<I>,
): Room {
  const p = packOf(v.patch, codes) as Extract<Packed, { runner: Runner }>;
  const rows = p.perSubject === undefined ? 0 : n * (p.runner.stride ?? 0);
  const answer = varies(v as Voice<unknown, unknown>) ? answers.of(v) : null;
  const block = answer === null ? 0 : sizeOf(answer, (v.fade.in ?? 0) > 0);
  const curve = answer === null ? 0 : (fadeCurve(v, answer)?.length ?? 0);
  const reads = perSubject(v) ? n : 0;
  return { values: p.values.length + curve, persub: rows + block + reads };
}

/** Tests a stand-in's storage before any initializer or hosted patch is called. */
function fitsHosted<I>(p: Preparing<I>): boolean {
  const { voices, runners, hosting, answers, list, reads, codes } = p;
  const n = list.length;
  const hostStride = slotsOf(codes).stride;
  let values = 0;
  let persub = 0;
  for (const [k, v] of voices.entries()) {
    const answer = varies(v as Voice<unknown, unknown>) ? answers.of(v) : null;
    if (answer !== null) {
      persub += sizeOf(answer, (v.fade.in ?? 0) > 0);
      if (runners[k] !== ROLE_PLACEHOLDER) values += fadeCurve(v, answer)?.length ?? 0;
    }
    persub += reads.preciseOf(v)?.length ?? 0;
    if (runners[k] === ROLE_PLACEHOLDER) continue;
    if (hosting.has(v)) {
      values += p.hosted.maskOf(v, codes).length;
      persub += n * hostStride;
      continue;
    }
    const packed = packOf(v.patch, codes) as Extract<Packed, { runner: Runner }>;
    if (packed.perSubject !== undefined) {
      if (answer?.reach?.some((bits) => bits !== 0) === false) continue;
      persub += n * (packed.runner.stride ?? 0);
    }
    values += packed.values.length;
  }
  return Math.max(values, persub) * 4 <= p.limit;
}

/**
 * The frame's table and placement; 'unfit' where a mirror's stride disagreed and was unpacked, and
 * 'unhosted' where hosted values would not fit. Returns the refused voices where the host
 * runner cannot sample their patches.
 */
export function prepare<I>(
  p: Preparing<I>,
):
  | { table: Table; weighs: readonly Weighs[]; place: () => Placement }
  | { refused: Voice<I, unknown>[] }
  | 'unfit'
  | 'unhosted' {
  const { mix, voices, runners, codes, list, answers, mirrors: all, timings, reads, hosting } = p;
  if (hosting.size > 0 && !fitsHosted(p)) return 'unhosted';
  const mirrors: (Mirror<unknown> | undefined)[] = [];
  const commit: (() => void)[] = [];
  const empty = new Set<number>();
  const weighs = voices.map((v) => weighsOf(mix, v));
  const entries: Entry[] = voices.map((v, k) => {
    if (runners[k] === ROLE_PLACEHOLDER) {
      mirrors.push(undefined);
      return { owner: v, values: NO_VALUES };
    }
    if (hosting.has(v)) {
      mirrors.push(undefined);
      return { owner: v, values: p.hosted.maskOf(v, codes) };
    }
    const packed = packOf(v.patch, codes) as Extract<Packed, { runner: Runner }>;
    if (packed.perSubject === undefined) {
      mirrors.push(undefined);
      return { owner: v, values: packed.values };
    }
    const u = v as Voice<I, unknown>;
    const answer = varies(u as Voice<unknown, unknown>) ? answers.of(u) : null;
    const delays = answer?.delays ?? null;
    const now = mix.sampled;
    const unread = unreadOf(mix, u, answers, timings, reads.preciseOf(u), weighs[k] as Weighs);
    const holds = v.holdsFirstAt(now);
    const unstarted = v.unstarted(now);
    const t =
      delays === null ? elapsedOf(v, now) : unstarted && !holds ? Number.NaN : v.rawAt(now, 0);
    const opts: MotionRead =
      delays === null
        ? { unread }
        : {
            holds,
            first: unstarted && holds && !v.readsHeldClock,
            unread,
            delayAnchor: answer === null ? 0 : delayAnchorOf(answer, v.duration),
          };
    const m = all.of(
      v,
      packed.perSubject,
      packed.values,
      list,
      delays,
      answer?.reach ?? null,
      (row) => readableAt(timeAt(t, delays, row, opts), row, opts),
    );
    if (m.stride === 0) {
      empty.add(k);
      mirrors.push(undefined);
      return { owner: v, values: NO_VALUES };
    }
    mirrors.push(m as Mirror<unknown>);
    commit.push(() => {
      // A host reading only these buffers never samples. Commit only once the fold can run.
      m.prepare(t, mix.horizonFor(v, 0, now), opts);
      entries[k] = { owner: v, values: m.values() };
    });
    return { owner: v, values: packed.values };
  });
  // A patch packed before it met a subject could not check its axes; its mirror has met them now.
  const unfit = voices.filter((_, k) => {
    const m = mirrors[k];
    return m !== undefined && m.stride !== (runners[k] as Runner).stride;
  });
  if (unfit.length > 0) {
    for (const v of unfit) unpack(v.patch, codes);
    return 'unfit';
  }
  const subs = all.place(mirrors);
  const timing = timings.place(mix, voices, answers, all.length);
  const read = reads.place(voices, all.length + timings.length);
  const from = all.length + timings.length + reads.length;
  // Each fade curve's entry after every voice's, at `curves[k]` for voice k.
  const curves = voices.map((v, k) => {
    if (runners[k] === ROLE_PLACEHOLDER) return undefined;
    const c = timings.curveOf(v as Voice<unknown, unknown>);
    if (c === undefined) return undefined;
    entries.push(c);
    return entries.length - 1;
  });
  if (entries.reduce((n, e) => n + e.values.length, 0) * 4 > p.limit) return 'unhosted';
  reads.beginChoice();
  for (const [k, voice] of voices.entries())
    if (hosting.has(voice) || runners[k]?.authored !== undefined)
      reads.stage(mix, voice, list, answers);
  const host = p.hosted.place(
    mix,
    voices.map((voice, k) =>
      hosting.has(voice)
        ? {
            voice,
            reach: varies(voice as Voice<unknown, unknown>) ? answers.of(voice).reach : null,
            weigh: weighs[k] as Weighs,
            reads: reads.preciseOf(voice),
            clock: reads.clock(voice),
          }
        : undefined,
    ),
    list,
    codes,
    from,
    p.limit,
  );
  if (host === null) return 'unhosted';
  if ('refused' in host) return host;
  const slots: Slot[] = runners.map((r, k) => {
    const w = read[k];
    return {
      runner: r === ROLE_PLACEHOLDER || empty.has(k) ? NO_RUNNER : (p.index.get(r.key) as number),
      values: 0,
      sub: host.offsets[k] ?? (subs[k] as number),
      timing: timing[k],
      ...(w === undefined ? {} : { weights: w }),
    };
  });
  const table = voiceTable(mix, voices, slots, weighs);
  return {
    table,
    weighs,
    place: () => {
      for (const apply of commit) apply();
      const placed = p.regions.frame(entries, p.limit / 4);
      // The table can be checked before placement; fill the offsets after the choice is accepted.
      const bits = new Uint32Array(table.rows.buffer);
      for (let k = 0; k < voices.length; k++) {
        const c = curves[k];
        bits[k * ROW + Col.VALUES] = placed.offsets[k] as number;
        if (c !== undefined) bits[k * ROW + Col.EASE] = placed.offsets[c] as number;
      }
      return placed;
    },
  };
}
