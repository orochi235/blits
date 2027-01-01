import type { Motions } from '../../../values/motion/motions.js';
import type { releasing } from '../../history/history.js';
import { Store } from '../../history/seek/store.js';
import type { Mixer } from '../../mix/mixer.js';
import { subjectsOf } from '../gone/lives.js';

/** The most subjects a motion is listed by at once; one holding more is asked at a drop instead. */
const FEW = 8;
/** The fewest value subjects listed before they are looked over for ones to let go. */
const SWEEP = 64;

/** One motion patch's place in a mix's `StrayMotions`. */
export class Filing<I> {
  /** Whether it is listed by each subject it has a run for, rather than asked at every drop. */
  listed = false;
  /** Whether it may keep a first stretch or a loan for a subject nothing can name: asked at every drop. */
  opaque = false;
  /** The drops it was asked at since it was last listed, and the runs it may open before it is asked again. */
  asked = 0;
  room = 0;

  constructor(readonly motion: WeakRef<Motions<I>>) {}
}

/** The motions listed by one subject, and how many there may be before they are looked over. */
class Crowd<I> {
  due = FEW;

  constructor(public list: Filing<I>[]) {}
}

/**
 * The motion patches that may hold state for a subject no voice of the mix playing them reaches, which
 * `drop` frees besides its voices' own: one a voice left, one cued already holding runs, or one the host
 * moved on a subject its voice does not name. Each is held weakly.
 *
 * A motion holding few subjects is listed by each. One holding many is asked at every drop, until it has
 * been asked as often as it has subjects, and only then listed: a wide patch costs nothing per subject
 * as it is filed, and no motion costs drops more than in proportion to what it holds.
 *
 * One that several mixes have played is asked at every drop on each of them for as long as it is held:
 * whichever drops a subject last releases it, and a motion is listed on one mix only.
 */
export class StrayMotions<I> {
  private readonly bySubject = new Store<I, Filing<I> | Crowd<I>>();
  private asking: Filing<I>[] = [];
  private limit = SWEEP;
  /** How many may be asked at a drop before those collected are let go of. */
  private due = SWEEP;
  private readonly joint = new WeakSet<Motions<I>>();
  private shared: WeakRef<Motions<I>>[] = [];
  private sharedDue = SWEEP;

  /** Has every drop ask a motion that another mix has played too. */
  share(motion: Motions<I>): void {
    if (this.joint.has(motion)) return;
    this.joint.add(motion);
    this.shared.push(new WeakRef(motion));
    if (this.shared.length <= this.sharedDue) return;
    this.shared = this.shared.filter((ref) => ref.deref() !== undefined);
    this.sharedDue = Math.max(SWEEP, this.shared.length * 2);
  }

  /** Files `motion`, `opaque` where it may keep a first stretch or loan `add` was never told of. */
  file(motion: Motions<I>, opaque: boolean): Filing<I> {
    const filing = new Filing<I>(new WeakRef(motion));
    motion.filing = filing;
    filing.opaque = opaque;
    if (!opaque && motion.numbers.size <= FEW) this.list(filing, motion);
    else this.ask(filing);
    return filing;
  }

  /** Notes that a filed motion keeps a first stretch or loan for a subject nothing can name. */
  veil(filing: Filing<I>): void {
    filing.opaque = true;
    if (!filing.listed) return;
    this.ask(filing);
  }

  /** Notes that a filed motion opened a run for `subject`. */
  opened(filing: Filing<I>, subject: I): void {
    if (!filing.listed) return;
    if (filing.room-- > 0) this.add(filing, subject);
    else this.ask(filing);
  }

  /** Lists a filed motion by `subject`. */
  add(filing: Filing<I>, subject: I): void {
    const at = this.bySubject.get(subject);
    if (at === filing) return;
    if (at instanceof Crowd) {
      if (at.list[at.list.length - 1] === filing) return;
      at.list.push(filing);
      if (at.list.length > at.due) this.thin(at, subject);
    } else if (at !== undefined && keeps(at, subject))
      this.bySubject.set(subject, new Crowd([at, filing]));
    else {
      this.bySubject.set(subject, filing);
      if (this.bySubject.countById > this.limit) this.sweep();
    }
  }

  /** Has `mix` release `subject` from each motion that may hold state for it, and lists none by it any longer. */
  drop<O>(mix: Mixer<I, O>, subject: I, kept: ReturnType<typeof releasing>): void {
    const at = this.bySubject.get(subject);
    if (at !== undefined) {
      for (const filing of at instanceof Crowd ? at.list : [at]) {
        const motion = current(filing);
        if (motion !== undefined) mix.releaseIn(motion, subject, kept);
      }
      this.bySubject.delete(subject);
    }
    for (const ref of this.shared) {
      const motion = ref.deref();
      if (motion !== undefined) mix.releaseIn(motion, subject, kept);
    }
    const { asking } = this;
    if (asking.length === 0) return;
    const still: Filing<I>[] = [];
    for (const filing of asking) {
      const motion = current(filing);
      if (motion === undefined || filing.listed) continue;
      mix.releaseIn(motion, subject, kept);
      if (filing.opaque || ++filing.asked < motion.numbers.size) still.push(filing);
      else this.list(filing, motion);
    }
    this.asking = still;
  }

  private ask(filing: Filing<I>): void {
    filing.listed = false;
    filing.asked = 0;
    this.asking.push(filing);
    if (this.asking.length <= this.due) return;
    this.asking = this.asking.filter((f) => !f.listed && current(f) !== undefined);
    this.due = Math.max(SWEEP, this.asking.length * 2);
  }

  private list(filing: Filing<I>, motion: Motions<I>): void {
    filing.listed = true;
    filing.room = Math.max(FEW, motion.numbers.size);
    for (const subject of subjectsOf(motion)) this.add(filing, subject);
  }

  /** Lets go of repeats in a crowd, and of motions that no longer keep anything for its subject. */
  private thin(crowd: Crowd<I>, subject: I): void {
    crowd.list = [...new Set(crowd.list)].filter((filing) => keeps(filing, subject));
    crowd.due = Math.max(FEW, crowd.list.length * 2);
  }

  /** Lets go of value subjects no motion keeps anything for; an object's entry goes with the object. */
  private sweep(): void {
    for (const [subject, at] of this.bySubject.valuesById()) {
      if (at instanceof Crowd) {
        this.thin(at, subject);
        if (at.list.length > 0) continue;
      } else if (keeps(at, subject)) continue;
      this.bySubject.delete(subject);
    }
    this.limit = Math.max(SWEEP, this.bySubject.countById * 2);
  }
}

/** The motion a filing is for, unless it was collected or has since been shared with another mix. */
function current<I>(filing: Filing<I>): Motions<I> | undefined {
  const motion = filing.motion.deref();
  return motion?.filing === filing ? motion : undefined;
}

const keeps = <I>(filing: Filing<I>, subject: I): boolean =>
  current(filing)?.keeps(subject) === true;
