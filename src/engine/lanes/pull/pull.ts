import type { Columns } from '../../../types.js';
import type { Values } from '../../fold/fold.js';
import { laneOwnerWeights } from '../../fold/weigh.js';
import { copySample } from '../../mix/debug/clone.js';
import { readEarly } from '../../mix/debug/early-reads.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Subject } from '../../subject/subject.js';
import type { Lanes } from '../lanes.js';
import { type Column, columnsOf } from './layout.js';
import { Probes, Trail } from './trail.js';

/** What `pull` remembers at a position it has read no subject at. */
const UNREAD: unknown = Symbol('unread');
const arrayValues = Array.prototype.values;

/** Writes a folded pose's value into subject `n`'s places in a column. */
function writeValue(c: Column, v: unknown, n: number): void {
  const at = n * c.axes;
  if (typeof v === 'number' && c.axes === 1) c.out[at] = v;
  else if (Array.isArray(v) && v.length === c.axes)
    for (let a = 0; a < c.axes; a++) c.out[at + a] = v[a] as number;
  else if (v === undefined) c.out.fill(Number.NaN, at, at + c.axes);
  else
    throw new TypeError(
      `blits: pull reads ${c.key} as ${c.axes === 1 ? 'a number' : `${c.axes} numbers`} a subject, and the pose has ${String(v)}`,
    );
}

/** After a probe, keeps the pose a retarget from `'current'` reads as the subject's last. */
export function keep<I, O>(
  this: Mixer<I, O>,
  subject: I,
  pose: O,
  out: O | undefined,
  head: Subject<unknown> | null = null,
): void {
  // A pose handed back without `out` is the host's to edit, so it is kept too. A host sampling
  // into its own object keeps one under `retargets`, or once a retarget asks for poses.
  const asked = out === undefined || this.wantsPose;
  if (!asked && !this.retargets) return;
  // Kept in `probes` by the chain head; the pose store, a copy a lookup, only without one.
  if (head !== null && !this.projecting) {
    this.probes ??= new Probes(this.names, this.channels);
    this.probes.note(head, pose as Record<string, unknown>, this);
    return;
  }
  if (!asked) return;
  const kept = Object.create(null) as O;
  for (const key of this.names) {
    const v = (pose as Record<string, unknown>)[key];
    if (v !== undefined) (kept as Record<string, unknown>)[key] = copySample(v);
  }
  const rec = this.lastPoses.get(subject);
  if (rec === undefined)
    this.lastPoses.set(subject, {
      pose: kept,
      at: this.now,
      prev: undefined,
      prevAt: Number.NaN,
    });
  else if (rec.at === this.now) rec.pose = kept;
  else {
    rec.prev = rec.pose;
    rec.prevAt = rec.at;
    rec.pose = kept;
    rec.at = this.now;
  }
}

export type PullRead<I> = (subjects: readonly I[], columns: readonly Column[]) => void;

export function pull<I, O>(
  mix: Mixer<I, O>,
  subjects: Iterable<I>,
  into: Columns<O>,
  read?: PullRead<I>,
): void {
  const columns = columnsOf(mix, into);
  let room = Number.POSITIVE_INFINITY;
  let tightest = '';
  for (const c of columns) {
    const fits = Math.floor(c.out.length / c.axes);
    if (fits < room) {
      room = fits;
      tightest = c.key;
    }
  }
  // Read custom iterators no further than one past the room there is.
  let list: readonly I[];
  const iterate = subjects[Symbol.iterator];
  if (Array.isArray(subjects) && iterate === arrayValues) list = subjects;
  else {
    const taken: I[] = [];
    const iterable = { [Symbol.iterator]: () => iterate.call(subjects) };
    for (const subject of iterable) if (taken.push(subject) > room) break;
    list = taken;
  }
  if (list.length > room)
    throw new RangeError(
      `blits: pull's array for ${tightest} has room for ${room} subjects, and was given more`,
    );
  const lanes = mix.lanes;
  const now = mix.now;
  if (mix.scratch === undefined) mix.scratch = mix.pose();
  const whole = lanes !== null && !mix.wantsPose;
  // An array read again in the same order reuses each position's chain head while it is current:
  // all of them at once while nothing has relinked since the last pull, else one by one.
  const was = mix.pulled;
  const heads = mix.pulledHeads;
  if (mix.pulledSlots.length < list.length) {
    const slots = new Int32Array(Math.max(64, list.length)).fill(-1);
    slots.set(mix.pulledSlots);
    mix.pulledSlots = slots;
  }
  // A position the list no longer has, or has anew, holds no head: its slot says so.
  if (list.length < was.length) mix.pulledSlots.fill(-1, list.length, was.length);
  // A new position holds a mark no subject equals: a hole would read as `undefined`, a subject.
  for (let n = was.length; n < list.length; n++) was.push(UNREAD as I);
  was.length = list.length;
  heads.length = list.length;
  const version = mix.version;
  const relinks = mix.relinks;
  const live = !Number.isNaN(now);
  const current = live && mix.pulledVersion === version && mix.pulledRelinks === relinks;
  // Which remembered heads `pullRun` takes as current: all while nothing has changed; those
  // `unlink` has not stamped since `pulledRelinks` while the version they were linked at stands;
  // none otherwise.
  const since = current
    ? Number.POSITIVE_INFINITY
    : live && mix.pulledVersion === version
      ? mix.pulledRelinks
      : -1;
  if (lanes !== null && current && mix.opts.history === undefined) markRead(mix, lanes, list);
  const readSubjects: I[] | undefined = read === undefined ? undefined : [];
  try {
    readAll(mix, list, columns, live, current, since, whole, readSubjects);
  } finally {
    if (lanes !== null) {
      lanes.pulling = 0;
      lanes.pulls.flush(lanes);
    }
  }
  if (mix.owners !== null && lanes !== null)
    for (let i = 0; i < list.length; i++)
      laneOwnerWeights(mix, list[i] as I, mix.pulledSlots[i] as number);
  // Until a retarget asks for poses, none are kept, so the columns are, to give it a speed.
  if (live && !mix.wantsPose && !mix.projecting) {
    mix.pullTrail ??= new Trail();
    mix.pullTrail.record(now, list, columns);
  }
  // Every head is current only if nothing relinked or changed version while they were read.
  const unchanged = live && mix.version === version && mix.relinks === relinks;
  mix.pulledVersion = unchanged ? version : Number.NaN;
  mix.pulledRelinks = relinks;
  if (readSubjects !== undefined) read?.(readSubjects, columns);
}

/**
 * Marks each subject `list` holds where the last pull read the same one, at the slot it read it
 * at, which `current` says still holds, as one this pull reads for certain.
 */
function markRead<I, O>(mix: Mixer<I, O>, lanes: Lanes<I, O>, list: readonly I[]): void {
  if (lanes.readBy.length < lanes.cap) {
    const grown = new Int32Array(Math.max(64, lanes.cap * 2));
    grown.set(lanes.readBy);
    lanes.readBy = grown;
  }
  const marks = lanes.readBy;
  const was = mix.pulled;
  const slots = mix.pulledSlots;
  const at = ++lanes.pullCount;
  for (let n = 0; n < list.length; n++) {
    const slot = slots[n] as number;
    if (slot >= 0 && slot < marks.length && was[n] === list[n]) marks[slot] = at;
  }
  lanes.pulling = at;
}

/**
 * Reads every subject in `list` into the columns, kept apart from `pull` so a list long enough to
 * compile the loop on the stack does not leave `pull`'s own code compiled before its tail had run:
 * under churn that code deoptimized at the tail on every frame.
 */
function readAll<I, O>(
  mix: Mixer<I, O>,
  list: readonly I[],
  columns: readonly Column[],
  live: boolean,
  current: boolean,
  since: number,
  whole: boolean,
  readSubjects?: I[],
): void {
  const lanes = mix.lanes;
  const now = mix.now;
  const scratch = mix.scratch as O;
  const was = mix.pulled;
  const heads = mix.pulledHeads;
  const slots = mix.pulledSlots;
  const version = mix.version;
  const relinks = mix.relinks;
  // Every subject read from the lanes, at the positions it had last time, goes in one run.
  const runs = live && whole;
  for (let n = 0; n < list.length; n++) {
    const ready = runs && !mix.wantsPose && version === mix.version && relinks === mix.relinks;
    if (ready) {
      n = (lanes as Lanes<I, O>).pulls.pullRun(
        lanes as Lanes<I, O>,
        slots,
        list,
        was,
        since,
        n,
        columns,
        now,
        mix.version,
        readSubjects,
      );
      if (n === list.length) break;
    }
    const subject = list[n] as I;
    readSubjects?.push(subject);
    let slot = -1;
    if (live) {
      if (current && mix.version === version && mix.relinks === relinks && was[n] === subject)
        slot = slots[n] as number;
      else {
        const kept = heads[n];
        const head =
          was[n] === subject && kept !== undefined && kept.version === mix.version
            ? kept
            : mix.chain(subject);
        was[n] = subject;
        heads[n] = head;
        slot = head.slot;
        // Numbered out of the list's order, as swap-remove leaves a subject: renumbered into it.
        const to = n === 0 ? 0 : (slots[n - 1] as number) + 1;
        // Unless the list shifted up past a removal, as `splice` leaves it: its numbers still run on
        // from this one, and renumbering each subject after the gap would cost a pass of the list.
        const d = slot - to;
        const shifted = d > 0 && n + 1 < list.length && list[n + 1] === was[n + 1 + d];
        if (ready && slot >= 0 && slot !== to && to >= 0 && !shifted) {
          if ((lanes as Lanes<I, O>).pulls.renumber(mix, subject, head, to)) {
            // A position remembered at `to` held a dropped subject, whose number this hands on.
            for (let j = 0; j < was.length; j++)
              if (was[j] === subject) slots[j] = to;
              else if (slots[j] === to) {
                was[j] = UNREAD as I;
                slots[j] = -1;
              }
            slot = to;
          }
        }
        slots[n] = slot;
      }
    }
    const stable = mix.version === version && mix.relinks === relinks;
    const prepared =
      live && stable && lanes?.prepare(slot, subject, version, heads[n] ?? null) === true;
    const changed = mix.version !== version || mix.relinks !== relinks;
    // A patch can cue or drop a voice while filling; use current chains for the rest of that pull.
    const laned = prepared && !changed;
    if (
      laned &&
      ready &&
      (lanes as Lanes<I, O>).alone(slot) &&
      !(lanes as Lanes<I, O>).owes(slot)
    ) {
      (lanes as Lanes<I, O>).pulls.writeLater(lanes as Lanes<I, O>, slot, columns, n, slots);
      continue;
    }
    const head = live ? (changed ? mix.chain(subject) : (heads[n] as Subject<unknown>)) : null;
    if (changed && head !== null) lanes?.general(head.slot);
    // A general-path patch can drop a subject or change the lanes while it runs.
    if (lanes !== null && lanes.queued > 0) lanes.pulls.flush(lanes);
    const folded = mix.foldWith(subject, scratch, head, laned, false);
    const pose = (mix.bounded.length === 0 ? folded : mix.clamp(folded as Values)) as Values;
    mix.keep(subject, pose as O, scratch, head);
    for (const c of columns) writeValue(c, pose[c.key], n);
    if (!live && !mix.projecting) readEarly(mix, subject);
  }
}

/** Forgets the array `pull` last read, whose heads a seek has made stale. */
export function unpull<I, O>(mix: Mixer<I, O>): void {
  mix.pullTrail?.clear();
  mix.probes?.clear();
  mix.pulled = [];
  mix.pulledHeads = [];
  mix.pulledSlots = new Int32Array(0);
  mix.pulledVersion = Number.NaN;
  mix.pulledRelinks = -1;
}
