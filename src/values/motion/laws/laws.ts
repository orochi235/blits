import { COAST, CRITICAL, DRIFT, OVER, SPEED, UNDER } from './closed.js';

/** Whether `settleOn` asks a coast to land on its speed alone; `coast` says whether it is one. */
export function slowing(on: 'reach' | 'speed' | undefined, coast: boolean, what: string): boolean {
  if (on !== undefined && on !== 'reach' && on !== 'speed')
    throw new RangeError(`blits: settleOn is 'reach' or 'speed', not ${String(on)}`);
  if (on !== 'speed') return false;
  if (!coast) throw new RangeError(`blits: settleOn: 'speed' is for a coast, and ${what}`);
  return true;
}

/** A law's settle: negative where it measures a length over the axes (`closed`, `Motions.moving`). */
export function settleLaw(settle: number, by: 'axis' | 'length' | undefined): number {
  if (!(settle >= 0 && settle < Infinity))
    throw new RangeError('blits: a motion patch takes a finite settle of 0 or more');
  if (by !== undefined && by !== 'axis' && by !== 'length')
    throw new RangeError(`blits: settleBy is 'axis' or 'length', not ${String(by)}`);
  return by === 'length' ? -settle : settle;
}

/**
 * The law `closed` solves a spring of stiffness `k`, damping `c` and mass `m` by, and whether it
 * lands on its speed alone: what `spring` cues and `solveSpring` answers from.
 */
export function springLaw(
  k: number,
  c: number,
  m: number,
  settle: number,
  settleBy: 'axis' | 'length' | undefined,
  settleOn: 'reach' | 'speed' | undefined,
): { law: number[]; slow: boolean } {
  if (!(m > 0 && m < Infinity) || !(k >= 0 && k < Infinity) || !(c >= 0 && c < Infinity))
    throw new RangeError(
      'blits: a spring takes a finite positive mass, and finite stiffness and damping of 0 or more',
    );
  const by = settleLaw(settle, settleBy);
  const slow = slowing(settleOn, k === 0, 'a spring with stiffness pulls toward its target');
  const w0 = Math.sqrt(k / m);
  // k·m can overflow or underflow where k/m does not, so its root is taken factor by factor then.
  const km = k * m;
  const zeta = c / (2 * (km > 0 && km < Infinity ? Math.sqrt(km) : Math.sqrt(k) * Math.sqrt(m)));
  let law: number[];
  if (k === 0) law = c === 0 ? [DRIFT, by, 0, 0, 0] : [COAST, by, m / c, slow ? SPEED : 0, 0];
  else if (zeta < 1) law = [UNDER, by, zeta, w0, w0 * Math.sqrt(1 - zeta * zeta)];
  else if (zeta === 1) law = [CRITICAL, by, 0, w0, 0];
  else {
    // The slow root as ω₀/(ζ+s), since ζ−s cancels to 0 once ζ is large.
    const s = Math.sqrt(zeta - 1) * Math.sqrt(zeta + 1);
    law = [OVER, by, -w0 / (zeta + s), -w0 * (zeta + s), 0];
  }
  return { law, slow };
}
