import { cover, uncovers } from '../../../values/color/coverage.js';
import { between, left, progress } from '../../../values/motion/easing/tweened.js';
import { RunFlag } from '../../../values/motion/laws/stretch.js';
import { type Motions, RunField } from '../../../values/motion/motions.js';

import { foldAxes, foldNumber } from '../../fold/channels.js';
import { reading } from '../../mix/signals/reading.js';
import { absent } from '../../subject/numbers.js';
import type { Subject } from '../../subject/subject.js';
import { clampWeight, passAt, same, weighed } from '../../time/clock.js';
import { isUnread } from '../../voice/records/held.js';
import { Arg, keepProbed, type Lane, type Laned, Per, type Positions, Row } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { owableAlone } from '../meet.js';
import { Sampled, unbareLane } from './bare.js';

/**
 * A motion voice's fill: what `one` and `move` do for each subject, in one loop for the common
 * case, a subject not yet probed this frame with nothing pending, and through `move` for the rest.
 */
export function runMotion<I, O>(lanes: Lanes<I, O>, lane: Lane<I, O>, run: Motions<I>): void {
  const voice = lane.voice;
  const data = lane.data;
  const per = lanes.per;
  const list = lane.list;
  const records = lane.records;
  const ch = lane.chans[0] as Laned;
  const fills = lanes.fills;
  const from = lanes.frameProbes;
  const lately = lanes.lately;
  const seeks = voice.seeks;
  const elapsedNow = voice.elapsedAt(lanes.now);
  const before = voice.holdsFirstAt(lanes.now);
  const flat = lane.flat;
  const parts = voice.parts !== null;
  const signal = typeof voice.spec.weight === 'function';
  // On a frame's first fill no probe has read a subject yet, so none needs `move` for that.
  const probed = lanes.probes !== from;
  const gain = lanes.gain;
  const whole = clampWeight(voice.weight) * gain;
  const arg = lanes.arg;
  const n = run.n;
  const op = ch.op;
  // `foldNumber`'s sum written out, its op asked once a fill rather than once an axis.
  const sum = op === 'sum';
  if (n > 0) lane.room(list.length, n);
  const samples = lane.samples;
  const landed = lane.landed;
  const xs = run.xs;
  // A tween in a space is no straight line between its ends: `sampleBare` reads it in its space.
  const ease = run.space !== null ? undefined : run.ease;
  // A tween whose stretches tell the lane before they change keeps no sample: see `unbareLane`.
  let watching = lanes.motionLanes.get(run);
  if (watching === undefined) {
    watching = new Set();
    lanes.motionLanes.set(run, watching);
    run.watchLanes(lanes);
  }
  watching.add(lane);
  const own = ease !== undefined && !signal;
  const folds = n === ch.axes && ch.plain;
  const coverage = ch.coverage?.axes === n ? ch.coverage : null;
  // The weight a voice with a fade and no subject ramps gives every subject at one fade: worked
  // out again for a zero, whose sign a hit by `===` would not keep.
  let fadeOf = Number.NaN;
  let baseOf = Number.NaN;
  let faded = 0;
  let p = 0;
  try {
    for (; p < list.length; p++) {
      // Its signal just made kept state: no further call this fill, the general path makes them.
      if (signal && voice.keeping) return;
      const slot = list[p] as number;
      const o = p * Row.STRIDE;
      const q = slot * Per.SLOT;
      keepProbed(data, o, per, q, fills);
      if (lately >= 0 && lanes.unread(slot)) {
        unbareLane(lane, p);
        continue;
      }
      const delay = data[o + Row.DELAY] as number;
      const raw = elapsedNow - delay;
      const elapsed = raw < 0 && before ? 0 : raw;
      if (!(elapsed >= 0)) {
        unbareLane(lane, p);
        data[o + Row.WEIGHT] = 0;
        continue;
      }
      if (!flat) {
        const since = data[o + Row.SINCE] as number;
        if (!lane.weighed || !same(since, lane.weighedSince)) {
          lane.fade = lanes.host.envelope(voice, since);
          lane.weighed = true;
          lane.weighedSince = since;
        }
      }
      let w: number;
      if (signal) {
        arg[Arg.ELAPSED] = elapsed;
        arg[Arg.PASS] = passAt(elapsed, voice.duration, voice.passes);
        arg[Arg.FADE] = lane.fade;
        const rec = records[p] as Subject<unknown>;
        if (!lanes.signalled(voice, slot, rec)) {
          unbareLane(lane, p);
          data[o + Row.WEIGHT] = 0;
          continue;
        }
        w = arg[Arg.WEIGHT] as number;
      } else if (parts) w = weighed(voice.weight, lane.fade, lanes.parting(voice, slot)) * gain;
      else if (flat) w = whole;
      else {
        const fade = lane.fade;
        const base = voice.weight;
        if (fade !== fadeOf || base !== baseOf || fade === 0 || base === 0) {
          fadeOf = fade;
          baseOf = base;
          faded = weighed(base, fade, 1) * gain;
        }
        w = faded;
      }
      data[o + Row.WEIGHT] = w;
      // A silent first read still clears the motion's outstanding staggered subject.
      // One read only on the first frame it held before its start is met once past it.
      if (data[o + Row.MET] === 0) {
        const rec = records[p] as Subject<unknown>;
        if (raw < 0 ? Number.isNaN(rec.probed) : isUnread(rec)) {
          unbareLane(lane, p);
          lanes.late.push(slot);
          continue;
        }
        if (!(raw < 0)) data[o + Row.MET] = 1;
      }
      if (!(w > 0)) {
        if ((per[q + Per.LANE_PROBE] as number) > from)
          settle(lanes, lane, p, slot, records[p] as Subject<unknown>);
        else data[o + Row.SAMPLED] = -1;
        continue;
      }
      const ms = data[o + Row.MSLOT] as number;
      // `bareAt` and `scalar` written out: V8 leaves them and `base` out of line here.
      let b = -1;
      let scalar = false;
      if (ms >= 0) {
        b = run.origin + ms * run.stride;
        const f = run.runs[b + RunField.FLAGS] as number;
        if ((f & (RunFlag.PENDING | RunFlag.OLDER)) !== 0) b = -1;
        scalar = (f & RunFlag.SCALAR) !== 0;
      }
      if (
        b < 0 ||
        (probed &&
          ((per[q + Per.LANE_PROBE] as number) > from ||
            (per[q + Per.GENERAL_PROBE] as number) > from))
      ) {
        arg[Arg.ELAPSED] = elapsed;
        arg[Arg.DELAY] = delay;
        arg[Arg.WEIGHT] = w;
        move(lanes, lane, run, p, slot, records[p] as Subject<unknown>);
        continue;
      }
      const runs = run.runs;
      if (own && folds && scalar === ch.scalar) {
        const base = slot * n;
        const x = b + RunField.X0;
        const g = x + 2 * n;
        // A bare position's stretch tells the lane before it changes, and a sample's progress rounds
        // monotonically in voice time, so one seen landed folds its `to` as it is at any later time.
        if (data[o + Row.SAMPLED] === Sampled.BARE && elapsed >= (landed[p] as number)) {
          const values = ch.values;
          if (sum)
            for (let a = 0; a < n; a++)
              values[base + a] = (values[base + a] as number) + (runs[g + a] as number) * w;
          else
            for (let a = 0; a < n; a++)
              values[base + a] = foldNumber(
                op,
                values[base + a] as number,
                runs[g + a] as number,
                w,
              );
          continue;
        }
        const u = progress(
          elapsed,
          runs[b + RunField.AT] as number,
          runs[b + RunField.MS] as number,
        );
        const share = left(ease, u);
        // A color short of coverage is folded below, from its sample.
        if (coverage === null || !uncovers(coverage, runs, x, runs, g, share)) {
          if (data[o + Row.SAMPLED] !== Sampled.BARE) {
            data[o + Row.SAMPLED] = Sampled.BARE;
            lane.deltas[p] = null;
            landed[p] = Number.POSITIVE_INFINITY;
          }
          // A probe from the easing can replace the channel's buffer.
          const values = ch.values;
          if (u >= 1) landed[p] = elapsed;
          if (sum) {
            for (let a = 0; a < n; a++)
              values[base + a] =
                (values[base + a] as number) +
                between(runs[x + a] as number, runs[g + a] as number, share) * w;
            continue;
          }
          for (let a = 0; a < n; a++)
            values[base + a] = foldNumber(
              op,
              values[base + a] as number,
              between(runs[x + a] as number, runs[g + a] as number, share),
              w,
            );
          continue;
        }
      }
      if (ease !== undefined) {
        // A tween's closed form, read straight from its run: release time, length, `x0`, `to`.
        const share = left(
          ease,
          progress(elapsed, runs[b + RunField.AT] as number, runs[b + RunField.MS] as number),
        );
        const x = b + RunField.X0;
        const g = x + 2 * n;
        for (let a = 0; a < n; a++)
          xs[a] = between(runs[x + a] as number, runs[g + a] as number, share);
      } else run.sampleBare(ms, elapsed, xs, run.vs);
      if (coverage !== null)
        cover(coverage, xs, runs, b + RunField.X0, runs, b + RunField.X0 + 2 * n);
      for (let a = 0; a < n; a++) samples[p * n + a] = xs[a] as number;
      if (lane.deltas[p] !== null) lane.deltas[p] = null;
      data[o + Row.SAMPLED] = fills;
      data[o + Row.SEEKS] = seeks;
      if (folds && scalar === ch.scalar) {
        const values = ch.values;
        const base = slot * n;
        foldAxes(op, values, base, xs, 0, n, w);
      } else if (ch.turns !== null && n === ch.axes && lanes.into === null) {
        arg[Arg.WEIGHT] = w;
        lanes.foldRun(ch, slot, xs);
      } else {
        arg[Arg.WEIGHT] = w;
        lanes.foldInto(ch, slot, run.value(ms, xs));
      }
    }
  } catch (error) {
    for (let i = 0; i < p; i++) {
      const sample = i * Row.STRIDE + Row.SAMPLED;
      if (data[sample] === Sampled.BARE) data[sample] = -1;
    }
    lanes.failRow(list[p], error);
  }
  if (own) {
    lane.bareFill = fills;
    lane.bareElapsed = elapsedNow;
    lane.bareSeeks = seeks;
  }
}

/**
 * A motion voice's value for a subject, sampled from the patch's state as its `at` would, but only
 * where that sample changes nothing: one with a change to stamp, commit or let go of goes to the
 * general path, which samples it if and when a probe asks, as it would with no lanes. Without
 * history, a subject the pull under way reads for certain commits its timed due changes here, as
 * that read would at the same voice time (2026-11-21), where releasing them runs none of the host's
 * functions, noted in `early` for a pull that throws before it to take back. A probe this frame already read keeps the
 * value it read, as the general path's record would. The subject's voice time, delay and weight
 * are in `Arg`.
 */
export function move<I, O>(
  lanes: Lanes<I, O>,
  lane: Positions<I, O>,
  run: Motions<I>,
  p: number,
  slot: number,
  held: Subject<unknown>,
): void {
  const elapsed = lanes.arg[Arg.ELAPSED] as number;
  const delay = lanes.arg[Arg.DELAY] as number;
  const w = lanes.arg[Arg.WEIGHT] as number;
  const voice = lane.voiceAt(p);
  const data = lane.data;
  const o = p * Row.STRIDE;
  const ch = lane.chans[0] as Laned;
  settle(lanes, lane, p, slot, held);
  // The general path never samples a voice at weight 0, so the motion neither numbers the subject
  // nor runs on for it, and `inert` reads the same.
  if (!(w > 0)) return;
  const delta = held.delta;
  if (
    delta === null ||
    held.probed !== lanes.now ||
    held.seeks !== voice.seeks ||
    !lanes.probedThisFrame(slot)
  ) {
    let ms = data[o + Row.MSLOT] as number;
    if (ms < 0) {
      const subject = lanes.subjectAt(slot);
      if (subject === absent) return;
      // A probe at weight 0 met the subject without starting the motion. Its own read starts it, even
      // in a pull sure to make one: a start runs the host's `from` and shows at once in `read`.
      const known = run.known(subject);
      if (known === undefined) {
        lanes.late.push(slot);
        return;
      }
      ms = known;
      data[o + Row.MSLOT] = ms;
      lane.numbered(p, ms);
    }
    if (lanes.keeps) lanes.host.horizon(voice, delay);
    else reading.horizon = Number.POSITIVE_INFINITY;
    if (!run.quiet(ms, elapsed)) {
      // The fill leaves pulling set only when callbacks cannot observe an early release.
      if (
        lanes.pulling !== 0 &&
        lanes.readBy[slot] === lanes.pulling &&
        !lanes.keeps &&
        run.settles(ms)
      )
        lanes.early.keep(run, ms, slot, voice.id, held);
      // Only this voice waits for the general path where it can fold there last: the subject's
      // other voices still read the lanes.
      else {
        const own = lanes.byId.get(voice.id);
        if (own === lane && lanes.filling && !lanes.owes(slot) && owableAlone(lanes, own))
          lanes.owed.owe(slot, own.alone, 1);
        else lanes.late.push(slot);
        return;
      }
    }
    run.sample(ms, elapsed, run.xs, run.vs, ch.coverage);
    // Kept as numbers, not a delta: one is built only if a probe this frame asks for it.
    const n = run.n;
    lane.keep(p, run.xs, n);
    lane.deltas[p] = null;
    data[o + Row.SAMPLED] = lanes.fills;
    data[o + Row.SEEKS] = voice.seeks;
    // A sample of other axes than the channel's folds as the general path folds it.
    if (n === ch.axes && run.scalar(ms) === ch.scalar) lanes.foldRun(ch, slot, run.xs);
    else lanes.foldInto(ch, slot, run.value(ms, run.xs));
    return;
  }
  lane.deltas[p] = delta;
  data[o + Row.SAMPLED] = lanes.fills;
  data[o + Row.SEEKS] = voice.seeks;
  if (w > 0) {
    lanes.foldInto(ch, slot, delta[ch.name]);
  }
}

/** The delta a motion voice's last sample for position `p` made, built from `samples`. */
function sampled<I, O>(lane: Positions<I, O>, p: number): Record<string, unknown> {
  const run = lane.motionAt(p) as Motions<I>;
  lane.kept(p, run.xs);
  const ms = lane.data[p * Row.STRIDE + Row.MSLOT] as number;
  const delta = { [(lane.chans[0] as Laned).name]: run.value(ms, run.xs) };
  lane.deltas[p] = delta;
  return delta;
}

/**
 * A probe this frame read a motion voice's value for the subject from an earlier fill: write onto
 * its record what the general path's sample would have, so a later read this frame reuses it.
 */
export function settle<I, O>(
  lanes: Lanes<I, O>,
  lane: Positions<I, O>,
  p: number,
  slot: number,
  held: Subject<unknown>,
): void {
  lane.fix(p);
  const o = p * Row.STRIDE;
  if (
    // A signal's fill stamps `probed` with no delta: that read is not settled.
    (held.probed === lanes.now && held.seeks === lane.data[o + Row.SEEKS] && held.delta !== null) ||
    !((lanes.per[slot * Per.SLOT + Per.LANE_PROBE] as number) > lanes.frameProbes) ||
    lane.data[o + Row.SAMPLED] !== lanes.per[slot * Per.SLOT + Per.LANE_FILL]
  )
    return;
  held.delta = lane.deltas[p] ?? sampled(lane, p);
  held.probed = lanes.now;
  held.provisional = false;
  held.seeks = lane.data[o + Row.SEEKS] as number;
}
