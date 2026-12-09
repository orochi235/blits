import { grown, grownInts } from './grow.js';
/**
 * By subject number, the laned voices whose first meeting with the subject its probes fold on the
 * general path this fill, after the lanes' values. Subjects meeting the same voices share one list.
 */
export class Owed {
  /** By subject number, the fill it owes in, and which of `lists` it owes. */
  private fill = new Float64Array(0);
  private at = new Int32Array(0);
  private readonly lists: number[][] = [];
  /** The fill now under way. */
  private now = 0;
  private count = 0;

  /** A fill begins: nobody owes anything. */
  begin(fill: number): void {
    this.now = fill;
    this.lists.length = 0;
    this.count = 0;
  }

  /** Makes room for subject numbers below `cap`. */
  grow(cap: number): void {
    this.fill = grown(this.fill, cap, Number.NaN);
    this.at = grownInts(this.at, cap);
  }

  /** A reused subject number must not inherit the debt from its previous subject. */
  forget(slot: number): void {
    if (this.owes(slot)) this.count--;
    this.fill[slot] = Number.NaN;
  }

  /** Whether any subject owes a laned voice this fill. */
  any(): boolean {
    return this.count > 0;
  }

  /** Whether the subject at `slot` owes some laned voice this fill. */
  owes(slot: number): boolean {
    return this.count > 0 && this.fill[slot] === this.now;
  }

  /** Whether the subject at `slot` owes voice `id` this fill. */
  owesVoice(slot: number, id: number): boolean {
    return this.owes(slot) && (this.lists[this.at[slot] as number] as number[]).includes(id);
  }

  /** The subject at `slot` owes the first `n` voices of `met`, which the caller may reuse after. */
  owe(slot: number, met: readonly number[], n: number): void {
    if (!this.owes(slot)) this.count++;
    if (!this.last(met, n)) this.lists.push(met.slice(0, n));
    this.fill[slot] = this.now;
    this.at[slot] = this.lists.length - 1;
  }

  /** Whether the first `n` of `met` are the last list a subject came to owe this fill. */
  last(met: readonly number[], n: number): boolean {
    const last = this.lists[this.lists.length - 1];
    if (last === undefined || last.length !== n) return false;
    for (let i = 0; i < n; i++) if (last[i] !== met[i]) return false;
    return true;
  }
}
