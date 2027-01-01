import type { Mixer } from '../engine/mix/mixer.js';
import { clampWeight, envelope } from '../engine/time/clock.js';
import type { Voice } from '../engine/voice/voice.js';
import { Col, passBits } from './columns.js';
import type { Slot } from './table.js';
import { fadeEnd } from './timings.js';
import type { Weighs } from './weight.js';
import { Flag, NONE } from './wgsl/timing.js';

/** What `x` loses to f32; 0 where it is past f32's range. */
function lost(x: number): number {
  const high = Math.fround(x);
  return Number.isFinite(high) ? x - high : 0;
}

/** The pass used as the origin of a staggered row's clock. */
export function rowPassBase(
  raw: number,
  duration: number,
  passes: number,
  beginless: boolean,
): number {
  if (!Number.isFinite(raw) || !Number.isFinite(duration) || duration <= 0) return 0;
  // A beginless voice runs on below 0 for good, so its base follows it there.
  const q = Math.floor(raw / duration);
  const pass = beginless ? q : Math.max(0, q);
  return Number.isFinite(passes) ? Math.min(pass, Math.ceil(passes) - 1) : pass;
}

/**
 * Fills a staggered voice's clock, fade and timing flags into its row at `o`. Its raw time at
 * the delay anchor and its span go in less B, the start of that pass, so f32 keeps whole ms.
 * The kernel subtracts each subject's remaining delay before running `blits_clock`.
 */
export function rowClock<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  slot: Slot,
  weigh: Weighs,
  rows: Float32Array,
  bits: Uint32Array,
  o: number,
): void {
  const timing = slot.timing;
  if (timing === undefined || timing.delays === NONE)
    throw new Error('blits: a row clock for a voice with no delays');
  const now = mix.sampled;
  const { passes, span } = voice;
  const duration = Number.isFinite(voice.duration) ? voice.duration : 0;
  const finite = Number.isFinite(span);
  const raw = voice.rawAt(now, timing.delayAnchor);
  const first = rowPassBase(raw, duration, passes, voice.beginless);
  const base = duration * first;
  let flags =
    (voice.beginless ? Flag.BEGINLESS : 0) |
    (voice.holdsFirstAt(now) ? Flag.HOLDS_FIRST : 0) |
    (voice.hidesPastAt(now) ? Flag.HIDES_PAST : 0) |
    (voice.unstarted(now) ? Flag.UNSTARTED : 0) |
    (voice.readsHeldClock ? Flag.HELD_CLOCK : 0) |
    (finite ? Flag.FINITE : 0);
  const noClock = Number.isNaN(raw) || raw === Number.NEGATIVE_INFINITY;
  if (noClock) flags |= Flag.NO_CLOCK;
  const clock = noClock ? 0 : raw - base;
  rows[o + Col.CLOCK] = clock;
  rows[o + Col.CLOCK_ERROR] = lost(clock);
  rows[o + Col.START] = -base;
  rows[o + Col.SPAN] = finite ? span - base : 0;
  rows[o + Col.DURATION] = duration;
  rows[o + Col.START_ERROR] = lost(-base);
  rows[o + Col.SPAN_ERROR] = finite ? lost(span - base) : 0;
  rows[o + Col.DURATION_ERROR] = lost(duration);
  bits[o + Col.PASS_BASE] = passBits(first);
  bits[o + Col.LAST_PASS] = passBits(finite ? passes - 1 : 0);

  const fadeIn = voice.fade.in ?? 0;
  const out = voice.out;
  const reduced = mix.reducedNow;
  const end = fadeEnd(voice, now);
  // A block with no origins has `latest` -Infinity, which leaves FADE off.
  const fading = fadeIn > 0 && !reduced && end - timing.latest < fadeIn;
  // The envelope with the fade in taken as done: under FADE the kernel multiplies each subject's,
  // and where it reads a per-subject weight, that too, clamping after both.
  const w =
    (slot.weights === undefined ? weigh.base : 1) *
    (envelope(0, out, voice.ease, reduced, now, 0, voice.back, voice.stalls) * weigh.owned);
  rows[o + Col.FADE_IN] = fadeIn;
  if (fading) {
    flags |= Flag.FADE;
    const held = end - timing.anchor;
    rows[o + Col.FADE_END] = held;
    rows[o + Col.FADE_END_ERROR] = lost(held);
    rows[o + Col.FADE_IN_ERROR] = lost(fadeIn);
  }
  rows[o + Col.WEIGHT] = fading || slot.weights !== undefined ? w : clampWeight(w) * mix.gained;
  bits[o + Col.FLAGS] = flags;
}
