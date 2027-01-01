/** How many numbers each voice takes in the table. */
export const ROW = 32;

/**
 * Where each of a row's numbers sits. Offsets and `FLAGS` are a u32's bits; times are ms. A voice
 * with delays fills `CLOCK` … `LAST_PASS` and the fade columns in place of `PHASE` and `PASS`.
 */
export enum Col {
  /** The voice's runner, as the kernel indexes its runners. */
  SHADER = 0,
  /** Where the voice's packed values start in the values buffer, in f32s. */
  VALUES = 1,
  PHASE = 2,
  /** An i32's bits, as `passBits` writes them; so are `PASS_BASE` and `LAST_PASS`. */
  PASS = 3,
  WEIGHT = 4,
  /** 0 for no role, else 1 + the role's index among this frame's roles. */
  ROLE = 5,
  /** `Flag` bits. */
  FLAGS = 6,
  /** Where the voice's per-subject region starts in the per-subject buffer, in f32s. */
  SUB = 7,
  /** Its timing block's delays, reach mask and fade-in origins in `persub`, the first and last by
   * level where `CODES` is set; NONE for none. */
  DELAYS = 8,
  MASK = 9,
  SHOWN = 10,
  /** The voice's raw time at the delay anchor, less B, the start of the pass it is in. */
  CLOCK = 11,
  /** -B. */
  START = 12,
  /** Its span less B, read only under `FINITE`. */
  SPAN = 13,
  DURATION = 14,
  /** B / duration. */
  PASS_BASE = 15,
  /** Its passes less 1, read only under `FINITE`. */
  LAST_PASS = 16,
  /** `fadeInAt`'s `end`, less its timing block's anchor; read only under `FADE`. */
  FADE_END = 17,
  FADE_IN = 18,
  /** Where its fade's curve starts in values; NONE for linear. */
  EASE = 19,
  /** Where its per-subject weight reads start in `persub`, in f32s; NONE for none. */
  WEIGHTS = 20,
  /** Its timing block's level per subject, two u16s to a u32; NONE where each subject is its own. */
  CODES = 21,
  /** The delay levels as a shader's absolute lag. */
  LAGS = 22,
  DELAY_ERROR = 23,
  CLOCK_ERROR = 24,
  GAIN = 25,
  /** What `START`, `SPAN` and `DURATION` each lost to f32. */
  START_ERROR = 26,
  SPAN_ERROR = 27,
  DURATION_ERROR = 28,
  SHOWN_ERROR = 29,
  FADE_END_ERROR = 30,
  FADE_IN_ERROR = 31,
}

/** A pass count as the kernel's i32 reads it, clamped before conversion to avoid wrapping. */
export function passBits(pass: number): number {
  return Math.max(-0x80000000, Math.min(0x7fffffff, Math.round(pass))) >>> 0;
}
