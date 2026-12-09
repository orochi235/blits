import { Store } from '../../history/seek/store.js';
import { byId, insertById } from '../../history/sorted.js';
import { EMPTIED, emptied } from '../../subject/named.js';

/** What a `Filed` index keeps of a voice: what it names, and the group it joined. */
export interface Filer<I> {
  readonly id: number;
  readonly named: { readonly list: readonly I[]; has(subject: I): boolean } | null;
  /** The group the mix's named index files it in, or null where it is filed under each subject itself. */
  group: Group<unknown> | null;
  /** The same, for the index of gone voices. */
  goneGroup?: Group<unknown> | null;
}

/** Which of a voice's fields an index keeps its group in: a voice can be in two at once. */
export type GroupSlot = 'group' | 'goneGroup';

/**
 * The voices naming one list of many subjects, in id order: listed under each subject once for all
 * of them, so a voice joins or leaves with no work per subject. A dead group, whose voices have all
 * left, stays listed under its subjects until `sweep` takes it off them.
 */
export class Group<V> {
  voices: V[] = [];
  /**
   * How many subjects have the group listed under them.
   */
  filed = 0;
  /** How many listings remain after this dead group enters the sweep. */
  remaining = 0;
  /** The subjects a long group has actually been listed under. */
  sparse: unknown[] | null = null;
  /** How far down `list` the sweep has taken a dead group off; -1 before it begins. */
  at = -1;
  /** A long group's place in the order long groups were made; -1 for a shorter one. */
  seq = -1;

  constructor(
    public list: readonly unknown[],
    /** Whether `list` names a subject, for those it is not yet listed under. */
    public has: (subject: never) => boolean,
  ) {}
}

/** The fewest subjects a voice names to be filed in a group rather than under each subject. */
const WIDE = 1024;
/** The most groups naming as many subjects a voice is compared with before it starts its own. */
const TRIED = 4;
/** The minimum entry budget of a sync's sweep. */
const FLOOR = 4096;
/** The share of the subjects dead groups are still listed under that a sync's sweep looks at, at least. */
const SHARE = 1 / 256;
/**
 * The most subjects a new group is listed under as it is made. A longer list's group is listed
 * under a subject only when `get` first asks for it: listing a million at once grows the store's
 * WeakMap, and one doubling stalls a sync 22-40 ms however small a share each sync lists.
 */
const AT_ONCE = FLOOR;

/**
 * Per subject, the voices naming it, in voice order. A voice naming few subjects is filed under
 * each, and taken off each as it leaves. Voices naming many are filed by group, so a voice naming
 * a million subjects joins or leaves in no time where another names the same list. A group of a
 * long list is listed under no subject until `get` asks for one, when every long group made since
 * it last asked for that subject is asked whether it names it. Once its last voice leaves, a group
 * is taken off its subjects a bounded share each sync.
 */
export class Filed<I, V extends Filer<I>> {
  private readonly lists = new Store<I, (V | Group<V>)[]>();
  /** Groups a voice may still join, by how many subjects they name. */
  private readonly groups = new Map<number, Group<V>[]>();
  private readonly byList = new WeakMap<readonly I[], Group<V>>();
  /** Groups listed under some subject: while none are, every list holds only voices. */
  private wide = 0;
  /** Dead groups still listed, oldest first, and how many subjects they are still listed under. */
  private readonly dead: Group<V>[] = [];
  private pending = 0;
  /** Live groups of long lists, in the order made, and how many long groups have been made. */
  private readonly long: Group<V>[] = [];
  private made = 0;
  /** Per subject, how many long groups had been made when `get` last asked them about it. */
  private seen = new Store<I, number>();

  constructor(private readonly slot: GroupSlot = 'group') {}

  /** The voices naming `subject`, in voice order; undefined where none do. Not to be changed. */
  get(subject: I): V[] | undefined {
    let raw = this.lists.get(subject);
    if (this.long.length > 0) raw = this.ask(subject, raw);
    if (raw === undefined || raw.length === 0) return undefined;
    if (this.wide === 0) return raw as V[];
    if (raw.length === 1) {
      const only = raw[0];
      if (!(only instanceof Group)) return raw as V[];
      return only.voices.length > 0 ? only.voices : undefined;
    }
    let grouped = false;
    for (const e of raw) if (e instanceof Group) grouped = true;
    if (!grouped) return raw as V[];
    const out: V[] = [];
    for (const e of raw) {
      if (e instanceof Group) for (const v of e.voices) out.push(v);
      else out.push(e);
    }
    return out.length > 0 ? byId(out) : undefined;
  }

  file(voice: V): void {
    const list = (voice.named as { list: readonly I[] }).list;
    if (list.length < WIDE) {
      voice[this.slot] = null;
      this.under(list, voice);
      return;
    }
    let g = this.match(list);
    if (g === null) {
      const named = voice.named as { has(subject: I): boolean };
      g = new Group<V>(list, (s: I) => named.has(s));
      this.byList.set(list, g);
      const same = this.groups.get(list.length);
      if (same === undefined) this.groups.set(list.length, [g]);
      else same.push(g);
      this.wide++;
      if (list.length <= AT_ONCE) {
        this.under(list, g);
        g.filed = list.length;
      } else {
        g.seq = this.made++;
        g.sparse = [];
        this.long.push(g);
      }
    } else if (g.voices.length === 0) {
      this.dead.splice(this.dead.indexOf(g), 1);
      this.pending -= g.filed;
    }
    insertById(g.voices, voice);
    voice[this.slot] = g as Group<unknown>;
  }

  unfile(voice: V): void {
    const g = (voice[this.slot] ?? null) as Group<V> | null;
    if (g === null) {
      this.off((voice.named as { list: readonly I[] }).list, voice);
      return;
    }
    voice[this.slot] = null;
    const i = g.voices.indexOf(voice);
    if (i >= 0) g.voices.splice(i, 1);
    if (g.voices.length > 0) return;
    if (g.seq >= 0) {
      // Never joined again: a subject already asked about would not ask it a second time.
      const long = this.long;
      long.splice(long.indexOf(g), 1);
      if (long.length === 0) this.seen = new Store();
      this.ungroup(g);
      g.list = [];
      g.has = () => false;
      if (g.filed === 0) {
        this.wide--;
        return;
      }
      g.at = 0;
    }
    this.dead.push(g);
    g.remaining = g.filed;
    this.pending += g.remaining;
  }

  /**
   * Lists new groups under the next subjects they name, and takes dead groups off the next they are
   * listed under, each as many as this sync's share.
   */
  sweep(): void {
    const dead = this.dead;
    if (dead.length === 0) return;
    let budget = Math.max(FLOOR, Math.ceil(this.pending * SHARE));
    let done = 0;
    while (done < dead.length && budget > 0) {
      const g = dead[done] as Group<V>;
      if (g.at < 0) {
        g.at = 0;
        this.ungroup(g);
      }
      const list = (g.sparse ?? g.list) as readonly I[];
      while (g.remaining > 0 && g.at < list.length && budget > 0)
        budget -= this.sweepSubject(list[g.at++] as I);
      if (g.remaining > 0) break;
      done++;
      g.sparse = null;
      this.wide--;
    }
    if (done > 0) dead.splice(0, done);
  }

  /** Compacts overlapping dead groups at once and credits each listing removed. */
  private sweepSubject(subject: I): number {
    const raw = this.lists.get(subject);
    if (raw === undefined || raw.length === 0) return 1;
    const size = raw.length;
    let kept = 0;
    for (let i = 0; i < size; i++) {
      const entry = raw[i] as V | Group<V>;
      if (!(entry instanceof Group) || entry.voices.length > 0) {
        raw[kept++] = entry;
        continue;
      }
      if (entry.at < 0) {
        entry.at = 0;
        this.ungroup(entry);
      }
      entry.remaining--;
      this.pending--;
    }
    raw.length = kept;
    if (kept === 0) {
      emptied(this.lists, subject);
      if (typeof subject !== 'object' || subject === null) this.seen.delete(subject);
    }
    return size;
  }

  /** Lets every voice in a group go of it, as the index is set aside for a new one. */
  release(): void {
    for (const same of this.groups.values())
      for (const g of same) for (const v of g.voices) v[this.slot] = null;
  }

  /**
   * Lets go of what `get` noted of a value `subject` no voice is listed under, once the host has
   * dropped it: nothing else would, while any long group lives.
   */
  forget(subject: I): void {
    if (typeof subject === 'object' && subject !== null) return;
    const list = this.lists.get(subject);
    if (list === undefined || list.length === 0) this.seen.delete(subject);
  }

  /** Takes a group out of those a voice may join. */
  private ungroup(g: Group<V>): void {
    this.byList.delete(g.list as readonly I[]);
    const same = this.groups.get(g.list.length) as Group<V>[];
    same.splice(same.indexOf(g), 1);
    if (same.length === 0) this.groups.delete(g.list.length);
  }

  /** `subject`'s list once each long group made since `get` last asked about it, naming it, is in it. */
  private ask(subject: I, raw: (V | Group<V>)[] | undefined): (V | Group<V>)[] | undefined {
    const made = this.made;
    let seen = listedSince(raw);
    if (seen === made) return raw;
    const stored = this.seen.get(subject);
    if (stored !== undefined && stored > seen) seen = stored;
    if (seen === made) return raw;
    const long = this.long;
    let k = long.length;
    while (k > 0 && (long[k - 1] as Group<V>).seq >= seen) k--;
    for (; k < long.length; k++) {
      const g = long[k] as Group<V>;
      if (!(g.has as (s: I) => boolean)(subject)) continue;
      if (raw === undefined || raw === EMPTIED) {
        raw = [g];
        this.lists.set(subject, raw);
      } else raw.push(g);
      g.sparse?.push(subject);
      g.filed++;
    }
    // Most subjects are named by the newest long group, and their list then says this alone.
    if (listedSince(raw) !== made) this.seen.set(subject, made);
    return raw;
  }

  /** A group `list` may join: one naming the same subjects in the same order that is not being swept. */
  private match(list: readonly I[]): Group<V> | null {
    const known = this.byList.get(list);
    if (known !== undefined) return known;
    const same = this.groups.get(list.length);
    if (same === undefined) return null;
    for (let k = same.length - 1; k >= Math.max(0, same.length - TRIED); k--) {
      const g = same[k] as Group<V>;
      if (g.at < 0 && equal(g.list, list)) return g;
    }
    return null;
  }

  private under(subjects: readonly I[], entry: V | Group<V>, from = 0, to = subjects.length): void {
    const lists = this.lists;
    for (let s = from; s < to; s++) {
      const subject = subjects[s] as I;
      const list = lists.get(subject);
      if (list === undefined || list === EMPTIED) lists.set(subject, [entry]);
      else if (entry instanceof Group) list.push(entry);
      else {
        // A gone voice is filed as it leaves, not in id order.
        let k = list.length;
        list.push(entry);
        for (; k > 0; k--) {
          const e = list[k - 1] as V | Group<V>;
          if (!(e instanceof Group) && e.id < entry.id) break;
          list[k] = e;
        }
        list[k] = entry;
      }
    }
  }

  private off(subjects: readonly I[], entry: V | Group<V>, from = 0, to = subjects.length): void {
    const lists = this.lists;
    for (let s = from; s < to; s++) {
      const subject = subjects[s] as I;
      const list = lists.get(subject);
      if (list === undefined) continue;
      const i = list.indexOf(entry);
      if (i < 0) continue;
      // Shifted by hand: `splice` makes an array of what it took, once a subject.
      for (let k = i + 1; k < list.length; k++) list[k - 1] = list[k] as V | Group<V>;
      list.pop();
      if (list.length > 0) continue;
      emptied(lists, subject);
      // A value's answer goes with its list, as a host keying by value would otherwise leak it.
      if (typeof subject !== 'object' || subject === null) this.seen.delete(subject);
    }
  }
}

/**
 * One past the newest long group listed in `raw`: a group is listed only by `ask`, which asked every
 * long group older than it at the same time, so none of those need asking again. 0 where none is.
 */
function listedSince(raw: readonly unknown[] | undefined): number {
  let since = 0;
  if (raw === undefined) return since;
  for (let k = 0; k < raw.length; k++) {
    const e = raw[k];
    if (e instanceof Group && e.seq >= since) since = e.seq + 1;
  }
  return since;
}

function equal(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a === b) return true;
  const n = a.length;
  for (let i = 0; i < n; i++)
    if (a[i] !== b[i] && !(Number.isNaN(a[i]) && Number.isNaN(b[i]))) return false;
  return true;
}
