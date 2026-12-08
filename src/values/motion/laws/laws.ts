import { refuse } from '../../../refuse.js';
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
export function settleLaw(who: string, settle: number, by: 'axis' | 'length' | undefined): number {
  if (!(settle >= 0 && settle < Infinity)) refuse(who, 'settle', 'finite and 0 or more', settle);
  if (by !== undefined && by !== 'axis' && by !== 'length')
    throw new RangeError(`blits: settleBy is 'axis' or 'length', not ${String(by)}`);
  return by === 'length' ? -settle : settle;
}

/**
 * The law `closed` solves a spring of stiffness `k`, damping `c` and mass `m` by, and whether it
 * lands on its speed alone: what `spring` cues and `solveSpring` answers from.
 */
export function springLaw(
  who: string,
  k: number,
  c: number,
  m: number,
  settle: number,
  settleBy: 'axis' | 'length' | undefined,
  settleOn: 'reach' | 'speed' | undefined,
): { law: number[]; slow: boolean } {
  if (!(m > 0 && m < Infinity)) refuse(who, 'mass', 'finite and above 0', m);
  if (!(k >= 0 && k < Infinity)) refuse(who, 'stiffness', 'finite and 0 or more', k);
  if (!(c >= 0 && c < Infinity)) refuse(who, 'damping', 'finite and 0 or more', c);
  const by = settleLaw(who, settle, settleBy);
  const slow = slowing(settleOn, k === 0, 'a spring with stiffness pulls toward its target');
  if (k === 0) {
    const tau = m / c;
    const law = Number.isFinite(tau) ? [COAST, by, tau, slow ? SPEED : 0, 0] : [DRIFT, by, 0, 0, 0];
    return { law, slow };
  }
  const ratio = k / m;
  const w0 = ratio > 0 && Number.isFinite(ratio) ? Math.sqrt(ratio) : Math.sqrt(k) / Math.sqrt(m);
  // k·m can overflow or underflow where its root does not.
  const km = k * m;
  const root = km > 0 && Number.isFinite(km) ? Math.sqrt(km) : Math.sqrt(k) * Math.sqrt(m);
  const zeta = root > Number.MAX_VALUE / 2 ? c / 2 / root : c / (2 * root);
  let law: number[];
  if (zeta < 1) law = [UNDER, by, zeta, w0, w0 * Math.sqrt(1 - zeta * zeta)];
  else if (zeta === 1) law = [CRITICAL, by, 0, w0, 0];
  else {
    // Scale by c/m and k/c so a large damping ratio never sits between the roots and the inputs.
    const inverse = 1 / zeta;
    const split = (1 + Math.sqrt((1 - inverse) * (1 + inverse))) / 2;
    const fast = c / m;
    law = [
      OVER,
      by,
      -(k / c) / split,
      -(Number.isFinite(fast) ? fast * split : (c * split) / m),
      0,
    ];
  }
  return { law, slow };
}
