import { record } from '../../history/tape/tape.js';
import type { Transport } from './transport.js';

/**
 * A mark the host announced on a score: `at` in host time, so the rate never moves one, and NaN
 * until the next sync for one announced as now before any sync.
 */
export interface Announced {
  name: string;
  score: string | undefined;
  tags: readonly string[];
  at: number;
  order: number;
  /** The frame it was announced in, for a read back to know what was known. */
  seq: number;
  /** The slot of the mix that announced it, -1 for the transport; only it sees an unnamed score. */
  slot: number;
  /** That mix's name, for `Marked.mix`. */
  mix: string | undefined;
  /**
   * Its mix time, fixed when a store takes the clocks before it out of memory, which reading `at`
   * through the clocks left would misplace: see `markAt`.
   */
  t?: number;
}

/** Puts a mark on a score: one the transport announced, or a mix on it, `slot`. */
export function announce(
  transport: Transport,
  name: string,
  opts: { at?: number; score?: string; tags?: readonly string[] },
  slot: number,
  mix: string | undefined,
): void {
  const at = opts.at !== undefined ? opts.at - transport.offset : transport.u;
  const mark: Announced = {
    name,
    score: opts.score,
    tags: opts.tags ?? [],
    at,
    order: transport.takeId(),
    seq: transport.seq,
    slot,
    mix,
  };
  transport.announced.push(mark);
  transport.settle();
  record(transport, 'announce', (stage) => {
    const to = stage.transport(transport);
    to.announced.push({ ...mark, seq: to.seq });
  });
}
