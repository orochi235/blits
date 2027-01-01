import { Col } from '../columns.js';
import { literal, MAX_F32 } from './literal.js';

/** A voice's timing bits in its table row. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row` in src/engine/lanes/lane.ts
export const enum Flag {
  SHOWS = 1,
  BEGINLESS = 2,
  HOLDS_FIRST = 4,
  HIDES_PAST = 16,
  UNSTARTED = 32,
  FINITE = 64,
  /** Its raw clock is missing or its owner has yet to reach its start. */
  NO_CLOCK = 128,
  FADE = 256,
  /** Before its start it holds a frame chosen by the handle or its owner opening. */
  HELD_CLOCK = 512,
}

/** The absent-offset sentinel, as a u32. */
export const NONE = 0xffffffff;

const CLOCK_PAIR_SLACK = 2 ** -47;

/** Time uncertainty for comparing two diagnostic samples of a staggered clock. */
export function clockUncertainty(raw: number, delay: number, origin: number): number {
  // The clock snaps within the input pairs' slack or a double step at their origin.
  // Include roundoff from the split subtraction and the split product at the pass seam.
  return 4 * CLOCK_PAIR_SLACK * (Math.abs(raw) + Math.abs(delay) + Math.abs(origin));
}

/** Phase uncertainty from rounding the remainder and duration, then dividing in WGSL (2.5 ULP). */
export function phaseUncertainty(phase: number, duration: number, time: number): number {
  return time / duration + 4 * Math.abs(phase) * 2 ** -23 + 2 ** -149;
}

/**
 * `blits_clock(raw, raw_low, slack, flags, start, start_low, span, span_low, duration, duration_low, pass_base, last_pass)`:
 * a subject's clock as `Voice.before`, `Voice.shownTime` and `phaseOf`/`passAt` in
 * `src/engine/fold/contribution.ts` read it, with every time less B, the start of the voice's pass:
 * `start` is -B, `span` is span - B (read only under `FINITE`), `pass_base` is B / duration,
 * `last_pass` is passes - 1. Each `_low` is what its f32 rounded away, so a clock on an edge reads as
 * on it whatever the edge rounds to; one within `slack` of an edge, the pair's own error, is on it.
 * Needs nothing in scope.
 */
export const CLOCK_WGSL = /* wgsl */ `
struct BlitsClock { shows: bool, elapsed: vec2f, phase: f32, pass_index: i32 }

// x itself, behind bits the compiler can't fold: a fast-math one reassociates a sum's rounding
// error away. No flag is as high as the bit it tests, but the flags must come from a buffer.
fn blits_keep(x: f32, flags: u32) -> f32 {
  return bitcast<f32>(bitcast<u32>(x) ^ (flags & 0x80000000u));
}

// a - b, each in two parts.
fn blits_apart(a: f32, a_low: f32, b: f32, b_low: f32, flags: u32) -> f32 {
  return blits_keep(a - b, flags) + blits_keep(a_low - b_low, flags);
}

// A subtraction whose result is still a pair, including the rounding of the high parts.
fn blits_diff(a: vec2f, b: vec2f, flags: u32) -> vec2f {
  let diff = blits_keep(a.x - b.x, flags);
  if (abs(diff) > ${literal(MAX_F32)}) { return vec2f(diff, 0.0); }
  let missing = blits_keep(a.x - diff, flags);
  let whole = blits_keep(diff + missing, flags);
  let rounding = blits_keep(a.x - whole, flags) + blits_keep(missing - b.x, flags);
  let correction = rounding + blits_keep(a.y - b.y, flags);
  let high = blits_keep(diff + correction, flags);
  if (abs(high) > ${literal(MAX_F32)}) { return vec2f(high, 0.0); }
  let moved = blits_keep(high - diff, flags);
  let kept = blits_keep(high - moved, flags);
  let low = blits_keep(diff - kept, flags) + blits_keep(correction - moved, flags);
  return vec2f(high, low);
}

// How far the clock is past the start of pass q, counted from the row's own.
fn blits_into(e: f32, e_low: f32, q: f32, duration: f32, duration_low: f32, flags: u32) -> f32 {
  let seam = blits_keep(q * duration, flags);
  // Fused: far from its base a pass's start is past what an f32 holds, and rounding it moves the phase.
  let seam_low = fma(q, duration, -seam) + q * duration_low;
  return blits_apart(e, e_low, seam, seam_low, flags);
}

fn blits_clock(raw: f32, raw_low: f32, slack: f32, flags: u32, start: f32, start_low: f32, span: f32, span_low: f32, duration: f32, duration_low: f32, pass_base: i32, last_pass: i32) -> BlitsClock {
  let hidden = BlitsClock(false, vec2f(0.0), 0.0, 0i);
  let beginless = (flags & ${Flag.BEGINLESS}u) != 0u;
  let holds = (flags & ${Flag.HOLDS_FIRST}u) != 0u;
  let finite = (flags & ${Flag.FINITE}u) != 0u;
  let no_clock = (flags & ${Flag.NO_CLOCK}u) != 0u;
  let from_start = blits_apart(raw, raw_low, start, start_low, flags);
  let from_span = blits_apart(raw, raw_low, span, span_low, flags);
  let on_start = from_start == 0.0 || abs(from_start) < slack;
  let on_span = from_span == 0.0 || abs(from_span) < slack;
  let before_start = from_start < 0.0 && !on_start;
  let after_span = from_span > 0.0 && !on_span;
  let early = ((no_clock || before_start) && !beginless) || (flags & ${Flag.UNSTARTED}u) != 0u;
  if (early) {
    if (!holds) { return hidden; }
    if ((flags & ${Flag.HELD_CLOCK}u) == 0u) { return BlitsClock(true, vec2f(start, start_low), 0.0, 0i); }
  }
  if (no_clock && beginless) { return hidden; }
  var e = raw;
  var e_low = raw_low;
  var at_start = false;
  if (!beginless) {
    if (no_clock || before_start) {
      e = start;
      e_low = start_low;
      at_start = true;
    } else if (finite && after_span) {
      if ((flags & ${Flag.HIDES_PAST}u) != 0u) { return hidden; }
      e = span;
      e_low = span_low;
    }
  }
  if (!(duration > 0.0 && duration <= ${literal(MAX_F32)})) { return BlitsClock(true, vec2f(e, e_low), 0.0, 0i); }
  if (finite && !at_start && (on_span || after_span)) { return BlitsClock(true, vec2f(e, e_low), 1.0, last_pass); }
  // Voice time 0 exactly, which a count of passes from B can't promise once B is large.
  if (at_start || on_start) { return BlitsClock(true, vec2f(e, e_low), 0.0, 0i); }
  // Near the row's origin, a sub-ULP offset may have rounded away even on the f64 clock.
  let origin = abs(f32(pass_base) * duration);
  let exponent = bitcast<f32>(bitcast<u32>(origin) & 0x7f800000u);
  let near = max(slack, exponent * 1.1102230246251565e-16);
  // The f32 quotient may round over a seam either way, so place it by how far each seam is.
  var q = floor(e / duration);
  let into = blits_into(e, raw_low, q, duration, duration_low, flags);
  let past = blits_into(e, raw_low, q + 1.0, duration, duration_low, flags);
  if (into < 0.0 && -into >= near) { q -= 1.0; }
  if (past >= 0.0 || -past < near) { q += 1.0; }
  let r = clamp(blits_into(e, raw_low, q, duration, duration_low, flags), 0.0, duration);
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
  return BlitsClock(true, vec2f(e, e_low), r / duration, adjusted_pass);
}
`;

/**
 * `blits_fade_in(end, shown, fade_in, ease_at)`: `fadeInAt` with no stalls and no stop, `end` and
 * `shown` less the same anchor; `ease_at` is the curve's offset in `values`, `NONE` for linear.
 * Needs the split clock and easing helpers, and `values`, in scope.
 */
export const FADE_WGSL = /* wgsl */ `
fn blits_fade_in(end: vec2f, shown: vec2f, fade_in: vec2f, ease_at: u32, flags: u32) -> f32 {
  if (!(fade_in.x > 0.0)) { return 1.0; }
  var elapsed = blits_diff(end, shown, flags);
  if (blits_apart(elapsed.x, elapsed.y, fade_in.x, fade_in.y, flags) >= 0.0) { return 1.0; }
  if (elapsed.x < 0.0) { elapsed = vec2f(0.0); }
  let u = elapsed.x / fade_in.x;
  if (ease_at == ${NONE}u) { return u; }
  return blits_motion_ease(ease_at, u, elapsed, fade_in, flags);
}
`;

const col = (c: Col) => `table[o + ${c}u]`;
const u32At = (c: Col) => `bitcast<u32>(${col(c)})`;
const i32At = (c: Col) => `bitcast<i32>(${col(c)})`;

/**
 * `blits_take(o, i)`: subject `i`'s take of the voice whose row starts at `o`: whether it shows,
 * its weight, phase and pass. `lag` is its stagger whatever its clock does, in absolute milliseconds;
 * `clock_lag` is what holding the clock adds beyond the stagger itself.
 * Needs `table`, `persub`, `CLOCK_WGSL`, `FADE_WGSL` and `EASING_WGSL` (so `values`) in scope.
 */
export const TAKE_WGSL = /* wgsl */ `
struct BlitsTake { shows: bool, w: f32, phase: f32, pass_index: i32, lag: f32, clock_lag: vec2f }

fn blits_take(o: u32, i: u32) -> BlitsTake {
  let hidden = BlitsTake(false, 0.0, 0.0, 0i, 0.0, vec2f(0.0));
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
    return BlitsTake(true, w, ${col(Col.PHASE)}, ${i32At(Col.PASS)}, 0.0, vec2f(0.0));
  }
  let codes = ${u32At(Col.CODES)};
  var at = i;
  if (codes != ${NONE}u) { at = (bitcast<u32>(persub[codes + (i >> 1u)]) >> ((i & 1u) * 16u)) & 0xffffu; }
  let raw = ${col(Col.CLOCK)};
  let delay = persub[delays + at];
  let delay_low = persub[${u32At(Col.DELAY_ERROR)} + at];
  // Normalize both parts so rounding the high part cannot move the clock across an edge.
  let subject_clock = blits_diff(
    vec2f(raw, ${col(Col.CLOCK_ERROR)}),
    vec2f(delay, delay_low),
    flags,
  );
  // Each input's pair is good to about 2^-48 of it.
  let slack = (abs(raw) + abs(delay)) * ${CLOCK_PAIR_SLACK};
  let c = blits_clock(subject_clock.x, subject_clock.y, slack, flags, ${col(Col.START)}, ${col(Col.START_ERROR)}, ${col(Col.SPAN)}, ${col(Col.SPAN_ERROR)}, ${col(Col.DURATION)}, ${col(Col.DURATION_ERROR)}, ${i32At(Col.PASS_BASE)}, ${i32At(Col.LAST_PASS)});
  if (!c.shows) { return hidden; }
  var held = false;
  if ((flags & ${Flag.FADE}u) != 0u) {
    let shown = ${u32At(Col.SHOWN)};
    let origin = vec2f(persub[shown + at], persub[${u32At(Col.SHOWN_ERROR)} + at]);
    let end = vec2f(${col(Col.FADE_END)}, ${col(Col.FADE_END_ERROR)});
    let fade_in = vec2f(${col(Col.FADE_IN)}, ${col(Col.FADE_IN_ERROR)});
    w = w * blits_fade_in(end, origin, fade_in, ${u32At(Col.EASE)}, flags);
    held = true;
  }
  if (weights != ${NONE}u) {
    w = w * persub[weights + i];
    held = true;
  }
  if (held) { w = clamp(w, 0.0, 1.0) * ${col(Col.GAIN)}; }
  var clock_lag = vec2f(0.0);
  if (any(subject_clock != c.elapsed)) {
    clock_lag = blits_diff(subject_clock, c.elapsed, flags);
  }
  let lag = persub[${u32At(Col.LAGS)} + at];
  return BlitsTake(true, w, c.phase, c.pass_index, lag, clock_lag);
}
`;
