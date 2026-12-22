import { Col } from '../columns.js';
import { literal, MAX_F32 } from './literal.js';

/** A voice's timing bits in its table row. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row` in src/engine/lanes/lane.ts
export const enum Flag {
  SHOWS = 1,
  BEGINLESS = 2,
  HOLDS_FIRST = 4,
  FREEZES_AFTER = 8,
  HIDES_PAST = 16,
  UNSTARTED = 32,
  FINITE = 64,
  /** Its raw time is NaN: `frozenTime`'s pending voice at rate 0. */
  NO_CLOCK = 128,
  FADE = 256,
  /** Before its start it holds a frame chosen by the handle or its owner opening. */
  HELD_CLOCK = 512,
}

/** The absent-offset sentinel, as a u32. */
export const NONE = 0xffffffff;

/**
 * `blits_clock(raw, raw_low, flags, start, span, duration, pass_base, last_pass)`: a subject's clock as
 * `Voice.before`, `Voice.shownTime` and `phaseOf`/`passAt` in `src/engine/fold/contribution.ts` read it, with
 * the normalized high and low clock parts both relative to B, the start of the voice's pass: `start` is -B, `span` is span - B (read only
 * under `FINITE`), `pass_base` is B / duration, `last_pass` is passes - 1. Needs nothing in scope.
 */
export const CLOCK_WGSL = /* wgsl */ `
struct BlitsClock { shows: bool, elapsed: f32, phase: f32, pass_index: i32 }

fn blits_clock(raw: f32, raw_low: f32, flags: u32, start: f32, span: f32, duration: f32, pass_base: i32, last_pass: i32) -> BlitsClock {
  let hidden = BlitsClock(false, 0.0, 0.0, 0i);
  let beginless = (flags & ${Flag.BEGINLESS}u) != 0u;
  let holds = (flags & ${Flag.HOLDS_FIRST}u) != 0u;
  let finite = (flags & ${Flag.FINITE}u) != 0u;
  let no_clock = (flags & ${Flag.NO_CLOCK}u) != 0u;
  let before_start = raw < start || (raw == start && raw_low < 0.0);
  let after_span = raw > span || (raw == span && raw_low > 0.0);
  let early = ((no_clock || before_start) && !beginless) || (flags & ${Flag.UNSTARTED}u) != 0u;
  if (early) {
    if (!holds) { return hidden; }
    if ((flags & ${Flag.HELD_CLOCK}u) == 0u) { return BlitsClock(true, start, 0.0, 0i); }
  }
  if (no_clock && beginless) { return hidden; }
  var e = raw;
  var e_low = raw_low;
  var at_start = false;
  if (!beginless) {
    if (no_clock || before_start) {
      e = start;
      e_low = 0.0;
      at_start = true;
    } else if (finite && after_span) {
      if ((flags & ${Flag.HIDES_PAST}u) != 0u) { return hidden; }
      if ((flags & ${Flag.FREEZES_AFTER}u) != 0u) { e = span; e_low = 0.0; }
    }
  }
  if (!(duration > 0.0 && duration <= ${literal(MAX_F32)})) { return BlitsClock(true, e, 0.0, 0i); }
  if (finite && (e > span || (e == span && e_low >= 0.0))) { return BlitsClock(true, e, 1.0, last_pass); }
  // Voice time 0 exactly, which e - start in f32 can't promise once B is large.
  // At a distant base the packed start may also round to the next pass.
  let exact_start = e == start && e_low == 0.0 && abs(f32(pass_base)) < 8388608.0;
  if (at_start || exact_start) { return BlitsClock(true, e, 0.0, 0i); }
  var q = floor(e / duration);
  // Fused: far from its base a pass's start is past what an f32 holds, and rounding it moves the phase.
  var r = fma(-q, duration, e) + e_low;
  if (r < 0.0) { r += duration; q -= 1.0; }
  if (r >= duration) {
    let seam = (q + 1.0) * duration;
    // At the row's origin, a sub-ULP offset may have rounded away even on the f64 clock.
    let origin = abs(f32(pass_base) * duration);
    let exponent = bitcast<f32>(bitcast<u32>(origin) & 0x7f800000u);
    let half_ulp = exponent * 1.1102230246251565e-16;
    let reached = e > seam || (e == seam && e_low >= 0.0);
    if (reached || (seam == 0.0 && abs(e + e_low) < half_ulp)) { r -= duration; q += 1.0; }
  }
  let offset = i32(q);
  let low = -2147483647i - 1i;
  let high = 2147483647i;
  var adjusted_pass = pass_base;
  if (offset > 0i && pass_base > high - offset) {
    adjusted_pass = high;
  } else if (offset < 0i && pass_base < low - offset) {
    adjusted_pass = low;
  } else {
    adjusted_pass += offset;
  }
  return BlitsClock(true, e, r / duration, adjusted_pass);
}
`;

/**
 * `blits_fade_in(end, shown, fade_in, ease_at)`: `fadeInAt` with no stalls and no stop, `end` and
 * `shown` less the same anchor; `ease_at` is the curve's offset in `values`, `NONE` for linear.
 * Needs `EASING_WGSL`, and so `values`, in scope.
 */
export const FADE_WGSL = /* wgsl */ `
fn blits_fade_in(end: f32, shown: f32, fade_in: f32, ease_at: u32) -> f32 {
  if (!(fade_in > 0.0)) { return 1.0; }
  let u = (end - shown) / fade_in;
  if (u >= 1.0) { return 1.0; }
  let c = max(0.0, u);
  if (ease_at == ${NONE}u) { return c; }
  return blits_ease(ease_at, c);
}
`;

const col = (c: Col) => `table[o + ${c}u]`;
const u32At = (c: Col) => `bitcast<u32>(${col(c)})`;
const i32At = (c: Col) => `bitcast<i32>(${col(c)})`;

/**
 * `blits_take(o, i)`: subject `i`'s take of the voice whose row starts at `o`: whether it shows,
 * its weight, phase and pass. `lag` includes its stagger, relative to the voice's delay anchor;
 * `clock_lag` is what holding the clock adds beyond the stagger itself.
 * Needs `table`, `persub`, `CLOCK_WGSL`, `FADE_WGSL` and `EASING_WGSL` (so `values`) in scope.
 */
export const TAKE_WGSL = /* wgsl */ `
struct BlitsTake { shows: bool, w: f32, phase: f32, pass_index: i32, lag: f32, clock_lag: f32 }

fn blits_take(o: u32, i: u32) -> BlitsTake {
  let hidden = BlitsTake(false, 0.0, 0.0, 0i, 0.0, 0.0);
  let mask = ${u32At(Col.MASK)};
  if (mask != ${NONE}u && ((bitcast<u32>(persub[mask + (i >> 5u)]) >> (i & 31u)) & 1u) == 0u) { return hidden; }
  let flags = ${u32At(Col.FLAGS)};
  let delays = ${u32At(Col.DELAYS)};
  let weights = ${u32At(Col.WEIGHTS)};
  var w = ${col(Col.WEIGHT)};
  if (delays == ${NONE}u) {
    if ((flags & ${Flag.SHOWS}u) == 0u) { return hidden; }
    if (weights != ${NONE}u) {
      w = w * persub[weights + i];
      w = clamp(w, 0.0, 1.0) * ${col(Col.GAIN)};
    }
    return BlitsTake(true, w, ${col(Col.PHASE)}, ${i32At(Col.PASS)}, 0.0, 0.0);
  }
  let codes = ${u32At(Col.CODES)};
  var at = i;
  if (codes != ${NONE}u) { at = (bitcast<u32>(persub[codes + (i >> 1u)]) >> ((i & 1u) * 16u)) & 0xffffu; }
  let raw = ${col(Col.CLOCK)};
  let delay = persub[delays + at];
  let diff = raw - delay;
  let missing = raw - diff;
  let rounding = (raw - (diff + missing)) + (missing - delay);
  let low = ${col(Col.CLOCK_ERROR)} - persub[${u32At(Col.DELAY_ERROR)} + at];
  // Normalize the clock as two parts so rounding the high part cannot move it across an edge.
  var subject_raw = diff;
  var subject_low = 0.0;
  if (abs(diff) <= ${literal(MAX_F32)}) {
    let correction = rounding + low;
    subject_raw = diff + correction;
    if (abs(subject_raw) <= ${literal(MAX_F32)}) {
      let moved = subject_raw - diff;
      subject_low = (diff - (subject_raw - moved)) + (correction - moved);
    }
  }
  let c = blits_clock(subject_raw, subject_low, flags, ${col(Col.START)}, ${col(Col.SPAN)}, ${col(Col.DURATION)}, ${i32At(Col.PASS_BASE)}, ${i32At(Col.LAST_PASS)});
  if (!c.shows) { return hidden; }
  var held = false;
  if ((flags & ${Flag.FADE}u) != 0u) {
    let shown = ${u32At(Col.SHOWN)};
    w = w * blits_fade_in(${col(Col.FADE_END)}, persub[shown + at], ${col(Col.FADE_IN)}, ${u32At(Col.EASE)});
    held = true;
  }
  if (weights != ${NONE}u) {
    w = w * persub[weights + i];
    held = true;
  }
  if (held) { w = clamp(w, 0.0, 1.0) * ${col(Col.GAIN)}; }
  return BlitsTake(true, w, c.phase, c.pass_index, raw - c.elapsed, subject_raw - c.elapsed);
}
`;
