/** The least host ms a rebase or a jump holds the mix clock for under a tape. */
export const HELD = 2 ** -10;

/**
 * The host ms a rebase or a jump at host time `u` holds the mix clock for under a tape: a power of
 * two of at least `HELD` and an ulp of `u`, so the frame after it has a host time of its own and
 * taking the step back lands on `u` again.
 */
export function held(u: number): number {
  const a = Math.abs(u);
  if (!Number.isFinite(a) || a < 2 ** 43) return HELD;
  return 2 ** (Math.floor(Math.log2(a)) - 52);
}

const bits = new DataView(new ArrayBuffer(8));

/** The next number above `x`. */
export function above(x: number): number {
  if (x === Number.NEGATIVE_INFINITY) return -Number.MAX_VALUE;
  if (Number.isNaN(x) || x === Number.POSITIVE_INFINITY) return x;
  if (x === 0) return Number.MIN_VALUE;
  bits.setFloat64(0, x);
  const n = bits.getBigInt64(0);
  // Doubles of one sign order as their bit patterns do, so a step of one is the next number up.
  bits.setBigInt64(0, x > 0 ? n + 1n : n - 1n);
  return bits.getFloat64(0);
}

/** Where a recorded call was made: its mix time, its host time and the frame it was made in. */
export interface Stamp {
  at: number;
  u: number;
  seq: number;
  /** A jump the host made at the end of the tape, which a replay makes where it was made. */
  jump: boolean;
  /** Made in a frame a rebase held the clock a step for, which a replay holds it for again. */
  held?: number;
  /** Host time a grouped rebase took out at this frame. */
  rebaseGap?: number;
  /** False for a call made once every mix it was made on had been read that frame. */
  early?: boolean;
  /** Mix slots that had already been read before an entirely late call. */
  lateSlots?: readonly number[];
}

/** The host time before a recorded jump made its held step. */
export function jumpFrom(s: Stamp): number {
  return s.jump ? s.u - (s.held ?? held(s.u)) : s.u;
}

/** Before the first sync there is no host time; calls made then play again before any other. */
const unsynced: Stamp = {
  at: Number.NEGATIVE_INFINITY,
  u: Number.NEGATIVE_INFINITY,
  seq: Number.NEGATIVE_INFINITY,
  jump: false,
};

/** A call's stamp `k`, the stamp `prev` of the call before it, and where it was made. */
interface Made {
  k: number;
  prev: number;
  s: Stamp;
}

/**
 * Where each call on a transport's tape was made. The tape stamps a call with its host time, which
 * a seek back takes back, so a call on a new branch can share its stamp with one on the old; each
 * is told apart by the stamp of the call before it too. A frame at the host time the one before it
 * made calls at stamps its own just past theirs, so stamps rise from frame to frame. A replay goes
 * by these, since a jump or a drive can part host time from mix time.
 */
export class Stamps {
  /** Keyed by the tape id where available, otherwise by adjacent timestamps. */
  private made = new Map<string | number, Made>();

  /** The stamp of the call being recorded, which the tape's clock reads. */
  get current(): number {
    return this.k;
  }
  private k = Number.NEGATIVE_INFINITY;
  /** The frame a rebase held the clock a step for. */
  private heldSeq = Number.NaN;
  private step = 0;
  private rebaseGap: number | undefined;

  /** Notes that a rebase held the clock a step for frame `seq`. */
  hold(seq: number, step: number, rebaseGap?: number): void {
    this.heldSeq = seq;
    this.step = step;
    this.rebaseGap = rebaseGap;
  }

  /** Notes a call made at `s`, after the call stamped `prev`; `current` is its stamp until the next. */
  mint(prev: number, s: Stamp, siblings?: readonly { timestamp: number }[]): Made | undefined {
    if (Number.isNaN(s.u)) {
      this.k = Number.NEGATIVE_INFINITY;
      return undefined;
    }
    let k = s.u > prev ? s.u : above(prev);
    // A distinct timestamp keeps its original position on the new branch.
    if (siblings?.some(({ timestamp }) => timestamp === k)) {
      for (const { timestamp } of siblings) k = Math.max(k, timestamp);
      k = above(k);
    }
    this.k = k;
    return {
      k,
      prev,
      s: s.seq === this.heldSeq ? { ...s, held: this.step, rebaseGap: this.rebaseGap } : s,
    };
  }

  put(m: Made, id?: number): void {
    this.made.set(id ?? `${m.prev} ${m.k}`, m);
  }

  entry(prev: number, k: number, id?: number): Made | undefined {
    return this.made.get(id ?? `${prev} ${k}`);
  }

  /** Where the call stamped `k`, after one stamped `prev`, was made. */
  of(prev: number, k: number, id?: number): Stamp {
    return this.entry(prev, k, id)?.s ?? unsynced;
  }

  /** Lets go of evicted calls and rekeys only the first surviving call on the current path. */
  prune(from: number, first?: Made): void {
    for (const [key, m] of this.made) {
      if (m.k < from || (m.prev < from && m.prev !== Number.NEGATIVE_INFINITY)) {
        this.made.delete(key);
        if (m === first && m.k >= from)
          this.put(
            { ...m, prev: Number.NEGATIVE_INFINITY },
            typeof key === 'number' ? key : undefined,
          );
      }
    }
  }
}
