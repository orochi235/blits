import { uncovers } from '../../../values/color/coverage.js';
import type { Curve } from '../../../values/motion/easing/easing.js';
import { between, left, progress } from '../../../values/motion/easing/tweened.js';
import { type Motions, RunField } from '../../../values/motion/motions.js';
import { foldNumber } from '../../fold/channels.js';
import { keepProbed, type Lane, type Laned, Per, Row } from '../lane.js';
import type { Lanes } from '../lanes.js';
import { bare, type Crowd, Flag, Hot } from './crowd.js';

/**
 * `Row.SAMPLED` of a crowd row sampled bare in every fill that ran its crowd since it was set, so
 * its sample is the one `unbare` works out from `hot` at `Crowd.bareNow` rather than a copy.
 */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
export const enum Sampled {
  BARE = -2,
}

/** A `Flag.FAST` row's voice time at `now`, before its delay. */
export function clock(hot: Float64Array, h: number, now: number): number {
  return (
    (hot[h + Hot.ELAPSED] as number) +
    (now - (hot[h + Hot.NOW] as number)) * (hot[h + Hot.RATE] as number)
  );
}

/**
 * A crowd's rows from `p` on that are tweens with nothing on the voice or the stretch for
 * `runCrowd` to look at, sampled from `hot` and folded straight in, up to voice `id`; returns the
 * first row it leaves to `runCrowd`. A row's sample is not kept: `unbare` works it out again when
 * something asks for it.
 */
export function bareRows<I, O>(lanes: Lanes<I, O>, c: Crowd<I, O>, p: number, id: number): number {
  const data = c.data;
  const hot = c.hot;
  const H = c.stride;
  const per = lanes.per;
  const list = c.list;
  const ch = c.chans[0] as Laned;
  const n = c.axes;
  const fills = lanes.fills;
  const from = lanes.frameProbes;
  const probed = lanes.probes !== from;
  const lately = lanes.lately;
  const now = lanes.now;
  const op = ch.op;
  // `foldNumber`'s sum written out, its op asked once a fill rather than once an axis.
  const sum = op === 'sum';
  const coverage = ch.coverage?.axes === n ? ch.coverage : null;
  // Ids are finite, so a fill running to the end need not read each row's.
  const bounded = id !== Number.POSITIVE_INFINITY;
  try {
    for (; p < list.length; p++) {
      c.cursor = p;
      const h = p * H;
      const f = hot[h + Hot.FLAGS] as number;
      if ((bounded && (hot[h + Hot.ID] as number) >= id) || !bare(f)) break;
      const o = p * Row.STRIDE;
      const ready = (f & Flag.READY) !== 0;
      if (!ready && ((data[o + Row.MSLOT] as number) < 0 || data[o + Row.MET] === 0)) break;
      const slot = list[p] as number;
      const q = slot * Per.SLOT;
      if (
        probed &&
        ((per[q + Per.LANE_PROBE] as number) > from ||
          (per[q + Per.GENERAL_PROBE] as number) > from)
      )
        break;
      // Left to the general path, as `rows` leaves it.
      if (
        lately >= 0 &&
        !(
          (per[q + Per.LANE_PROBE] as number) > lately ||
          (per[q + Per.GENERAL_PROBE] as number) > lately
        )
      )
        break;
      // Every step from `now` to a sample's progress rounds monotonically, so a row seen landed at a
      // positive rate is landed at any later `now` while it stays ready, and folds its `to` as it is.
      const landed = ready && now >= (hot[h + Hot.LANDED] as number);
      const w = hot[h + Hot.WEIGHT] as number;
      let elapsed = 0;
      if (!landed) {
        elapsed = clock(hot, h, now) - (data[o + Row.DELAY] as number);
        if (!(elapsed >= 0)) break;
        // A color short of coverage is left to `rows`, which folds it as none.
        if (
          w > 0 &&
          coverage !== null &&
          uncovers(
            coverage,
            hot,
            h + Hot.X0,
            hot,
            h + Hot.X0 + 2 * n,
            left(
              c.eases[p] as Curve,
              progress(elapsed, hot[h + Hot.AT] as number, hot[h + Hot.MS] as number),
            ),
          )
        )
          break;
      }
      keepProbed(data, o, per, q, fills);
      data[o + Row.WEIGHT] = w;
      if (!(w > 0)) {
        dropBare(c, p);
        continue;
      }
      const base = slot * n;
      const x = h + Hot.X0;
      const g = x + 2 * n;
      if (landed) {
        const values = ch.values;
        if (sum)
          for (let a = 0; a < n; a++)
            values[base + a] = (values[base + a] as number) + (hot[g + a] as number) * w;
        else
          for (let a = 0; a < n; a++)
            values[base + a] = foldNumber(op, values[base + a] as number, hot[g + a] as number, w);
        continue;
      }
      const u = progress(elapsed, hot[h + Hot.AT] as number, hot[h + Hot.MS] as number);
      const share = left(c.eases[p] as Curve, u);
      if (!ready) {
        if (data[o + Row.SAMPLED] !== Sampled.BARE) {
          data[o + Row.SAMPLED] = Sampled.BARE;
          c.deltas[p] = null;
        }
        hot[h + Hot.FLAGS] = f | Flag.READY;
        hot[h + Hot.LANDED] = Number.POSITIVE_INFINITY;
      }
      // A probe from the easing can grow and replace the channel's buffer.
      const values = ch.values;
      if (u >= 1 && (hot[h + Hot.RATE] as number) > 0) hot[h + Hot.LANDED] = now;
      if (sum) {
        for (let a = 0; a < n; a++)
          values[base + a] =
            (values[base + a] as number) +
            between(hot[x + a] as number, hot[g + a] as number, share) * w;
        continue;
      }
      for (let a = 0; a < n; a++)
        values[base + a] = foldNumber(
          op,
          values[base + a] as number,
          between(hot[x + a] as number, hot[g + a] as number, share),
          w,
        );
    }
  } catch (error) {
    lanes.failRow(list[p], error);
  }
  return p;
}

/** Forgets a bare sample that no probe read, without sampling its easing again. */
export function dropBare<I, O>(c: Crowd<I, O>, p: number): void {
  const o = p * Row.STRIDE;
  if (c.data[o + Row.SAMPLED] !== Sampled.BARE) return;
  c.data[o + Row.SAMPLED] = -1;
  const flags = p * c.stride + Hot.FLAGS;
  c.hot[flags] = (c.hot[flags] as number) & ~Flag.READY;
}

/**
 * Keeps the sample a `Sampled.BARE` row was last given, worked out from `hot` as `bareRows` did,
 * before `hot` changes or something reads it; nothing for any other row.
 */
export function unbare<I, O>(c: Crowd<I, O>, p: number): void {
  const o = p * Row.STRIDE;
  const data = c.data;
  if (data[o + Row.SAMPLED] !== Sampled.BARE) return;
  const hot = c.hot;
  const h = p * c.stride;
  hot[h + Hot.FLAGS] = (hot[h + Hot.FLAGS] as number) & ~Flag.READY;
  const n = c.axes;
  const here = p < c.cursor && c.activeBareFill !== c.bareFill;
  const elapsed =
    clock(hot, h, here ? c.activeBareNow : c.bareNow) - (data[o + Row.DELAY] as number);
  const share = left(
    c.eases[p] as Curve,
    progress(elapsed, hot[h + Hot.AT] as number, hot[h + Hot.MS] as number),
  );
  const x = h + Hot.X0;
  const g = x + 2 * n;
  for (let a = 0; a < n; a++)
    c.samples[p * n + a] = between(hot[x + a] as number, hot[g + a] as number, share);
  data[o + Row.SAMPLED] = here ? c.activeBareFill : c.bareFill;
  data[o + Row.SEEKS] = hot[h + Hot.SEEKS] as number;
}

/**
 * `unbare` for a lane position: its sample worked out again from its patch's stretch, which tells
 * the lane through `stretchChanged` before it changes.
 */
export function unbareLane<I, O>(lane: Lane<I, O>, p: number): void {
  const o = p * Row.STRIDE;
  const data = lane.data;
  if (data[o + Row.SAMPLED] !== Sampled.BARE) return;
  const run = lane.motion as Motions<I>;
  const runs = run.runs;
  const n = run.n;
  const b = run.base(data[o + Row.MSLOT] as number);
  // A bare sample before the subject's start held the first frame.
  const elapsed = Math.max(0, lane.bareElapsed - (data[o + Row.DELAY] as number));
  const share = left(
    run.ease as Curve,
    progress(elapsed, runs[b + RunField.AT] as number, runs[b + RunField.MS] as number),
  );
  const x = b + RunField.X0;
  const g = x + 2 * n;
  for (let a = 0; a < n; a++)
    lane.samples[p * n + a] = between(runs[x + a] as number, runs[g + a] as number, share);
  data[o + Row.SAMPLED] = lane.bareFill;
  data[o + Row.SEEKS] = lane.bareSeeks;
}
