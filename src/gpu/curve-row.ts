import { CURVES } from '../values/motion/easing/easing.js';

/** Number of time residuals a clocked piecewise curve needs after its points. */
export function pointLows(curve: readonly number[]): number {
  return curve[0] === CURVES.points ? (curve[2] as number) : 0;
}

/** A curve followed by what its point times lose when packed in f32. */
export function splitCurve(curve: readonly number[]): readonly number[] {
  const count = pointLows(curve);
  if (count === 0) return curve;
  const points = (curve[1] as number) + (curve[3] as number) * 65536;
  const packed = [...curve];
  for (let i = 0; i < count; i++) {
    const x = curve[points + 2 * i] as number;
    packed.push(x - Math.fround(x));
  }
  return packed;
}
