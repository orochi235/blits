import { reading } from '../../../engine/mix/signals/reading.js';
import { absent } from '../../../engine/subject/numbers.js';
import { type Motions, RunField } from '../motions.js';
import { type Due, dueBy, insertStretch, land, retimedOf, stretchThen } from './chain.js';
import { type Change, numbers, RunFlag, type Segment } from './stretch.js';

const PENDING = RunFlag.PENDING;
const OLDER = RunFlag.OLDER;

/** Per patch, the frame its last change was made in and how many it has made in that frame. */
const ords = new WeakMap<object, { seq: number; n: number }>();

/** The next change or release of this motion in the given frame. */
export function ordOf(motions: object, seq: number): number {
  const m = ords.get(motions);
  if (m === undefined || !Object.is(m.seq, seq)) {
    ords.set(motions, { seq, n: 1 });
    return 0;
  }
  return m.n++;
}

interface Landing {
  x: Float64Array;
  v: Float64Array;
}

/**
 * Where `applied` reads a stretch at the time a change lands, copied out before it returns: one
 * pair per depth, since an easing or callback it runs may read another patch's changes.
 */
const landings: Landing[] = [];
let depth = 0;

/** The pair at the current depth, grown to `n` axes. */
function landingFor(n: number): Landing {
  let l = landings[depth];
  if (l === undefined || l.x.length < n) {
    l = { x: new Float64Array(Math.max(n, 4)), v: new Float64Array(Math.max(n, 4)) };
    landings[depth] = l;
  }
  return l;
}

/**
 * Queues a retarget, set or push, untimed at the latest frame, for `subject`'s next read past its time.
 * The queue keeps the changes with a time in time order, ahead of any still waiting for one.
 */
export function change<I>(this: Motions<I>, subject: I, c: Change): void {
  if (c.at !== undefined && Number.isNaN(c.at))
    throw new RangeError('blits: a motion change takes a time that is a number, not NaN');
  const s = this.slot(subject);
  this.check(c.to, this.n);
  this.check(c.x, this.n);
  this.check(c.v, this.n);
  // Brought back only once the change is known good: a refused one leaves it faded out.
  const back = this.owner === null ? Number.NaN : this.owner.revive(this.ownerId, subject);
  c.made = this.owner === null ? Number.NaN : this.owner.now();
  c.seq = this.owner === null ? Number.NaN : this.owner.seq();
  c.early = this.owner?.early() === true;
  c.ord = ordOf(this, c.seq);
  const timeless = c.at === undefined;
  if (c.at === undefined) {
    const at = this.frame(subject);
    if (!Number.isNaN(at)) c.at = at;
    else if (!Number.isNaN(back)) c.at = back;
    else if (c.firstAt === undefined) {
      const first = this.owner?.firstTime(this.ownerId, subject);
      if (first !== undefined && !Number.isNaN(first)) c.firstAt = first;
    }
  }
  const untimed = timeless && c.at !== undefined;
  const list = this.pending?.[s];
  if (list === undefined) {
    if (this.pending === null) this.pending = [undefined];
    this.pending[s] = [c];
    this.flag(s, PENDING, true);
  } else if (c.at === undefined) list.push(c);
  else this.queue(list, c, c.at);
  this.listener?.(s);
  reading.moved++;
  const made: Change = { at: c.at, firstAt: c.firstAt, to: c.to, x: c.x, v: c.v };
  if (c.at === undefined) c.taped ??= made;
  if (untimed && this.owner?.doze(this.ownerId, this, subject, c)) {
    c.taped = made;
    c.dozing = true;
  }
  this.owner?.changed(this.ownerId, this, subject, made);
}

/** Files a change with a time after every one due by then, ahead of those still waiting for one. */
export function queue<I>(this: Motions<I>, list: Change[], c: Change, at: number): void {
  insertByAt(list, c, at);
}

/**
 * Puts `item` into `list`, which is in `at` order, after every item at `at` or before; one with no
 * time stays after it. Answers where it went.
 */
export function insertByAt<T extends { readonly at?: number | undefined }>(
  list: T[],
  item: T,
  at: number,
): number {
  let i = list.length;
  while (i > 0) {
    const before = (list[i - 1] as T).at;
    if (before !== undefined && before <= at) break;
    i--;
  }
  list.splice(i, 0, item);
  return i;
}

/** Samples the stretch and pending changes for `t` without committing. */
export function peek<I>(
  this: Motions<I>,
  s: number,
  t: number,
  xo: Float64Array,
  vo: Float64Array,
): void {
  this.evaluateSegment(peekStretch(this, s, t), t, xo, vo);
}

/** The stretch that gives the preview at `t`, including uncommitted due changes. */
export function peekStretch<I>(motions: Motions<I>, s: number, t: number): Segment {
  const retimed = reading.retimed;
  let seg = retimedOf(motions.playing(s, t), retimed);
  const list = motions.dueTo(s);
  if (list !== undefined) {
    const subject = motions.numbers.subject(s);
    const due = dueBy(list, t, retimed);
    let k = 0;
    for (; k < due.length && (due[k] as Due).a >= seg.at; k++) {
      const { a, change } = due[k] as Due;
      seg = motions.applied(subject, seg, change, a);
    }
    // One landing before the stretch playing at `t` reshapes the run from there on.
    if (k < due.length) {
      const older = motions.older?.[s] ?? [];
      const chain = [...older, motions.latest(s)].map((st) => retimedOf(st, retimed));
      chain.sort((p, q) => p.at - q.at);
      seg = land(motions, subject, chain, due, k, t);
    }
  }
  return seg;
}

/** Subject `s`'s changes waiting, with those a read ahead's tape made filed among them by time. */
export function dueTo<I>(this: Motions<I>, s: number): readonly Change[] | undefined {
  const own = this.pending?.[s];
  const ahead = reading.ahead?.get(this);
  if (ahead === undefined) return own;
  const subject = this.numbers.subject(s);
  const made = subject === absent ? undefined : (ahead.get(subject) as Change[] | undefined);
  if (made === undefined) return own;
  if (own === undefined) return made;
  // The patch's own were made first, and a stable sort keeps them first at one time; those no
  // read has stamped yet wait after every one with a time, as in the queue.
  const all = [...own, ...made];
  return [
    ...all.filter((c) => c.at !== undefined).sort((a, b) => (a.at as number) - (b.at as number)),
    ...all.filter((c) => c.at === undefined),
  ];
}

/**
 * Takes back every change made after frame `seq`: each subject plays from its earliest stretch
 * kept, with the changes made by then queued to be applied again.
 */
export function rewind<I>(this: Motions<I>, seq: number): void {
  // The store forgets what came after the frame, and what is paged next is from a new future.
  this.paged = null;
  this.unrelease(seq);
  for (let s = 0; s < this.numbers.size; s++)
    if (this.numbers.subject(s) !== absent) this.cut(s, seq);
}

/** Moves a change made in a sleep, waiting or played, to voice ms `at`: its subject stood still till then. */
export function retime<I>(this: Motions<I>, subject: I, c: Change, at: number): void {
  const s = this.known(subject);
  if (s === undefined) return;
  const list = this.pending?.[s];
  const i = list?.indexOf(c) ?? -1;
  c.dozing = false;
  c.at = at;
  if (c.taped !== undefined) c.taped.at = at;
  if (list !== undefined && i >= 0) {
    list.splice(i, 1);
    this.queue(list, c, at);
  } else {
    const now = this.latest(s);
    if (now.change === c) this.write(s, { ...now, at });
    else {
      const old = this.older?.[s]?.find((seg) => seg.change === c);
      if (old === undefined) return;
      old.at = at;
    }
  }
  this.listener?.(s);
  reading.moved++;
}

export function cut<I>(this: Motions<I>, s: number, seq: number): void {
  const older = this.older?.[s];
  const pending = this.pending?.[s];
  const current = this.latest(s);
  const currentChain = older === undefined ? [current] : [...older, current];
  const by = (c: Change | undefined): boolean =>
    c === undefined || c.seq === undefined || !(c.seq > seq);
  const stretches = currentChain.map((seg) => stretchThen(seg, by));
  const first = stretches.findIndex((seg) => by(seg.change));
  let seed = first;
  for (let i = first; i >= 0 && i < stretches.length; i++) {
    const change = (stretches[i] as Segment).change;
    if (!by(change)) break;
    if (change?.pausedBase) seed = i;
  }
  const kept: Change[] = [];
  let cut = first !== 0 || stretches.some((seg, i) => seg !== currentChain[i]);
  for (const c of [...stretches.slice(seed + 1).map((seg) => seg.change), ...(pending ?? [])])
    if (by(c)) {
      if (c !== undefined) kept.push(c);
    } else cut = true;
  if (!cut) return;
  const subject = this.numbers.subject(s);
  const base =
    stretches[seed] ?? (subject === absent ? current : this.freshRun(subject, false).stretches[0]);
  if (older !== undefined) {
    const earlier = seed > first ? stretches.slice(first, seed) : undefined;
    (this.older as (Segment[] | undefined)[])[s] = earlier;
    this.flag(s, OLDER, earlier !== undefined);
  }
  this.write(s, base as Segment);
  // Applied again in the order they take effect; one never stamped waits for the next read.
  const timed = kept
    .filter((c) => c.at !== undefined)
    .sort((a, b) => (a.at as number) - (b.at as number));
  const list = [...timed, ...kept.filter((c) => c.at === undefined)];
  if (list.length === 0) {
    if (pending !== undefined) {
      (this.pending as (Change[] | undefined)[])[s] = undefined;
      this.flag(s, PENDING, false);
    }
    return;
  }
  if (this.pending === null) this.pending = [undefined];
  this.pending[s] = list;
  this.flag(s, PENDING, true);
}

/** The stretch `change` releases from `seg` at `at`, for `subject` or one no longer numbered. */
export function applied<I>(
  this: Motions<I>,
  subject: I | typeof absent,
  seg: Segment,
  change: Change,
  at: number,
  remember = false,
): Segment {
  const landing = landingFor(this.n);
  depth++;
  try {
    this.evaluateSegment(seg, at, landing.x, landing.v);
    return released(this, subject, change, at, seg.ms, change.to ?? seg.to, landing, remember);
  } finally {
    depth--;
  }
}

/** `applied` to the stretch subject `s` plays now, read from its run without building it. */
function appliedLatest<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  s: number,
  change: Change,
  at: number,
): Segment {
  const n = motions.n;
  const landing = landingFor(n);
  depth++;
  try {
    motions.evaluateLatest(s, at, landing.x, landing.v);
    const runs = motions.runs;
    const b = motions.base(s);
    const to = change.to ?? numbers(runs, b + RunField.X0 + 2 * n, n);
    return released(
      motions,
      subject,
      change,
      at,
      runs[b + RunField.MS] as number,
      to,
      landing,
      true,
    );
  } finally {
    depth--;
  }
}

/** The stretch `change` releases at `at` from where `landing` holds the one it lands on. */
function released<I>(
  motions: Motions<I>,
  subject: I | typeof absent,
  change: Change,
  at: number,
  ms: number,
  to: number[],
  landing: Landing,
  remember: boolean,
): Segment {
  const n = motions.n;
  const xs = change.x ?? numbers(landing.x, 0, n);
  const vs = motions.moving(xs, change.v ?? numbers(landing.v, 0, n));
  const known = subject === absent ? (undefined as I) : subject;
  const put = change.x !== undefined && change.v === undefined;
  // One read of the bounds for both, since a per-subject callback may answer anew each time.
  const box = motions.shape.bounds?.(xs, known);
  const aimed = motions.aim(xs, vs, to, known, put, box);
  const length =
    change.releasedLength ?? (subject === absent ? ms : (motions.shape.ms?.(known) ?? 0));
  const seg: Segment = { at, ms: length, x0: xs, v0: vs, to: aimed, change };
  const edges = motions.shape.edges?.(xs, known, put, box);
  if (edges !== undefined) seg.edges = edges;
  if (remember && motions.shape.ms !== undefined) change.releasedLength ??= length;
  return seg;
}

export function commit<I>(this: Motions<I>, s: number, t: number): void {
  const list = (this.pending as Change[][])[s] as Change[];
  // The first read of a subject no frame had met: those waiting for a time take this one.
  if ((list[list.length - 1] as Change).at === undefined) {
    let i = list.length;
    while (i > 0 && (list[i - 1] as Change).at === undefined) i--;
    for (const c of list.splice(i)) {
      c.at = t;
      if (c.taped !== undefined) c.taped.at = t;
      this.queue(list, c, t);
    }
  }
  const subject = this.numbers.subject(s);
  while (list.length > 0) {
    const change = list[0] as Change;
    const a = change.at as number;
    if (a > t || change.dozing === true) break;
    const latest =
      this.older?.[s] === undefined || a >= (this.runs[this.base(s) + RunField.AT] as number);
    // Released before it leaves the queue, so a callback that throws leaves it waiting.
    const seg = latest
      ? appliedLatest(this, subject, s, change, a)
      : this.applied(subject, this.playing(s, a), change, a, true);
    this.insert(s, seg);
    // A release callback may have put a different change ahead of this one.
    const index = list.indexOf(change);
    if (index >= 0) list.splice(index, 1);
  }
  if (list.length === 0) {
    (this.pending as (Change[] | undefined)[])[s] = undefined;
    this.flag(s, PENDING, false);
  }
}

export function insert<I>(this: Motions<I>, s: number, seg: Segment): void {
  const list = this.older?.[s];
  const after = seg.at >= (this.runs[this.base(s) + RunField.AT] as number);
  // With nothing older kept and no horizon, `advance`'s prune would let the stretch this replaces
  // go straight after.
  if (after && list === undefined && reading.horizon === Number.POSITIVE_INFINITY) {
    this.write(s, seg);
    return;
  }
  const now = this.latest(s);
  if (after && list !== undefined) {
    list.push(now);
    this.write(s, seg);
    return;
  }
  // Do not replace the run or consume the queued change before every release succeeds.
  const chain = [...(list ?? []), now];
  insertStretch(
    this,
    this.numbers.subject(s),
    chain,
    seg,
    reading.horizon !== Number.POSITIVE_INFINITY,
  );
  const last = chain.pop() as Segment;
  if (chain.length > 0) {
    this.older ??= [];
    this.older[s] = chain;
    if (list === undefined) this.flag(s, OLDER, true);
  } else if (list !== undefined) {
    (this.older as (Segment[] | undefined)[])[s] = undefined;
    this.flag(s, OLDER, false);
  }
  if (last !== now) this.write(s, last);
}
