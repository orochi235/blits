import type { Built } from './compile';

/**
 * One thing the host did to the transport, and the mix time it left: what a replay does again.
 * Live changes to voices are not among them, so a replay drops those. A `land` is a frame whose
 * clock something else moved, such as the debug panel's hold: a replay syncs it at host time `at`
 * with the gap taken out, then seeks to `to`, where the frame showed the mix.
 */
export type Act =
  | { kind: 'sync'; at: number }
  | { kind: 'land'; at: number; to: number }
  | { kind: 'rate'; rate: number; over: number }
  | { kind: 'rebase' }
  | { kind: 'seek'; to: number; at?: number };
export type Op = Act & {
  now: number;
  host: number;
  rateAfter: number;
  rampAfter: Built['transport']['ramping'];
  held?: true;
};

/** Amortizes cutting the prefix over many animation frames. */
const FOLD_AFTER = 120;

/**
 * The history and plots can no longer read this prefix. Play up to its final mix time in one
 * seek, then take its host anchor and rate so the retained frames still advance as before.
 */
export function foldHistory(ops: Op[], cutoff: number): void {
  const older = ops[FOLD_AFTER];
  if (older === undefined || older.now >= cutoff) return;
  const end = ops.findIndex((op) => op.now >= cutoff);
  const last = ops[end - 1];
  if (end <= FOLD_AFTER || last === undefined) return;
  const { now, host, rateAfter, rampAfter } = last;
  const state = { now, host, rateAfter, rampAfter };
  const compact: Op[] = [
    { kind: 'sync', at: 0, now: 0, host: 0, rateAfter: 1, rampAfter: null },
    { kind: 'seek', to: now, at: host, ...state },
    { kind: 'rate', rate: rateAfter, over: 0, ...state },
  ];
  if (rampAfter !== null)
    compact.push({ kind: 'rate', rate: rampAfter.to, over: rampAfter.left, ...state });
  if (last.kind === 'rebase') compact.push({ kind: 'rebase', ...state });
  ops.splice(0, end, ...compact);
}

/** Coalesces stationary frames while retaining the sync that first reached their mix time. */
export function coalesceHold(ops: Op[], now: number): void {
  const rebased = ops.at(-1)?.kind === 'rebase';
  const i = ops.length - (rebased ? 2 : 1);
  const last = ops[i];
  if (last?.held && last.now === now) {
    const start = rebased && ops[i - 1]?.kind === 'rebase' ? i - 1 : i;
    ops.splice(start, i - start + 1);
  }
}

/** The length of the retained prefix, including its last frame at or before `t`. */
export function prefixThrough(ops: readonly Op[], t: number): number {
  for (let n = ops.length; n > 0; n--) {
    const op = ops[n - 1] as Op;
    if (op.now <= t) return n;
  }
  return 0;
}
