import type { Change, Segment } from '../../../values/motion/laws/stretch.js';
import type { Motions } from '../../../values/motion/motions.js';
import type { Subject } from '../../subject/subject.js';
import { sameSubject } from '../../voice/gone/lives.js';
import type { Lanes } from '../lanes.js';

/** Where each entry's numbers sit in `at`. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
const enum At {
  /** The subject's number on the lanes. */
  SLOT = 0,
  /** Its number in the patch. */
  MS = 1,
  /** Where its run starts in `nums`, or -1 for a motion the fill started. */
  NUMS = 2,
  /** Where its `Ref`s start in `refs`. */
  REFS = 3,
  /** How many changes were waiting for it. */
  WAITING = 4,
  /** The id of the voice whose sample changed it. */
  VOICE = 5,
  /** 1 once a read that then threw had read that voice for the subject. */
  READ = 6,
  SIZE = 7,
}

/** What each kept run holds in `refs`, then each change waiting for it. */
// biome-ignore lint/suspicious/noConstEnum: inlined by tsc, which builds the package; see `Row`
const enum Ref {
  OLDER = 0,
  CAUSE = 1,
  PRIOR = 2,
  LIST = 3,
  WAITING = 4,
}

/**
 * The motions a `pull`'s fill changed ahead of the pull's own reads, each as it stood, so a pull that
 * throws puts back those no read reached. Side by side in arrays the mix keeps, since a fill may write
 * one for every subject; empty but while a pull runs.
 *
 * A read reaches a motion as it reads the voice playing it, in voice order: from the general path,
 * which leaves its sample on the voice's record, or from the lanes, which hold it for the voices up to
 * where the read threw, or for all of them where it did not.
 */
export class Early<I> {
  count = 0;
  private readonly runs: (Motions<I> | null)[] = [];
  /** The record of the voice and subject, which has no sample until the general path leaves one. */
  private readonly helds: (Subject<unknown> | null)[] = [];
  private at = new Int32Array(0);
  private nums = new Float64Array(0);
  private numsEnd = 0;
  private readonly refs: unknown[] = [];
  private refsEnd = 0;

  /** Notes that `voice`'s fill started the motion of the subject at `slot`, as its number `ms`. */
  started(run: Motions<I>, ms: number, slot: number, voice: number, held: Subject<unknown>): void {
    this.enter(run, ms, slot, voice, held, -1, 0);
  }

  /** Keeps subject `ms`'s run and what is waiting for it, before a sample applies its due changes. */
  keep(run: Motions<I>, ms: number, slot: number, voice: number, held: Subject<unknown>): void {
    const list = run.pending?.[ms];
    const waiting = list?.length ?? 0;
    const from = this.numsEnd;
    const end = from + run.stride + waiting;
    if (end > this.nums.length) {
      const grown = new Float64Array(Math.max(64, end * 2));
      grown.set(this.nums);
      this.nums = grown;
    }
    this.enter(run, ms, slot, voice, held, from, waiting);
    const nums = this.nums;
    const b = run.base(ms);
    for (let i = 0; i < run.stride; i++) nums[from + i] = run.runs[b + i] as number;
    const refs = this.refs;
    const r = this.refsEnd;
    // A change landing on a run with older stretches files among them in place.
    refs[r + Ref.OLDER] = run.older?.[ms]?.slice();
    refs[r + Ref.CAUSE] = run.causes?.[ms];
    refs[r + Ref.PRIOR] = run.prior?.[ms];
    refs[r + Ref.LIST] = list;
    for (let i = 0; i < waiting; i++) {
      const change = (list as Change[])[i] as Change;
      refs[r + Ref.WAITING + i] = change;
      // The length its release asks the patch for, which a later release may answer anew.
      nums[from + run.stride + i] = change.releasedLength ?? Number.NaN;
    }
    this.numsEnd = end;
    this.refsEnd = r + Ref.WAITING + waiting;
  }

  /** A read of the subject at `slot` from the lanes threw as it read voice `voice`. */
  broke(slot: number, voice: number): void {
    const at = this.at;
    for (let o = 0; o < this.count * At.SIZE; o += At.SIZE)
      if (at[o + At.SLOT] === slot && (at[o + At.VOICE] as number) < voice) at[o + At.READ] = 1;
  }

  /**
   * Puts back each motion kept that no read reached, at mix time `now`. A subject whose mark in
   * `lanes.readBy` is no longer `pull` was read in full.
   */
  undo<O>(lanes: Lanes<I, O>, pull: number, now: number): void {
    const at = this.at;
    const reached = new Map<Motions<I>, Set<number>>();
    // Latest first: a patch two voices play may have been changed by each.
    for (let e = this.count - 1; e >= 0; e--) {
      const o = e * At.SIZE;
      const slot = at[o + At.SLOT] as number;
      const run = this.runs[e] as Motions<I>;
      const ms = at[o + At.MS] as number;
      const held = this.helds[e] as Subject<unknown>;
      if (
        lanes.readBy[slot] !== pull ||
        at[o + At.READ] === 1 ||
        (held.probed === now && held.delta !== null)
      ) {
        const read = reached.get(run);
        if (read === undefined) reached.set(run, new Set([ms]));
        else read.add(ms);
        continue;
      }
      // A read that reached a later change to the same run reached what it was made on.
      if (reached.get(run)?.has(ms)) continue;
      if (!sameSubject(lanes.numbers.subject(slot), run.numbers.subject(ms))) continue;
      lanes.unsampled(run, ms, at[o + At.VOICE] as number);
      const nums = at[o + At.NUMS] as number;
      if (nums < 0) run.unstart(ms);
      else this.putBack(run, ms, nums, at[o + At.REFS] as number, at[o + At.WAITING] as number);
    }
  }

  private enter(
    run: Motions<I>,
    ms: number,
    slot: number,
    voice: number,
    held: Subject<unknown>,
    nums: number,
    waiting: number,
  ): void {
    const o = this.count * At.SIZE;
    if (o + At.SIZE > this.at.length) {
      const grown = new Int32Array(Math.max(16 * At.SIZE, this.at.length * 2));
      grown.set(this.at);
      this.at = grown;
    }
    const at = this.at;
    at[o + At.SLOT] = slot;
    at[o + At.MS] = ms;
    at[o + At.NUMS] = nums;
    at[o + At.REFS] = this.refsEnd;
    at[o + At.WAITING] = waiting;
    at[o + At.VOICE] = voice;
    at[o + At.READ] = 0;
    // The fill samples it because no read this frame has: any sample there is of an earlier one.
    held.delta = null;
    this.helds[this.count] = held;
    this.runs[this.count++] = run;
  }

  private putBack(run: Motions<I>, ms: number, from: number, r: number, waiting: number): void {
    const refs = this.refs;
    const list = refs[r + Ref.LIST] as Change[] | undefined;
    if (list !== undefined) {
      list.length = 0;
      for (let i = 0; i < waiting; i++) {
        const change = refs[r + Ref.WAITING + i] as Change;
        if (Number.isNaN(this.nums[from + run.stride + i])) delete change.releasedLength;
        list.push(change);
      }
    }
    run.restore(
      ms,
      this.nums,
      from,
      refs[r + Ref.OLDER] as Segment[] | undefined,
      refs[r + Ref.CAUSE] as Change | undefined,
      refs[r + Ref.PRIOR] as Segment['prior'],
      list,
    );
  }

  clear(): void {
    this.runs.fill(null, 0, this.count);
    this.helds.fill(null, 0, this.count);
    this.refs.fill(undefined, 0, this.refsEnd);
    this.count = this.numsEnd = this.refsEnd = 0;
  }
}
