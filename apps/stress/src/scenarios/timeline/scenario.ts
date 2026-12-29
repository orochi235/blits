import { rng } from '@stress/rng';
import type { Finding, Make, Scenario } from '@stress/scenario';
import { build, copyInto, FRAME_MS, playhead, readAt, readInto, where } from './build';
import { editor } from './script';
import { draw } from './view';

const CHECKPOINTS = 20;
const TOLERANCE = 1e-6;
/** Frame lengths the fresh timelines step by; the first is the live one. */
const STEPS = [FRAME_MS, 1000 / 61, 1000 / 120, 1000 / 30];

interface Checkpoint {
  frame: number;
  now: number;
  /** The reel's clock: the timeline time on screen. */
  at: number;
  values: Float64Array;
  recent: string[];
}

const same = (a: number, b: number) =>
  Object.is(a, b) ||
  (Number.isFinite(a) &&
    Number.isFinite(b) &&
    Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(a), Math.abs(b)));

export const MAX_TIMELINE_SIZE = 20;

export const timeline: Make = ({ seed, size, lanes }) => {
  if (!(size > 0 && size <= MAX_TIMELINE_SIZE))
    throw new RangeError(`timeline size must be greater than 0 and at most ${MAX_TIMELINE_SIZE}`);
  const t = build(seed, size, lanes);
  const ed = editor(seed, t);
  const width = t.clips.length * 6;
  const pick = rng(seed + 0x2545f491);
  const kept: Checkpoint[] = [];
  let seen = 0;
  let wasScrubbing = false;
  let checked = 0;
  let framedAt = 0;

  /** Keeps a uniform sample of `CHECKPOINTS` frames out of however many play, each as `read` just left it. */
  function sample(f: number): void {
    const at = playhead(t);
    if (!Number.isFinite(at) || at < 0) return;
    seen++;
    const slot = kept.length < CHECKPOINTS ? kept.length : pick.int(seen);
    if (slot >= CHECKPOINTS) return;
    const values = new Float64Array(width);
    copyInto(t, values);
    kept[slot] = {
      frame: f,
      now: t.m.now,
      at,
      values,
      recent: ed.recent(),
    };
  }

  function step(f: number): void {
    const scrubbing = ed.act(f, playhead(t));
    if (!scrubbing) {
      if (wasScrubbing) t.m.rebase();
      t.m.sync(f * FRAME_MS);
      ed.played();
    }
    wasScrubbing = scrubbing;
  }

  /**
   * Runs fresh references on their own frame grids and projects every checkpoint from them, so they
   * differ from each other by frame length alone.
   */
  function check(): Finding[] {
    checked = 0;
    framedAt = 0;
    const found: Finding[] = [...ed.findings()];
    const order = kept.slice().sort((a, b) => a.at - b.at || a.frame - b.frame);
    const opened: ReturnType<typeof build>[] = [];
    try {
      const runs = STEPS.map((ms) => {
        const fresh = build(seed, size, lanes);
        opened.push(fresh);
        fresh.m.sync(0);
        return { ms, fresh, frame: 0, got: new Float64Array(width) };
      });
      const n0 = t.clips.length;
      let framed: Finding | undefined;
      for (const cp of order) {
        for (const run of runs) {
          while ((run.frame + 1) * run.ms <= cp.at) {
            run.fresh.m.sync(++run.frame * run.ms);
            readInto(run.fresh, run.got);
          }
          // A reference's reel starts at 0 and plays at rate 1, so its mix time is its reel time.
          readAt(run.fresh, cp.at, run.got);
        }
        checked++;
        const base = runs[0] as (typeof runs)[number];
        const unstable = new Set<number>();
        for (const run of runs.slice(1)) {
          for (let k = 0; k < width; k++) {
            if (same(base.got[k] as number, run.got[k] as number)) continue;
            if (!framed) {
              const { clip, field } = where(n0, k);
              framed = {
                kind: 'fail',
                at: cp.frame,
                what:
                  `a fresh timeline played forward at rate 1 reads differently by frame rate alone: at reel ${cp.at.toFixed(3)}, ` +
                  `clip ${clip} ${field} is ${base.got[k]} at ${(1000 / base.ms).toFixed(0)} fps and ${run.got[k]} at ${(1000 / run.ms).toFixed(0)} fps`,
              };
            }
            unstable.add(k);
          }
        }
        if (unstable.size > 0) framedAt++;
        const failing: number[] = [];
        for (let k = 0; k < width; k++)
          if (!unstable.has(k) && !same(cp.values[k] as number, base.got[k] as number))
            failing.push(k);
        const k = failing[0];
        if (k !== undefined) {
          const { clip, field } = where(n0, k);
          found.push({
            kind: 'fail',
            at: cp.frame,
            what:
              `frame ${cp.frame}, reel at ${cp.at.toFixed(3)} (mix time ${cp.now.toFixed(3)}): ` +
              `clip ${clip} ${field} live (pulled) ${cp.values[k]}, fresh (projected) ${base.got[k]}; ${failing.length} of ${width} numbers differ; ` +
              `recent: ${cp.recent.join('; ')}`,
          });
        }
      }
      if (framed) found.push(framed);
      return found;
    } finally {
      for (const fresh of opened) fresh.m.close();
    }
  }

  const scenario: Scenario = {
    name: 'timeline',
    frameMs: FRAME_MS,
    width,
    step,
    read: (out) => readInto(t, out),
    verify: sample,
    stats: () => ({
      voices: t.m.voices().length,
      now: t.m.now,
      reel: playhead(t),
      checked,
      framedAt,
      ...ed.stats(),
    }),
    check,
    draw: (ctx, w, h) => draw(t, ctx, w, h, playhead(t)),
    close: () => t.m.close(),
  };
  return scenario;
};
