/**
 * One thing the host did to the transport, and the mix time it left: what a replay does again.
 * Live changes to voices are not among them, so a replay drops those. A `land` is a frame whose
 * clock something else moved, such as the debug panel's hold: a replay syncs it at host time `at`
 * with the gap taken out, then seeks to `to`, where the frame showed the mix.
 */
export type Act =
  | { kind: 'sync'; at: number }
  | { kind: 'land'; at: number; to: number; taped?: boolean }
  | { kind: 'rate'; rate: number; over: number }
  | { kind: 'rebase' }
  | { kind: 'seek'; to: number; at?: number };
export type Op = Act & {
  now: number;
  held?: number;
};

/** A stationary run retains its counted host time and the host timestamp it ended at. */
export function coalesceHold(ops: Op[], now: number, counted: number): number {
  if (ops.at(-1)?.kind === 'rebase') ops.pop();
  const previous = ops.at(-1);
  if (previous?.held !== undefined && previous.now === now) {
    ops.pop();
    return previous.held + counted;
  }
  return counted;
}

/** The length of the retained prefix, including its last frame at or before `t`. */
export function prefixThrough(ops: readonly Op[], t: number): number {
  for (let n = ops.length; n > 0; n--) {
    const op = ops[n - 1] as Op;
    if (op.now <= t) return n;
  }
  return 0;
}

/** Keeps the current branch through the landing, including host time spent there. */
export function cutBranch(ops: Op[], t: number, end = prefixThrough(ops, t)): void {
  let start = end;
  while (ops[start - 1]?.now === t) start--;
  let length = start;
  for (let i = start; i < end; i++) {
    const op = ops[i] as Op;
    if (op.kind === 'sync') ops[length++] = op;
  }
  ops.length = length;
}
