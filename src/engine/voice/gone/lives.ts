import { ordOf } from '../../../values/motion/laws/changes.js';
import {
  type BorrowedVelocity,
  type Change,
  type MotionOwner,
  type Paging,
  type Run,
  RunFlag,
  restoredVersion,
  type Segment,
  sameClock,
  stampPage,
  unstampPage,
} from '../../../values/motion/laws/stretch.js';
import { type Motions, RunField } from '../../../values/motion/motions.js';
import type { Frames } from '../../history/frames.js';
import { type Cut, within } from '../../history/seek/cut.js';
import { Store } from '../../history/seek/store.js';
import { reading } from '../../mix/signals/reading.js';
import { absent } from '../../subject/numbers.js';

const PENDING = RunFlag.PENDING;
const OLDER = RunFlag.OLDER;

/** A run a release kept, with when: `early` where the release came before anything read its frame. */
export type Released<I> = {
  subject: I;
  at: number;
  seq: number;
  early: boolean;
  ord?: number;
  owner: MotionOwner | null;
  clock?: object;
  voice: number;
  loan?: BorrowedVelocity;
} & Run;

type PagedStretch = Segment & { endingOrd?: number; paused?: true };

type Version = NonNullable<Segment['prior']>;
type StretchKey = Pick<Segment, 'at' | 'change'>;

interface PagedVersion {
  readonly root: StretchKey;
  readonly prior: Version;
}

/** Whether two subjects are one, as the patch numbers them: 0 and -0 alike. */
export const sameSubject = (x: unknown, y: unknown): boolean => x === y || Object.is(x, y);

/** Copy the change graph once per record, retaining aliases between pending and released changes. */
function pageChanges(transfer: (from: Change, to: Change) => void) {
  const changes = new WeakMap<Change, Change>();
  const copy = (change: Change): Change => {
    const known = changes.get(change);
    if (known !== undefined) return known;
    const out = { ...change };
    changes.set(change, out);
    transfer(change, out);
    if (change.taped !== undefined) out.taped = copy(change.taped);
    return out;
  };
  return copy;
}

function copyStretch<S extends Segment>(
  segment: S,
  change: (c: Change) => Change,
  transferVersion = false,
): S {
  const copy = <T extends Segment>(s: T): T =>
    s.change === undefined ? { ...s } : { ...s, change: change(s.change) };
  const out = copy(segment);
  let next: Segment = out;
  for (let prior = segment.prior; prior !== undefined; prior = prior.segment.prior) {
    const older = copy(prior.segment);
    next.prior = { ...prior, by: change(prior.by), segment: older };
    if (transferVersion) restoredVersion(prior.order);
    next = older;
  }
  return out;
}

function copyRun(r: Run, transfer: (from: Change, to: Change) => void): Run {
  const change = pageChanges(transfer);
  return {
    flags: r.flags,
    stretches: r.stretches.map((segment) => copyStretch(segment, change, transfer === unstampPage)),
    pending: r.pending?.map(change),
  };
}

/** A loaded run with its change clocks and order restored before anything reads it. */
export const unpageRun = (run: Run): Run => copyRun(run, unstampPage);

/** Whether two stretches are one, released at one time by the same change of one frame and moment. */
const same = (a: StretchKey, b: StretchKey): boolean =>
  a.at === b.at &&
  Object.is(a.change?.seq, b.change?.seq) &&
  Object.is(a.change?.made, b.change?.made) &&
  a.change?.ord === b.change?.ord;

/** Adds paged stretches to their life, interleaving entries pruned from a pause. */
function ahead(segs: readonly PagedStretch[], list: Segment[]): Segment[] {
  const first = (list[0] as Segment).at;
  const older: Segment[] = [];
  const paused: Segment[] = [];
  for (const seg of [...segs].sort(
    (x, y) => Number(x.change !== undefined) - Number(y.change !== undefined) || x.at - y.at,
  )) {
    if (list.some((o) => same(o, seg))) continue;
    if (seg.paused) paused.push(seg);
    else if ((seg.change === undefined || seg.at <= first) && !older.some((o) => same(o, seg)))
      older.push(seg);
  }
  if (older.length === 0 && paused.length === 0) return list;
  const out = [...older, ...list];
  for (const seg of paused) {
    if (out.some((o) => same(o, seg))) continue;
    const seq = seg.change?.seq ?? Number.NEGATIVE_INFINITY;
    const ord = seg.change?.ord ?? 0;
    const at = out.findIndex(
      (o) =>
        o.at > seg.at ||
        (o.at === seg.at &&
          ((o.change?.seq ?? Number.NEGATIVE_INFINITY) > seq ||
            (o.change?.seq === seq && (o.change?.ord ?? 0) > ord))),
    );
    // The current stretch is still in memory and is never replaced by a paged predecessor.
    if (at >= 0) out.splice(at, 0, seg);
  }
  return out;
}

/**
 * Forgets a subject, so a later ask starts it afresh from `from`. Given the mix time `at` and frame
 * `seq`, under history, its run is kept for a rewind before then, until `reach` passes it.
 */
export function release<I>(
  this: Motions<I>,
  subject: I,
  at?: number,
  reach = Number.NEGATIVE_INFINITY,
  seq = Number.NaN,
  early = false,
  frames?: Frames,
  clock?: object,
): void {
  if (at !== undefined) expireReleased(this, reach, frames, clock);
  const first = this.firsts?.get(subject);
  this.firsts?.delete(subject);
  const loan = this.loanFor(subject);
  this.unlend(subject);
  this.paged?.delete(subject);
  const s = this.known(subject);
  if (at !== undefined && (s !== undefined || first !== undefined || loan !== undefined))
    this.released.push({
      subject,
      at,
      seq,
      early,
      ord: ordOf(this, seq),
      owner: this.owner ?? this.pagedBy,
      clock,
      voice: this.ownerId,
      ...(s === undefined
        ? (first ?? { flags: 0, stretches: [], pending: undefined, loan })
        : this.runAt(s)),
    });
  if (s === undefined) {
    if (first !== undefined) this.firstForgotten?.(subject);
    return;
  }
  this.slots.delete(subject);
  this.numbers.release(s);
}

/** A release's stamps are meaningful only on the clock that recorded them. */
function onClock<I>(release: Released<I>, clock: object | undefined): boolean {
  return release.clock === clock;
}

/** Releases that no in-memory read reaches are paged before their runs are forgotten. */
export function expireReleased<I>(
  motions: Motions<I>,
  reach: number,
  frames: Frames | undefined,
  clock: object | undefined,
): boolean {
  if (motions.released.length === 0) return false;
  const out: Released<I>[] = [];
  const kept: Released<I>[] = [];
  let pending = false;
  for (const e of motions.released) {
    if (onClock(e, clock)) {
      if (e.at < reach || frames?.passed(e.seq)) {
        out.push(e);
        continue;
      }
      pending = true;
    }
    kept.push(e);
  }
  if (out.length !== 0) {
    pageReleased(out);
    motions.released = kept;
  }
  return pending;
}

/** Each subject the patch holds a run for, probed or only changed. */
export function* subjectsOf<I>(motions: Motions<I>): Generator<I> {
  for (let s = 0; s < motions.numbers.size; s++) {
    const subject = motions.numbers.subject(s);
    if (subject !== absent) yield subject;
  }
}

/**
 * Pages released runs out, those of one subject released in one frame as one record, in release
 * order: a store keeps one record per subject and frame.
 */
function pageReleased<I>(out: readonly Released<I>[]): void {
  const owners = new Map<MotionOwner, Map<number, Released<I>[]>>();
  for (const e of out) {
    if (e.owner === null) continue;
    let voices = owners.get(e.owner);
    if (voices === undefined) {
      voices = new Map();
      owners.set(e.owner, voices);
    }
    let runs = voices.get(e.voice);
    if (runs === undefined) {
      runs = [];
      voices.set(e.voice, runs);
    }
    runs.push(e);
  }
  for (const [owner, voices] of owners)
    for (const [voice, runs] of voices) pageLives(owner, voice, runs);
}

function pageLives<I>(owner: MotionOwner, voice: number, out: readonly Released<I>[]): void {
  const bySubject: { subject: I; records: Map<number, Paging> }[] = [];
  for (const e of out) {
    let entry = bySubject.find((b) => sameSubject(b.subject, e.subject));
    if (entry === undefined) {
      entry = { subject: e.subject, records: new Map() };
      bySubject.push(entry);
    }
    const run = { ...copyRun(e, stampPage), loan: e.loan, early: e.early, ord: e.ord };
    const r = entry.records.get(e.seq);
    if (r === undefined) entry.records.set(e.seq, { at: e.at, seq: e.seq, data: [run] });
    else (r.data as unknown[]).push(run);
  }
  for (const { subject, records } of bySubject)
    owner.page(
      voice,
      'released',
      subject,
      [...records.values()].sort((x, y) => x.seq - y.seq),
    );
}

/** Pages one voice's releases, leaving another voice's lives on the shared patch. */
export function pageVoiceReleases<I>(motions: Motions<I>, owner: MotionOwner, voice: number): void {
  const runs = motions.released.filter((e) => e.owner === owner && e.voice === voice);
  pageLives(owner, voice, runs);
}

/** Puts back each subject released after frame `seq`, as it stood when released. */
export function unrelease<I>(this: Motions<I>, seq: number, clock?: object): void {
  const after = (e: Released<I>): boolean => onClock(e, clock) && e.seq > seq;
  const back = this.released.filter(after).sort((a, b) => a.seq - b.seq);
  if (back.length === 0) return;
  this.released = this.released.filter((e) => !after(e));
  const done = new Set<I>();
  for (const e of back) {
    if (done.has(e.subject)) continue;
    done.add(e.subject);
    if (e.loan === undefined) this.unpack(e.subject, e);
    else {
      this.release(e.subject);
      this.lend(new Map([[e.subject, e.loan.velocity]]), e.loan.rotations);
    }
  }
}

/** Subject `s`'s run as it stands. */
export function runAt<I>(this: Motions<I>, s: number): Run {
  const older = this.older?.[s];
  const pending = this.pending?.[s];
  return {
    flags: this.runs[this.base(s) + RunField.FLAGS] as number,
    stretches: older === undefined ? [this.latest(s)] : [...older, this.latest(s)],
    pending: pending === undefined ? undefined : [...pending],
  };
}

/** A subject's run as plain data, for a voice leaving memory; undefined where it has none. */
export function pack<I>(this: Motions<I>, subject: I): Run | undefined {
  const s = this.known(subject);
  return s === undefined ? undefined : copyRun(this.runAt(s), stampPage);
}

/** Puts a subject's run back as `pack` or a release left it, replacing any it has now. */
export function unpack<I>(this: Motions<I>, subject: I, run: Run): void {
  const now = this.known(subject);
  if (now !== undefined) {
    this.slots.delete(subject);
    this.numbers.release(now);
  }
  if (this.n < 0) this.size((run.stretches[0] as Segment).x0.length);
  const s = this.take(subject);
  this.runs[this.base(s) + RunField.FLAGS] = run.flags & ~(OLDER | PENDING);
  // Packed stacks keep their authored endpoints, with velocity already in the numeric space.
  const { stretches } = run;
  const latest = stretches[stretches.length - 1] as Segment;
  this.write(s, latest);
  if (stretches.length > 1) {
    if (this.older === null) this.older = [undefined];
    this.older[s] = stretches.slice(0, -1);
    this.flag(s, OLDER, true);
  }
  if (run.pending !== undefined) {
    if (this.pending === null) this.pending = [undefined];
    this.pending[s] = run.pending.map((change) => {
      const { taped, asked } = change;
      const own = sameClock(change, { ...change });
      if (asked !== undefined && Object.isFrozen(asked)) own.asked = { ...asked };
      if (taped !== undefined && Object.isFrozen(taped))
        own.taped = sameClock(taped, { ...taped, asked: own.asked });
      return own;
    });
    this.flag(s, PENDING, true);
  }
}

/** The released runs a history store gave back, for a rewind to before their release. */
export function reclaim<I>(
  this: Motions<I>,
  subject: I,
  at: number,
  seq: number,
  run:
    | (Run & { early?: boolean; ord?: number; loan?: BorrowedVelocity })
    | readonly (Run & { early?: boolean; ord?: number; loan?: BorrowedVelocity })[],
  owner: MotionOwner | null = this.owner ?? this.pagedBy,
  voice: number = this.ownerId,
  clock: object | undefined = owner?.clock(),
): void {
  if (
    this.released.some(
      (e) =>
        e.owner === owner && e.voice === voice && e.seq === seq && sameSubject(e.subject, subject),
    )
  )
    return;
  // A store written before one frame's releases were paged together gives a single run.
  for (const r of Array.isArray(run) ? run : [run])
    this.released.push({
      ...r,
      ...unpageRun(r),
      subject,
      at,
      seq,
      owner,
      clock,
      voice,
      early: r.early === true,
    });
}

/**
 * The run `subject` had in frame `cut`: the one a release after the cut kept, else the one it has
 * now; undefined where it has neither. Its changes after the cut are still on it.
 */
export function runThen<I>(this: Motions<I>, subject: I, cut: Cut): Run | undefined {
  let life: Released<I> | undefined;
  for (const e of this.released)
    if (
      sameSubject(e.subject, subject) &&
      onClock(e, cut.clock) &&
      !within(cut, e.seq, e.early) &&
      (life === undefined || e.seq < life.seq)
    )
      life = e;
  if (life !== undefined) {
    const { loan } = life;
    return loan === undefined
      ? life
      : this.freshRun(subject, false, {
          velocities: new Map([[subject, loan.velocity]]),
          rotations: loan.rotations,
        });
  }
  const s = this.known(subject);
  return s === undefined ? undefined : this.runAt(s);
}

/**
 * Stretches a history store gave back, each by the frame it was in force by: each life of the
 * subject, ended by a release, takes those from its own, ahead of the earliest it still keeps.
 */
export function restretch<I>(
  this: Motions<I>,
  subject: I,
  back: readonly Paging[],
  clock?: object,
  pagedVersions: readonly Paging[] = [],
): void {
  const compare = (x: number | undefined, y: number | undefined) =>
    x === undefined || y === undefined ? 0 : x - y;
  const lives = this.released
    .filter((e) => sameSubject(e.subject, subject) && onClock(e, clock))
    .sort((x, y) => x.seq - y.seq || compare(x.ord, y.ord));
  const loadChange = pageChanges(unstampPage);
  const stretches = back.flatMap((r) =>
    (Array.isArray(r.data) ? (r.data as PagedStretch[]) : [r.data as PagedStretch]).map((seg) => ({
      seq: r.seq,
      seg: copyStretch(seg, loadChange, true),
    })),
  );
  const versions = pagedVersions.flatMap((r) =>
    (Array.isArray(r.data) ? (r.data as PagedVersion[]) : [r.data as PagedVersion]).map((v) => {
      restoredVersion(v.prior.order);
      return {
        seq: r.seq,
        root: {
          ...v.root,
          ...(v.root.change === undefined ? {} : { change: loadChange(v.root.change) }),
        },
        prior: {
          ...v.prior,
          by: loadChange(v.prior.by),
          segment: copyStretch(v.prior.segment, loadChange, true),
        },
      };
    }),
  );
  let from: Released<I> | undefined;
  const after = (seq: number, ord: number | undefined, e: Released<I>) =>
    seq > e.seq || (seq === e.seq && compare(ord, e.ord) > 0);
  const inLife = (seq: number, ord: number | undefined, to: Released<I> | undefined): boolean =>
    (from === undefined || after(seq, ord, from)) && (to === undefined || !after(seq, ord, to));
  const within = (to?: Released<I>) =>
    stretches.filter((r) => inLife(r.seq, r.seg.endingOrd, to)).map(({ seg }) => seg);
  const restored = (list: Segment[], to?: Released<I>): Segment[] => {
    if (versions.length === 0) return list;
    const kept = versions.filter((r) => inLife(r.seq, r.prior.by.ord, to));
    return kept.length === 0 ? list : list.map((root) => withVersions(root, kept));
  };
  for (const e of lives) {
    if (e.stretches.length > 0) e.stretches = restored(ahead(within(e), e.stretches), e);
    from = e;
  }
  const s = this.known(subject);
  if (s === undefined) return;
  const older = this.older?.[s] ?? [];
  const current = this.latest(s);
  const list = restored(ahead(within(), [...older, current]));
  const newest = list.at(-1) as Segment;
  if (newest !== current) {
    this.prior ??= [];
    this.prior[s] = newest.prior;
  }
  if (list.length > 1) {
    this.older ??= [undefined];
    this.older[s] = list.slice(0, -1);
    this.flag(s, OLDER, true);
  }
}

function withVersions(root: Segment, pages: readonly PagedVersion[]): Segment {
  const found = pages.filter((entry) => same(root, entry.root));
  if (found.length === 0) return root;
  const kept: Version[] = [];
  for (let prior = root.prior; prior !== undefined; prior = prior.segment.prior) kept.push(prior);
  for (const { prior } of found) {
    if (
      kept.some(
        (v) =>
          v.order === prior.order &&
          v.by.seq === prior.by.seq &&
          v.by.ord === prior.by.ord &&
          v.by.made === prior.by.made,
      )
    )
      continue;
    kept.push(prior);
  }
  kept.sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
  const out = { ...root };
  let tail = out;
  for (const prior of kept) {
    const segment = { ...prior.segment };
    tail.prior = { ...prior, segment };
    tail = segment;
  }
  delete tail.prior;
  return out;
}

/**
 * The mix time and frame a stretch was in force by, which a store keys it under: when the change
 * that ended it was made, which falls in the same life of the subject.
 */
export function made<I>(this: Motions<I>, c: Change | undefined): { at: number; seq: number } {
  const made = c?.made;
  if (made === undefined || Number.isNaN(made))
    return { at: this.owner?.now() ?? Number.NaN, seq: this.owner?.seq() ?? Number.NaN };
  return { at: made, seq: c?.seq ?? Number.NaN };
}

/**
 * Whether no read reaches the stretch before one starting at `at`, released by `change`: that one
 * is in force by `reading.horizon`, and was made before the earliest frame a read asks for. A
 * voice whose clock stood still has many frames at one voice time, the earlier ones read before it.
 * Where other voices play subject `s`, or left and can be read back, each has to be past it too.
 */
export function outlived<I>(
  motions: Motions<I>,
  s: number,
  at: number,
  change: Change | undefined,
  passage?: (at: number, change: Change | undefined) => boolean,
): boolean {
  if (!(at <= reading.horizon)) return false;
  const made = change?.made;
  // One made at the earliest frame a read asks for came after that frame's read.
  if (
    change !== undefined &&
    made !== undefined &&
    !Number.isNaN(made) &&
    !(made < (motions.madeOn(change)?.since() ?? Number.POSITIVE_INFINITY))
  )
    return false;
  return motions.alone || (passage ?? motions.passage(s))(at, change);
}

/**
 * Stretches started and superseded during a pause no longer show once the superseding frame is
 * outside memory. Keep the stretch that came into the pause for reads at earlier mix times. `on` is the
 * clock `now` and `first` are on, which another mix's changes are not.
 */
export function pausedStretch<I>(
  motions: Motions<I>,
  was: Segment,
  nextAt: number,
  next: Change | undefined,
  now: number,
  first: number,
  on: object | undefined,
): boolean {
  return (
    was.at === nextAt &&
    was.change?.made === now &&
    next?.made === now &&
    (next.seq ?? Number.POSITIVE_INFINITY) < first &&
    (motions.alone || (motions.clockFor(was.change) === on && motions.clockFor(next) === on))
  );
}

/** The mix time and frame older stretch `i` was in force by, which a store keys it under. */
function byFrame<I>(
  motions: Motions<I>,
  s: number,
  list: readonly Segment[],
  i: number,
): { at: number; seq: number; ord?: number } {
  const start = (list[i] as Segment).change;
  const end = list[i + 1]?.change ?? motions.causes?.[s];
  const b = motions.made(end);
  // A stretch is only known after both of its boundaries have been written.
  if (
    start?.seq !== undefined &&
    (start.seq > b.seq || (start.seq === b.seq && (start.ord ?? 0) > (end?.ord ?? 0)))
  )
    return { ...motions.made(start), ord: start.ord };
  return { ...b, ord: end?.ord };
}

/**
 * The last retained link before the first obsolete version, null where even the head is
 * obsolete, or undefined where every version is still readable.
 */
export function retainedBefore<I>(
  motions: Motions<I>,
  prior: Segment['prior'],
  pageFrom?: number,
): Segment['prior'] | null {
  let previous: NonNullable<Segment['prior']> | null = null;
  for (let link = prior; link !== undefined; link = link.segment.prior) {
    if (pageFrom === undefined ? motions.outdated(link.by) : (link.by.made ?? Infinity) < pageFrom)
      return previous;
    previous = link;
  }
  return undefined;
}

/** Prune the current stretch and those older stretches that are staying in memory. */
function pruneVersions<I>(
  motions: Motions<I>,
  s: number,
  list: readonly Segment[] | undefined,
  from: number,
): void {
  const owner = motions.alone ? (motions.owner ?? motions.pagedBy) : null;
  const reach = owner?.versionPageFrom();
  let pages: Map<number, Paging> | undefined;
  let copy: ((change: Change) => Change) | undefined;
  let detach: (Segment | undefined)[] | undefined;
  const length = list?.length ?? 0;
  for (let i = from; i <= length; i++) {
    const stretch = list?.[i];
    const prior = stretch === undefined ? motions.prior?.[s] : stretch.prior;
    if (prior === undefined) continue;
    const last = retainedBefore(motions, prior, reach);
    if (last === undefined) continue;
    if (reach !== undefined) {
      const root = stretch ?? motions.latest(s);
      copy ??= pageChanges(stampPage);
      const key = {
        at: root.at,
        ...(root.change === undefined ? {} : { change: copy(root.change) }),
      };
      for (
        let link = last === null ? prior : last.segment.prior;
        link !== undefined;
        link = link.segment.prior
      ) {
        const { at, seq } = motions.made(link.by);
        const { prior: _prior, ...segment } = link.segment;
        const version: PagedVersion = {
          root: key,
          prior: { ...link, by: copy(link.by), segment: copyStretch(segment, copy) },
        };
        pages ??= new Map();
        const row = pages.get(seq);
        if (row === undefined) pages.set(seq, { at, seq, data: [version] });
        else (row.data as PagedVersion[]).push(version);
      }
      detach ??= [];
      detach.push(last === null ? stretch : last.segment);
    } else if (last !== null) delete last.segment.prior;
    else if (stretch !== undefined) delete stretch.prior;
    else if (motions.prior !== null) motions.prior[s] = undefined;
  }
  if (pages !== undefined && owner !== null) {
    const subject = motions.numbers.subject(s);
    if (subject !== absent) {
      owner.page(motions.ownerId, 'stretch-version', subject, [...pages.values()]);
      for (const stretch of detach ?? []) {
        if (stretch !== undefined) delete stretch.prior;
        else if (motions.prior !== null) motions.prior[s] = undefined;
      }
    }
  }
}

/** Lets go of stretches no read reaches, older than the one in force at `reading.horizon`. */
export function prune<I>(this: Motions<I>, s: number): void {
  // Resolving a delay can read the mix. Take the run's state only after those reads return.
  const passage = this.alone || this.older?.[s] === undefined ? undefined : this.passage(s, true);
  const list = this.older?.[s];
  if (list === undefined) {
    pruneVersions(this, s, list, 0);
    return;
  }
  let n = 0;
  while (
    n < list.length &&
    (n + 1 < list.length
      ? outlived(this, s, (list[n + 1] as Segment).at, (list[n + 1] as Segment).change, passage)
      : outlived(
          this,
          s,
          this.runs[this.base(s) + RunField.AT] as number,
          this.causes?.[s],
          passage,
        ))
  )
    n++;
  const owner = this.owner ?? this.pagedBy;
  const now = owner?.now() ?? Number.NaN;
  const first = owner?.firstFrame(now);
  const paused: number[] = [];
  if (first !== undefined)
    for (let i = n; i < list.length; i++) {
      const next = list[i + 1];
      const nextAt = next?.at ?? (this.runs[this.base(s) + RunField.AT] as number);
      if (
        pausedStretch(
          this,
          list[i] as Segment,
          nextAt,
          next === undefined ? this.causes?.[s] : next.change,
          now,
          first,
          owner?.clock(),
        )
      )
        paused.push(i);
    }
  pruneVersions(this, s, list, n);
  if (n === 0 && paused.length === 0) return;
  const removed = new Set(paused);
  for (const i of paused) {
    if (removed.has(i + 1)) continue;
    const following = list[i + 1];
    const change = following === undefined ? this.causes?.[s] : following.change;
    if (change === undefined || change.pausedBase) continue;
    const base = sameClock(change, { ...change, pausedBase: true as const });
    if (following !== undefined) list[i + 1] = { ...following, change: base };
    else if (this.causes !== null) this.causes[s] = base;
  }
  const subject = this.numbers.subject(s);
  if (owner !== null && subject !== absent) {
    // A store keeps one record per frame, so it holds every stretch in force by that frame, and
    // changes filed in time order can key stretches by frames out of order.
    const records = new Map<number, Paging>();
    const saveChange = pageChanges(stampPage);
    for (let i = 0; i < list.length; i++) {
      if (i >= n && !removed.has(i)) continue;
      const by = byFrame(this, s, list, i);
      const r = records.get(by.seq);
      const seg: PagedStretch = copyStretch(
        { ...(list[i] as Segment), endingOrd: by.ord },
        saveChange,
      );
      if (removed.has(i)) seg.paused = true;
      if (r === undefined) records.set(by.seq, { at: by.at, seq: by.seq, data: [seg] });
      else (r.data as PagedStretch[]).push(seg);
    }
    const before = this.paged?.get(subject);
    if (before !== undefined)
      for (const [seq, r] of records) {
        const was = before.get(seq);
        if (was !== undefined) r.data = [...(was.data as Segment[]), ...(r.data as Segment[])];
      }
    // One still kept, a change still to land, or the frame still playing may yet leave a stretch
    // in force by its frame.
    const open = new Set<number>([this.owner?.seq() ?? Number.NaN]);
    for (let i = n; i < list.length; i++)
      if (!removed.has(i)) open.add(byFrame(this, s, list, i).seq);
    for (const c of this.pending?.[s] ?? []) open.add(c.seq ?? Number.NaN);
    const still = new Map<number, Paging>();
    if (before !== undefined) for (const [seq, r] of before) if (open.has(seq)) still.set(seq, r);
    for (const [seq, r] of records) if (open.has(seq)) still.set(seq, r);
    owner.page(this.ownerId, 'stretch', subject, [...records.values()]);
    if (still.size > 0) {
      this.paged ??= new Store();
      this.paged.set(subject, still);
    } else this.paged?.delete(subject);
  }
  for (let i = paused.length - 1; i >= 0; i--) list.splice(paused[i] as number, 1);
  list.splice(0, n);
  if (list.length === 0) {
    (this.older as (Segment[] | undefined)[])[s] = undefined;
    this.flag(s, OLDER, false);
  }
}
