import { type Curve, curveData } from './easing.js';

/** Whether a curve with packed easing data is nondecreasing over 0..1. Functions have no known answer. */
export function forwardCurve(curve: Curve): boolean | undefined {
  const data = curveData(curve);
  if (data === undefined) return undefined;
  if (data[0] === 3) {
    // What the curve reads over 0..1, which stops outside it, or between others at one input, do not
    // show: at each input it arrives at the first stop there and leaves from the last. Inputs are
    // already filled in and sorted by CSS linear() rules.
    const start = data[1] as number;
    let last = curve(0);
    for (let i = start; i < data.length; i += 2) {
      const x = data[i] as number;
      if (!(x > 0 && x <= 1)) continue;
      if (i > start && i + 2 < data.length && data[i - 2] === x && data[i + 2] === x) continue;
      const y = data[i + 1] as number;
      if (y < last) return false;
      last = y;
    }
    return curve(1) >= last;
  } else if (data[0] === 1) {
    const y1 = data[2] as number;
    const y2 = data[4] as number;
    if (y1 < 0 || y2 > 1) return false;
    // One third of y'(t) is quadratic. Check its minimum when it lies inside the pass.
    const a = 1 - 3 * (y2 - y1);
    const b = 2 * (y2 - 2 * y1);
    if (a > 0) {
      const t = -b / (2 * a);
      if (t > 0 && t < 1) return (a * t + b) * t + y1 >= 0;
    }
  }
  return true;
}
