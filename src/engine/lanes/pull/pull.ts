import type { Columns } from '../../../types.js';
import type { Values } from '../../fold/fold.js';
import { laneOwnerWeights } from '../../fold/weigh.js';
import { enter, leave } from '../../mix/aside.js';
import { copySample } from '../../mix/debug/clone.js';
import { readEarly } from '../../mix/debug/early-reads.js';
import type { Mixer } from '../../mix/mixer.js';
import { laneRestNeedsPose, stampRest, stampRested } from '../../mix/signals/rests.js';
import { outdate } from '../../mix/touch.js';
import type { Subject } from '../../subject/subject.js';
import type { Lanes } from '../lanes.js';
import { type Column, columnsOf, overlaps, overlapsRows } from './layout.js';
import { Probes, Trail } from './trail.js';

/** What `pull` remembers at a position it has read no subject at. */
const UNREAD: unknown = Symbol('unread');
const arrayValues = Array.prototype.values;

/** Writes a folded pose's value into subject `n`'s places in a column, or in `out` for it. */
function writeValue(c: Column, v: unknown, n: number, out: Float64Array = c.out): void {
  const at = n * c.axes;
  if (typeof v === 'number' && c.axes === 1) out[at] = v;
  else if (Array.isArray(v) && c.axes === 1 && !c.array)
    throw new TypeError(
      `blits: pull needs a width for array channel ${c.key}; use vec(n, last()) or mean({ width, lerp })`,
    );
  else if (Array.isArray(v) && v.length === c.axes)
    for (let a = 0; a < c.axes; a++) out[at + a] = v[a] as number;
  else if (v === undefined) out.fill(Number.NaN, at, at + c.axes);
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
    this.probes.note(head, pose as Record<string, unknown>, this, ++this.sampleOrder);
    return;
  }
  if (!asked) return;
  const kept = Object.create(null) as O;
  for (const key of this.names) {
    const v = (pose as Record<string, unknown>)[key];
    if (v !== undefined) (kept as Record<string, unknown>)[key] = copySample(v);
  }
  const rec = this.lastPoses.get(subject);
  if (this.projecting || rec === undefined) {
    const same = rec?.at === this.sampled;
    this.lastPoses.set(subject, {
      pose: kept,
      at: this.sampled,
      order: ++this.sampleOrder,
      seq: this.seq,
      prev: same ? rec.prev : rec?.pose,
      prevAt: (same ? rec.prevAt : rec?.at) ?? Number.NaN,
      prevOrder: same ? rec.prevOrder : rec?.order,
      prevSeq: same ? rec.prevSeq : rec?.seq,
    });
  } else if (rec.at === this.sampled) {
    rec.pose = kept;
    rec.order = ++this.sampleOrder;
    rec.seq = this.seq;
  } else {
    rec.prev = rec.pose;
    rec.prevAt = rec.at;
    rec.prevOrder = rec.order ?? 0;
    rec.prevSeq = rec.seq;
    rec.order = ++this.sampleOrder;
    rec.pose = kept;
    rec.at = this.sampled;
    rec.seq = this.seq;
  }
}

/**
 * Hears each subject a pull read and the columns it wrote. `staged` holds each column's own rows where
 * the output arrays alias, as those keep only the last column's numbers where they overlap.
 */
export type PullRead<I> = (
  subjects: readonly I[],
  columns: readonly Column[],
  staged?: readonly Float64Array[],
) => void;

export function pull<I, O>(
  mix: Mixer<I, O>,
  subjects: Iterable<I>,
  into: Columns<O>,
  hostRead: boolean,
  read?: PullRead<I>,
): void {
  const nested = mix.pullDepth++ > 0;
  try {
    pullBatch(mix, subjects, into, nested, hostRead, read);
  } finally {
    mix.pullDepth--;
  }
}

/**
 * The subjects a pull was handed, which a patch it calls may add to, take from, or replace in the
 * host's array. A host mostly pulls the same ones each frame, so only what changed is written.
 */
function taken<I, O>(mix: Mixer<I, O>, subjects: readonly I[], nested: boolean): readonly I[] {
  if (nested) return subjects.slice();
  const list = mix.pulling;
  const size = subjects.length;
  if (list.length > size) list.length = size;
  for (let n = 0; n < size; n++) {
    const subject = subjects[n] as I;
    if (n === list.length) list.push(subject);
    else if (list[n] !== subject) list[n] = subject;
  }
  return list;
}

/** The completed output rows a nested pull can overwrite before the enclosing pull records them. */
interface ActiveOutput {
  readonly outer: ActiveOutput | null;
  readonly columns: readonly Column[];
  readonly lanes: Lanes<unknown, unknown> | null;
  readonly size: number;
  read: number;
  savedThrough: number;
  saved?: Float64Array[];
}

let activeOutput: ActiveOutput | null = null;

function saveOutput(output: ActiveOutput, through: number): void {
  output.saved ??= output.columns.map((c) => new Float64Array(output.size * c.axes));
  for (let i = 0; i < output.columns.length; i++) {
    const col = output.columns[i] as Column;
    const from = output.savedThrough * col.axes;
    output.saved[i]?.set(col.out.subarray(from, through * col.axes), from);
  }
  output.savedThrough = through;
}

function protectOutput(columns: readonly Column[], size: number): void {
  for (let output = activeOutput; output !== null; output = output.outer) {
    if (
      output.read <= output.savedThrough ||
      !overlapsRows(output.columns, output.savedThrough, output.read, columns, size)
    )
      continue;
    if (output.lanes !== null && output.lanes.queued > 0) output.lanes.pulls.flush(output.lanes);
    saveOutput(output, output.read);
  }
}

interface Batch<I, O> extends ActiveOutput {
  was: I[];
  heads: (Subject<unknown> | undefined)[];
  slots: Int32Array;
  scratch: O;
  size: number;
  /** How many of its rows it has read, from the first. */
  read: number;
  nested: boolean;
  /** Whether a callback asked for this pull, and it is an aside for one of its subjects. */
  inside: boolean;
  hostRead: boolean;
}

function pullBatch<I, O>(
  mix: Mixer<I, O>,
  subjects: Iterable<I>,
  into: Columns<O>,
  nested: boolean,
  hostRead: boolean,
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
  let list: readonly I[];
  const iterate = subjects[Symbol.iterator];
  if (Array.isArray(subjects) && iterate === arrayValues)
    list = subjects.length > room ? subjects : taken(mix, subjects, nested);
  else {
    if (!nested) mix.pulling.length = 0;
    // Read custom iterators no further than one past the room there is.
    const read: I[] = [];
    const iterable = { [Symbol.iterator]: () => iterate.call(subjects) };
    for (const subject of iterable) if (read.push(subject) > room) break;
    list = read;
  }
  const size = list.length;
  if (size > room)
    throw new RangeError(
      `blits: pull's array for ${tightest} has room for ${room} subjects, and was given more`,
    );
  // The columns are kept as one, so one subject read aside keeps none of them.
  const aside = mix.aside;
  let inside = false;
  if (mix.readDepth > 0)
    for (const subject of list) {
      inside = enter(mix, subject);
      leave(mix);
      if (inside) break;
    }
  const lanes = nested ? null : mix.lanes;
  const now = mix.sampled;
  const overlapping = overlaps(columns, size);
  const whole = lanes !== null && !mix.wantsPose && !overlapping;
  // A nested pull must not replace the outer pull's partial pose, head cache or lane queue.
  const was = nested ? [] : mix.pulled;
  const heads = nested ? [] : mix.pulledHeads;
  let slots = nested ? new Int32Array(size).fill(-1) : mix.pulledSlots;
  if (slots.length < size) {
    const grown = new Int32Array(Math.max(64, size)).fill(-1);
    grown.set(slots);
    slots = mix.pulledSlots = grown;
  }
  if (size < was.length) slots.fill(-1, size, was.length);
  for (let n = was.length; n < size; n++) was.push(UNREAD as I);
  was.length = size;
  heads.length = size;
  if (!nested) mix.scratch ??= mix.pose();
  const scratch = nested ? mix.pose() : (mix.scratch as O);
  const version = mix.version;
  const relinks = mix.relinks;
  const live = !Number.isNaN(now);
  const current = !nested && live && mix.pulledVersion === version && mix.pulledRelinks === relinks;
  // Which remembered heads `pullRun` takes as current: all while nothing has changed; those
  // `unlink` has not stamped since `pulledRelinks` while the version they were linked at stands;
  // none otherwise.
  const since = current
    ? Number.POSITIVE_INFINITY
    : !nested && live && mix.pulledVersion === version
      ? mix.pulledRelinks
      : -1;
  if (lanes !== null && current && mix.opts.history === undefined) markRead(mix, lanes, list, size);
  const readSubjects: I[] | undefined = read === undefined ? undefined : [];
  const keepsTrail = live && !mix.wantsPose && !mix.projecting && !inside;
  if (keepsTrail) mix.pullTrail ??= new Trail();
  const trail = keepsTrail ? mix.pullTrail : null;
  protectOutput(columns, size);
  trail?.begin();
  // Aliased columns keep only the last write: the trail and `read` take each row as it is written.
  let staged: readonly Float64Array[] | undefined;
  if (overlapping) {
    staged = trail?.stage(columns, size);
    if (read !== undefined) staged ??= columns.map((c) => new Float64Array(size * c.axes));
  }
  const outer = activeOutput;
  const batch: Batch<I, O> = {
    was,
    heads,
    slots,
    scratch,
    size,
    read: 0,
    nested,
    inside,
    hostRead,
    outer,
    columns,
    lanes: lanes as Lanes<unknown, unknown> | null,
    savedThrough: 0,
  };
  const nestedRead = mix.readDepth > 0;
  if (nestedRead) mix.asking.push(mix.sending.subject);
  mix.aside = inside;
  // Raised past the iterator, which is the host's own, read before the pull begins.
  mix.readDepth++;
  const looked = mix.looked;
  if (hostRead && size > 0) mix.looked = true;
  let done = false;
  if (!overlapping && (trail !== null || readSubjects !== undefined)) activeOutput = batch;
  try {
    try {
      readAll(
        mix,
        list,
        columns,
        batch,
        live,
        current,
        since,
        whole,
        overlapping,
        readSubjects,
        trail,
        staged,
      );
      done = true;
    } finally {
      if (!done && hostRead && batch.read === 0) mix.looked = looked;
      if (lanes !== null) {
        const pull = lanes.pulling;
        lanes.pulling = 0;
        const early = lanes.early;
        if (early.count > 0) {
          if (!done) {
            for (let n = 0; n < batch.read; n++) lanes.readBy[slots[n] as number] = 0;
            early.undo(lanes, pull, now);
          }
          early.clear();
        }
        lanes.pulls.flush(lanes);
        if (mix.owners !== null)
          for (let i = 0; i < batch.read; i++)
            laneOwnerWeights(mix, was[i] as I, slots[i] as number);
      }
      if (live && !inside && !mix.projecting && (done || batch.read > 0) && mix.pullAt !== now) {
        mix.prevPullAt = mix.pullAt;
        mix.pullAt = now;
      }
      if (batch.saved !== undefined) {
        if (batch.savedThrough < batch.read) saveOutput(batch, batch.read);
        staged = batch.saved;
      }
      // Every row the host's arrays now hold: all of them, or those before the one that threw.
      if (trail !== null && !mix.wantsPose)
        trail.record(now, was, columns, trail.through, ++mix.sampleOrder, staged, mix.seq);
    }
  } finally {
    activeOutput = outer;
    mix.aside = aside;
    if (nestedRead) leave(mix);
    mix.readDepth--;
    trail?.end();
  }
  if (!nested) {
    const unchanged = live && mix.version === version && mix.relinks === relinks;
    mix.pulledVersion = unchanged ? version : Number.NaN;
    mix.pulledRelinks = relinks;
  }
  if (readSubjects !== undefined) read?.(readSubjects, columns, staged);
}

/**
 * Marks each subject `list` holds where the last pull read the same one, at the slot it read it
 * at, which `current` says still holds, as one this pull reads for certain.
 */
function markRead<I, O>(
  mix: Mixer<I, O>,
  lanes: Lanes<I, O>,
  list: readonly I[],
  size: number,
): void {
  if (lanes.readBy.length < lanes.cap) {
    const grown = new Int32Array(Math.max(64, lanes.cap * 2));
    grown.set(lanes.readBy);
    lanes.readBy = grown;
  }
  const marks = lanes.readBy;
  const was = mix.pulled;
  const slots = mix.pulledSlots;
  const at = ++lanes.pullCount;
  for (let n = 0; n < size; n++) {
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
  batch: Batch<I, O>,
  live: boolean,
  current: boolean,
  since: number,
  whole: boolean,
  overlapping: boolean,
  readSubjects?: I[],
  trail?: Trail<I> | null,
  staged?: readonly Float64Array[],
): void {
  const { was, heads, slots, scratch, size, nested, inside, hostRead } = batch;
  const lanes = nested ? null : mix.lanes;
  const now = mix.sampled;
  const version = mix.version;
  const relinks = mix.relinks;
  // Every subject read from the lanes, at the positions it had last time, goes in one run.
  const runs = live && whole;
  // The host has the columns and no more, so that is all a retarget may take from this pull: the
  // trail has them until one asks for poses. A column of no width holds no number to leave from.
  const keeps = mix.wantsPose && live && !mix.projecting && columns.some((c) => c.axes > 0);
  let lanePose: Values | undefined;
  const staging =
    staged ?? (overlapping ? columns.map((c) => new Float64Array(c.axes)) : undefined);
  for (let n = 0; n < size; n++) {
    const ready = runs && !mix.wantsPose && version === mix.version && relinks === mix.relinks;
    if (ready) {
      const from = n;
      n = (lanes as Lanes<I, O>).pulls.pullRun(
        lanes as Lanes<I, O>,
        slots,
        list,
        was,
        since,
        n,
        size,
        columns,
        now,
        mix.version,
        readSubjects,
      );
      batch.read = n;
      // Queued, so the host has them even where a channel's `equals` throws below.
      trail?.readThrough(n);
      if (n > from && stampsRest(mix, hostRead)) {
        if (lanePose === undefined && laneRestNeedsPose(mix)) lanePose = mix.pose() as Values;
        for (let i = from; i < n; i++)
          stampLaneRest(mix, lanes as Lanes<I, O>, list[i] as I, slots[i] as number, lanePose);
      }
      if (n === size) break;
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
        const shifted = d > 0 && n + 1 < size && list[n + 1] === was[n + 1 + d];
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
    // A patch keeping state while filling stops its voice sharing a record, which moves the version:
    // use current chains for the rest of that pull.
    const laned = prepared && !changed;
    if (
      laned &&
      ready &&
      (lanes as Lanes<I, O>).alone(slot) &&
      !(lanes as Lanes<I, O>).owes(slot)
    ) {
      (lanes as Lanes<I, O>).pulls.writeLater(lanes as Lanes<I, O>, slot, columns, n, slots);
      batch.read = n + 1;
      trail?.readThrough(n + 1);
      if (stampsRest(mix, hostRead)) {
        if (lanePose === undefined && laneRestNeedsPose(mix)) lanePose = mix.pose() as Values;
        stampLaneRest(mix, lanes as Lanes<I, O>, subject, slot, lanePose);
      }
      continue;
    }
    const head = live ? (changed ? mix.chain(subject) : (heads[n] as Subject<unknown>)) : null;
    if (changed && head !== null) lanes?.general(head.slot);
    // A general-path patch can change the lanes while it runs.
    if (lanes !== null && lanes.queued > 0) lanes.pulls.flush(lanes);
    const folded = mix.foldWith(subject, scratch, head, laned, false);
    const pose = (mix.bounded.length === 0 ? folded : mix.clamp(folded as Values)) as Values;
    // Before the pose is kept: a column that cannot hold its value throws, and the host never has it.
    if (staging === undefined) {
      for (const c of columns) writeValue(c, pose[c.key], n);
    } else {
      // A failing row must leave the completed prefix intact when the host's columns alias.
      const row = staged === undefined ? 0 : n;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c] as Column;
        writeValue(col, pose[col.key], row, staging[c]);
      }
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c] as Column;
        const saved = staging[c] as Float64Array;
        const from = row * col.axes;
        const into = n * col.axes;
        for (let a = 0; a < col.axes; a++) col.out[into + a] = saved[from + a] as number;
      }
    }
    batch.read = n + 1;
    trail?.readThrough(n + 1);
    if (!inside) {
      if (keeps) {
        mix.probes ??= new Probes(mix.names, mix.channels);
        const order = ++mix.sampleOrder;
        const from = overlapping ? pose : null;
        mix.probes.notePulled(head as Subject<unknown>, columns, n, from, mix, order);
      }
    } else if (mix.moving) outdate(mix, head);
    if (stampsRest(mix, hostRead)) stampRest(mix, subject, pose as O);
    if (!live && !mix.projecting) readEarly(mix, subject);
  }
}

/**
 * Whether a pull keeps each row's rest state, asked at every row: a callback's `atRest` can begin
 * them. Only a host read delivers poses to stamp, whichever path serves the row.
 */
function stampsRest<I, O>(mix: Mixer<I, O>, hostRead: boolean): boolean {
  return hostRead && mix.restStamps !== null;
}

/** Records the same rest state as the complete pose, without folding a laned subject again. */
function stampLaneRest<I, O>(
  mix: Mixer<I, O>,
  lanes: Lanes<I, O>,
  subject: I,
  slot: number,
  pose: Values | undefined,
): void {
  if (pose === undefined) stampRested(mix, subject, lanes.rests(slot));
  else {
    lanes.copy(slot, pose);
    stampRest(mix, subject, mix.clamp(pose) as O);
  }
}

/** Forgets the array `pull` last read, whose heads a seek has made stale. */
export function unpull<I, O>(mix: Mixer<I, O>): void {
  mix.pullTrail?.clear();
  mix.pullAt = mix.prevPullAt = Number.NaN;
  mix.probes?.clear();
  mix.pulled = [];
  mix.pulling = [];
  mix.pulledHeads = [];
  mix.pulledSlots = new Int32Array(0);
  mix.pulledVersion = Number.NaN;
  mix.pulledRelinks = -1;
}
