import { rng } from '@stress/rng';
import type { Finding, Make, Scenario } from '@stress/scenario';
import { build, buildEnd, FRAME_MS, inEntrance, readInto, slideEnd, where } from './build';
import { doneWatch } from './done';
import { presenter, type Target } from './script';
import { draw } from './view';

/** Up to 200 slides, built whole before the first frame at a cost that grows faster than their count. */
export const MAX_DECK_SIZE = 5;
const CHECKPOINTS = 40;
/** Frames sampled while the last target's build is playing, in slots no settled frame can take. */
const MID_BUILD = 20;
/** Frames sampled anywhere after that build, until the next press. */
const AFTER_BUILD = 20;
const TOLERANCE = 1e-6;
/** The fresh decks' frame lengths; the first is the live one. */
const STEPS = [FRAME_MS, 1000 / 45];

interface Checkpoint {
  frame: number;
  /** The mix time the live deck read at, and the start mark it was sought to. */
  now: number;
  start: number;
  label: string;
  /** Whether the build was still playing. */
  mid: boolean;
  values: Float64Array;
  recent: string[];
}

/** Whether two numbers match. One that is not finite is reported by itself, and has nothing to compare. */
const agree = (a: number, b: number) =>
  !Number.isFinite(a) ||
  !Number.isFinite(b) ||
  Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(a), Math.abs(b));

export const deck: Make = ({ seed, size, lanes }) => {
  if (!(size > 0 && size <= MAX_DECK_SIZE))
    throw new RangeError(`deck size must be greater than 0 and at most ${MAX_DECK_SIZE}`);
  const d = build(seed, size, lanes);
  const pres = presenter(seed, d);
  const watch = doneWatch(d.handles, d.builds.map(slideEnd));
  const unwatch = d.m.onSeek(({ at, back }) => {
    if (back) watch.soughtBack(at);
    else watch.soughtForward(at);
  });
  const width = d.elems.length * 2;
  const pick = rng(seed + 0x2545f491);
  const kept: Checkpoint[] = [];
  const midBuild: Checkpoint[] = [];
  const afterBuild: Checkpoint[] = [];
  let seen = 0;
  let seenMid = 0;
  let seenAfter = 0;
  let checked = 0;
  let checkedMid = 0;
  let framedAt = 0;
  let frame = -1;

  /** Keeps a uniform sample of `cap` of the `seen` frames offered to `into`. */
  function keep(into: Checkpoint[], cap: number, seen: number, f: number, t: Target): void {
    const slot = into.length < cap ? into.length : pick.int(seen);
    if (slot >= cap) return;
    const values = new Float64Array(width);
    readInto(d, values);
    into[slot] = {
      frame: f,
      now: d.m.now,
      start: t.build.start,
      label: `slide ${t.build.slide} build ${t.build.build}`,
      mid: inEntrance(t.build, d.m.now),
      values,
      recent: t.recent,
    };
  }

  function record(f: number): void {
    const t = pres.settled();
    if (t) keep(kept, CHECKPOINTS, ++seen, f, t);
    const l = pres.latest();
    if (!l) return;
    const now = d.m.now;
    if (inEntrance(l.build, now)) keep(midBuild, MID_BUILD, ++seenMid, f, l);
    else if (now >= buildEnd(l.build)) keep(afterBuild, AFTER_BUILD, ++seenAfter, f, l);
  }

  function advance(f: number): void {
    frame = f;
    d.m.sync(f * FRAME_MS);
  }

  function step(f: number): void {
    pres.act(f);
    advance(f);
  }

  /** Runs outside the step measurement, so the promise checker's pass over the deck is not timed. */
  function verify(f: number): void {
    watch.scan(f, d.m.now);
    record(f);
  }

  /** Plays on with no presses until every build due to end, or ended, has done so and resolved, or used up its grace. */
  async function settleDone(): Promise<void> {
    // Handlers the last frame queued run first, so a done that has resolved costs no further frame.
    await null;
    while (watch.outstanding()) {
      advance(frame + 1);
      watch.scan(frame, d.m.now);
      await null;
    }
  }

  /**
   * Fresh decks sought straight to a checkpoint's build and played on to its mix time, at the live
   * frame length and at another. Numbers on which they disagree depend on the frame rate alone, so
   * they are reported once and left out of the comparison with the live deck.
   */
  async function check(): Promise<Finding[]> {
    await settleDone();
    checked = 0;
    checkedMid = 0;
    framedAt = 0;
    const found: Finding[] = [
      ...pres.errors().map((what) => ({ kind: 'fail' as const, what })),
      ...watch.findings(),
    ];
    if (d.markIssue) found.push(d.markIssue);
    /** Mark issues already reported: the deck is built alike each time, so one could repeat in every replay. */
    const markIssues = new Set([d.markIssue?.what]);
    let framed: Finding | undefined;
    const sampled = new Map(kept.map((cp) => [cp.frame, cp]));
    for (const cp of [...midBuild, ...afterBuild]) sampled.set(cp.frame, cp);
    for (const cp of [...sampled.values()].sort((a, b) => a.frame - b.frame)) {
      const runs = STEPS.flatMap((ms) => {
        const failed = (how: string) => {
          found.push({
            kind: 'fail',
            at: cp.frame,
            what: `fresh replay of ${cp.label} at mix ${cp.now.toFixed(3)} and ${(1000 / ms).toFixed(0)} fps ${how}`,
          });
          return [];
        };
        try {
          const fresh = build(seed, size, lanes);
          const got = new Float64Array(width);
          const delta = cp.now - cp.start;
          const n = Math.max(1, Math.ceil(delta / ms - 1e-9));
          try {
            if (fresh.markIssue) {
              const { what } = fresh.markIssue;
              if (markIssues.has(what)) return [];
              markIssues.add(what);
              return failed(`was built with its marks wrong: ${what}`);
            }
            fresh.m.seek(cp.start);
            if (fresh.m.now !== cp.start)
              return failed(`landed at mix ${fresh.m.now}, not ${cp.start}`);
            for (let j = 1; j <= n; j++) fresh.m.sync(j === n ? delta : j * ms);
            // The last sync's rounding can differ from the live clock's; a frame's worth cannot.
            if (!(Math.abs(fresh.m.now - cp.now) <= TOLERANCE))
              return failed(`ended at mix ${fresh.m.now}, not ${cp.now}`);
            readInto(fresh, got);
          } finally {
            fresh.m.close();
          }
          return [{ ms, got }];
        } catch (e) {
          return failed(`threw ${String(e)}`);
        }
      });
      const poses = [
        { label: 'live', values: cp.values },
        ...runs.map(({ ms, got }) => ({
          label: `fresh at ${(1000 / ms).toFixed(0)} fps`,
          values: got,
        })),
      ];
      const invalid = poses.flatMap(({ label, values }) => {
        const k = values.findIndex((value) => !Number.isFinite(value));
        return k < 0 ? [] : [`${label} ${where(d, k)} is ${values[k]}`];
      });
      if (invalid.length > 0) {
        found.push({
          kind: 'fail',
          at: cp.frame,
          what: `nonfinite pose at ${cp.label} at mix ${cp.now.toFixed(3)}: ${invalid.join(', ')}`,
        });
      }
      // Compare each channel using the available finite values, in cadence order.
      const [fast, slow] = runs;
      if (!fast) continue;
      let unstable = false;
      let first = -1;
      let reference = fast;
      let differ = 0;
      for (let k = 0; k < width; k++) {
        const a = fast.got[k] as number;
        const b = slow?.got[k];
        if (slow && b !== undefined && !agree(a, b)) {
          framed ??= {
            kind: 'fail',
            at: cp.frame,
            what:
              `a fresh deck sought to ${cp.label} reads differently by frame rate alone: ${where(d, k)} is ` +
              `${a} at ${(1000 / fast.ms).toFixed(0)} fps and ${b} at ${(1000 / slow.ms).toFixed(0)} fps`,
          };
          unstable = true;
          continue;
        }
        const run = !Number.isFinite(a) && slow ? slow : fast;
        if (agree(cp.values[k] as number, run.got[k] as number)) continue;
        differ++;
        if (first < 0) {
          first = k;
          reference = run;
        }
      }
      if (unstable) framedAt++;
      if (invalid.length === 0 && runs.length === STEPS.length) {
        checked++;
        if (cp.mid) checkedMid++;
      }
      if (first < 0) continue;
      found.push({
        kind: 'fail',
        at: cp.frame,
        what:
          `frame ${cp.frame}, ${cp.mid ? 'mid-build in' : 'settled on'} ${cp.label} at mix ${cp.now.toFixed(3)}: ${where(d, first)} live ` +
          `${cp.values[first]} fresh ${reference.got[first]} at ${(1000 / reference.ms).toFixed(0)} fps, ${differ} of ${width} numbers differ; recent: ${cp.recent.join('; ')}`,
      });
    }
    if (framed) found.push(framed);
    return found;
  }

  const scenario: Scenario = {
    name: 'deck',
    frameMs: FRAME_MS,
    width,
    step,
    read: (out) => readInto(d, out),
    verify,
    stats: () => ({
      voices: d.m.voices().length,
      now: d.m.now,
      checked,
      checkedMid,
      framedAt,
      ...pres.stats(),
      ...watch.stats(),
    }),
    check,
    draw: (ctx, w, h) => draw(d, ctx, w, h),
    close() {
      unwatch();
      d.m.close();
    },
  };
  return scenario;
};
