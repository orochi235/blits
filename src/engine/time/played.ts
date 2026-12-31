import { refuse } from '../../refuse.js';

/** The steps kept, as `Mix.playedSince` says: enough for any host that writes every few syncs. */
const KEPT = 256;

/**
 * The latest steps counted into `Mix.played`, each as it was before the total rounded it. Kept by
 * the total each one brought `played` to, in a ring once there are `KEPT`.
 */
export class PlayedSteps {
  private readonly steps: number[] = [];
  private readonly totals: number[] = [];
  /** Where the next step goes, which holds the oldest once the ring is full. */
  private next = 0;
  /** What `played` read before the oldest step kept. */
  private floor = 0;
  private total = 0;

  /** Counts a step that brought `played` to `total`. One too small to move it is not kept. */
  add(step: number, total: number): void {
    if (total === this.total) return;
    if (this.steps.length === KEPT) this.floor = this.totals[this.next] as number;
    this.steps[this.next] = step;
    this.totals[this.next] = total;
    this.next = (this.next + 1) % KEPT;
    this.total = total;
  }

  since(from: number): number[] {
    if (!(from >= 0 && from <= this.total))
      refuse('playedSince', 'total', `from 0 to played, ${this.total}`, from);
    const { steps, totals, floor } = this;
    const out: number[] = [];
    // What was let go comes as one step, so the steps still add up to what played.
    if (from < floor) out.push(floor - from);
    const count = steps.length;
    const oldest = count === KEPT ? this.next : 0;
    let before = floor;
    for (let i = 0; i < count; i++) {
      const at = (oldest + i) % KEPT;
      const total = totals[at] as number;
      // A total read partway through a step has the rest of it to come.
      if (total > from) out.push(before < from ? total - from : (steps[at] as number));
      before = total;
    }
    return out;
  }
}
