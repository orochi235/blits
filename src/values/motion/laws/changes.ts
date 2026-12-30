import { madeBy } from '../../../engine/history/then.js';
import { reading } from '../../../engine/mix/signals/reading.js';
import { absent } from '../../../engine/subject/numbers.js';
import { Loans } from '../../../nest.js';
import { type Motions, RunField } from '../motions.js';
import {
  afterRelease,
  beginRelease,
  chainThen,
  type Due,
  dueBy,
  endRelease,
  insertStretch,
  land,
  playingIn,
  releaseCutoff,
  releaseOrder,
  releasing,
  retimedOf,
  stretchOrder,
} from './chain.js';
import {
  type Change,
  madeOnClock,
  numbers,
  RunFlag,
  type Segment,
  sameClock,
  stampEvent,
} from './stretch.js';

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
 * pair a call under way, since an easing or callback it runs may read another patch's changes.
 */
const landings = new Loans<Landing>((n) => ({
  x: new Float64Array(Math.max(n, 4)),
  v: new Float64Array(Math.max(n, 4)),
}));

/**
 * Queues a retarget, set or push, untimed at the latest frame, for `subject`'s next read past its time.
 * The queue keeps the changes with a time in time order, ahead of any still waiting for one.
 */
export function change<I>(this: Motions<I>, subject: I, c: Change): void {
  if (c.at !== undefined && Number.isNaN(c.at))
    throw new RangeError('blits: a motion change takes a time that is a number, not NaN');
  const known = this.known(subject);
  const s = known ?? this.openSlot(subject);
  this.check(c.to, this.n);
  this.check(c.x, this.n);
  this.check(c.v, this.n);
  // Brought back only once the change is known good: a refused one leaves it faded out.
  // One voice gives it its time, its stamps and its place on a tape.
  const player = this.changedOn(subject);
  const owner = player?.owner ?? null;
  const id = player?.id ?? -1;
  const back = owner === null ? Number.NaN : owner.revive(id, subject);
  c.made = owner === null ? Number.NaN : owner.now();
  c.seq = owner === null ? Number.NaN : owner.seq();
  const on = owner?.clock();
  if (on !== undefined && !madeOnClock.has(c)) madeOnClock.set(c, on);
  c.early = owner?.early() === true;
  c.ord = ordOf(this, c.seq);
  stampEvent(c);
  if (this.shape.calls) c.asked ??= {};
  const timeless = c.at === undefined;
  if (c.at === undefined) {
    const at = owner === null ? Number.NaN : owner.frame(id, subject);
    if (!Number.isNaN(at)) c.at = at;
    else if (!Number.isNaN(back)) c.at = back;
    else if (c.firstAt === undefined) {
      const first = owner?.firstTime(id, subject);
      if (first !== undefined && !Number.isNaN(first.at)) {
        c.firstAt = first.at;
        c.firstUnclamped = first.unclamped;
      }
    }
  }
  const list = this.pending?.[s];
  if (list === undefined) {
    if (this.pending === null) this.pending = [undefined];
    this.pending[s] = [c];
    this.flag(s, PENDING, true);
  } else if (c.at === undefined) list.push(c);
  else this.queue(list, c, c.at);
  this.listener?.(s);
  reading.moved++;
  const made = sameClock(c, {
    at: c.at,
    firstAt: c.firstAt,
    firstUnclamped: c.firstUnclamped,
    opensRun: known === undefined,
    to: c.to,
    x: c.x,
    v: c.v,
    seq: c.seq,
    ord: c.ord,
  });
  if (c.asked !== undefined) made.asked = c.asked;
  if (c.at === undefined) c.taped ??= made;
  if (timeless && owner?.doze(id, this, subject, c)) {
    c.taped = made;
    c.dozing = true;
    made.sleep = c.sleep;
  }
  owner?.changed(id, this, subject, made);
}

/** Files a change with a time after every one due by then, ahead of those still waiting for one. */
export function queue<I>(this: Motions<I>, list: Change[], c: Change, at: number): void {
  insertByAt(list, c, at);
}

/**
 * Puts `item` into `list`, which is in `at` order, after every item at `at` or before; one with no
 * time stays after it. Answers where it went.
 */
export function insertByAt(list: Change[], item: Change, at: number): number {
  let i = list.length;
  while (i > 0) {
    const last = list[i - 1] as Change;
    const before = last.at;
    if (before !== undefined && releaseOrder(before, last, at, item) <= 0) break;
    i--;
  }
  list.splice(i, 0, item);
  return i;
}

/** The stretch that gives the preview at `t`, including uncommitted due changes. */
export function peekStretch<I>(
  motions: Motions<I>,
  s: number,
  t: number,
  unstamped = true,
): Segment {
  const retimed = reading.retimed;
  if (releasing !== undefined) {
    const subject = motions.numbers.subject(s);
    if (releaseCutoff(motions, subject) !== undefined) {
      const chain = [...(motions.older?.[s] ?? []), motions.latest(s)].map((st) =>
        retimedOf(st, retimed),
      );
      return land(
        motions,
        subject,
        chain,
        dueBy(motions.dueTo(s) ?? [], t, retimed, unstamped),
        0,
        t,
      );
    }
  }
  let seg = retimedOf(motions.playing(s, t), retimed);
  const list = motions.dueTo(s);
  if (list !== undefined) {
    const subject = motions.numbers.subject(s);
    const due = dueBy(list, t, retimed, unstamped);
    let k = 0;
    for (; k < due.length; k++) {
      const { a, change } = due[k] as Due;
      if (stretchOrder(seg, a, change) > 0) break;
      seg = motions.applied(subject, seg, change, a);
    }
    // One landing before the stretch playing at `t` reshapes the run from there on.
    if (k < due.length) {
      const older = motions.older?.[s] ?? [];
      const chain = [...older, motions.latest(s)].map((st) => retimedOf(st, retimed));
      chain.sort((p, q) =>
        p.change === undefined ? -1 : q.change === undefined ? 1 : p.at - q.at,
      );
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
  // Changes no read has stamped yet wait after every one with a time, as in the queue.
  const all = [...own, ...made];
  return [
    ...all
      .filter((c) => c.at !== undefined)
      .sort((a, b) => releaseOrder(a.at as number, a, b.at as number, b)),
    ...all.filter((c) => c.at === undefined),
  ];
}

/**
 * Takes back every change made after frame `seq` of `clock`: each subject plays from its earliest stretch
 * kept, with the changes made by then queued to be applied again. One made by then in a sleep that
 * ended later waits as it did, and is answered, for its mix to wake again.
 */
export function rewind<I>(
  this: Motions<I>,
  seq: number,
  clock?: object,
): { subject: I; change: Change }[] {
  const asleep: { subject: I; change: Change }[] = [];
  // The store forgets what came after the frame, and what is paged next is from a new future.
  this.paged = null;
  this.unrelease(seq, clock);
  for (let s = 0; s < this.numbers.size; s++) {
    const subject = this.numbers.subject(s);
    if (subject === absent) continue;
    for (const change of this.cut(s, seq, clock)) asleep.push({ subject, change });
  }
  return asleep;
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

/** Takes back subject `s`'s changes made or woken after frame `seq`; answers those left asleep. */
export function cut<I>(
  this: Motions<I>,
  s: number,
  seq: number,
  clock?: object,
): readonly Change[] {
  const older = this.older?.[s];
  const pending = this.pending?.[s];
  const current = this.latest(s);
  const currentChain = older === undefined ? [current] : [...older, current];
  const at = { seq, strict: false, clock };
  const by = (c: Change | undefined): boolean => c === undefined || madeBy(this, c, at);
  const subject = this.numbers.subject(s);
  const kept = chainThen(this, subject, currentChain, by);
  const previous = pending?.filter(by);
  // The tape makes again only what came after the frame, so one written by then stays with the patch.
  const asleep: Change[] = [];
  const sleeps = (c: Change | undefined): void => {
    const slept = c?.slept;
    if (c === undefined || slept === undefined || by(c) || (c.seq as number) > seq) return;
    const { wokeSeq, ...was } = c;
    asleep.push(sameClock(c, { ...was, at: slept.at, dozing: true }));
  };
  for (const seg of currentChain) sleeps(seg.change);
  for (const c of pending ?? []) sleeps(c);
  const edited =
    kept.length !== currentChain.length || kept.some((seg, i) => seg !== currentChain[i]);
  if (edited) {
    const latest =
      kept.pop() ??
      (subject === absent ? current : (this.freshRun(subject, false).stretches[0] as Segment));
    if (older !== undefined || kept.length > 0) {
      this.older ??= [];
      this.older[s] = kept.length > 0 ? kept : undefined;
      this.flag(s, OLDER, kept.length > 0);
    }
    this.write(s, latest);
  }
  if (asleep.length > 0 || (pending !== undefined && previous?.length !== pending.length)) {
    const waiting = previous ?? [];
    asleep.sort((p, q) => (p.seq as number) - (q.seq as number) || (p.ord ?? 0) - (q.ord ?? 0));
    for (const c of asleep) {
      if (c.at === undefined) waiting.push(c);
      else this.queue(waiting, c, c.at);
    }
    this.pending ??= [];
    this.pending[s] = waiting.length > 0 ? waiting : undefined;
    this.flag(s, PENDING, waiting.length > 0);
  }
  return asleep;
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
  const landing = landings.take(this.n);
  const previous = beginRelease(this, subject, change, at);
  try {
    this.evaluateSegment(seg, at, landing.x, landing.v);
    const to = change.to ?? seg.to;
    const next = released(this, subject, change, at, seg.ms, to, landing, remember);
    return formed(this, seg, next, change);
  } finally {
    endRelease(previous);
    landings.give();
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
  // Read before the release, whose callbacks may change the run.
  const seg = motions.space?.form === undefined ? undefined : motions.latest(s);
  const landing = landings.take(n);
  const previous = beginRelease(motions, subject, change, at);
  try {
    motions.evaluateLatest(s, at, landing.x, landing.v);
    const runs = motions.runs;
    const b = motions.base(s);
    const to = change.to ?? numbers(runs, b + RunField.X0 + 2 * n, n);
    const ms = runs[b + RunField.MS] as number;
    const next = released(motions, subject, change, at, ms, to, landing, true);
    return seg === undefined ? next : formed(motions, seg, next, change);
  } finally {
    endRelease(previous);
    landings.give();
  }
}

/** `next`, released by `change` from `seg`, in the form `seg` hands on, unless the host placed it. */
function formed<I>(motions: Motions<I>, seg: Segment, next: Segment, change: Change): Segment {
  const form = change.x === undefined ? motions.formLeft(seg, next.at, next.to) : undefined;
  if (form !== undefined) next.form = form;
  return next;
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
  const prepare = motions.space?.prepare;
  const xs = (prepare === undefined ? change.x : change.x?.slice()) ?? numbers(landing.x, 0, n);
  const given = (prepare === undefined ? change.v : change.v?.slice()) ?? numbers(landing.v, 0, n);
  const stored = prepare === undefined ? xs : xs.slice();
  prepare?.(xs, 0, change.v === undefined ? undefined : given, stored);
  const vs = motions.moving(xs, given);
  const known = subject === absent ? (undefined as I) : subject;
  const put = change.x !== undefined && change.v === undefined;
  // One read of the bounds for both, since a per-subject callback may answer anew each time.
  const asked = change.asked;
  const box = asked?.box ?? motions.shape.bounds?.(xs, known);
  const aimed = motions.aim(xs, vs, to, known, put, box, stored);
  const length = asked?.ms ?? (subject === absent ? ms : (motions.shape.ms?.(known) ?? 0));
  const seg: Segment = { at, ms: length, x0: stored, v0: vs, to: aimed, change };
  const edges = motions.shape.edges?.(xs, known, put, box);
  if (edges !== undefined) seg.edges = edges;
  if (remember && asked !== undefined && box !== undefined) seg.askedBox = box;
  return seg;
}

export function commit<I>(this: Motions<I>, s: number, t: number): void {
  const list = (this.pending as Change[][])[s] as Change[];
  // The first read of a subject no frame had met: those waiting for a time take this one.
  if ((list[list.length - 1] as Change).at === undefined) {
    let i = list.length;
    while (i > 0 && (list[i - 1] as Change).at === undefined) i--;
    const waiting = list.splice(i);
    for (const c of waiting) {
      if (c.dozing === true) {
        list.push(c);
        continue;
      }
      c.at = t;
      if (c.taped !== undefined) c.taped.at = t;
      this.queue(list, c, t);
    }
  }
  const subject = this.numbers.subject(s);
  const cutoff = releaseCutoff(this, subject);
  let start = 0;
  while (start < list.length) {
    const change = list[start] as Change;
    const a = change.at;
    if (a === undefined || a > t || (cutoff !== undefined && afterRelease(a, change, cutoff)))
      break;
    if (change.dozing === true) {
      start++;
      continue;
    }
    const revision = this.revisions[s];
    const currentAt = this.runs[this.base(s) + RunField.AT] as number;
    const cause = this.causes?.[s];
    const older = this.older?.[s];
    const latest =
      older === undefined ||
      a > currentAt ||
      (a === currentAt && (cause === undefined || releaseOrder(currentAt, cause, a, change) <= 0));
    // Released before it leaves the queue, so a callback that throws leaves it waiting.
    const seg = latest
      ? appliedLatest(this, subject, s, change, a)
      : this.applied(subject, playingIn(older, a, change), change, a, true);
    start = 0;
    // A nested sample may have landed an earlier change while the host supplied parameters.
    if (this.revisions[s] !== revision || !list.includes(change)) continue;
    const box = seg.askedBox;
    if (box !== undefined) delete seg.askedBox;
    let inserted: boolean;
    const previous = beginRelease(this, subject, change, a);
    try {
      inserted = this.insert(s, seg);
    } finally {
      endRelease(previous);
    }
    if (!inserted) {
      if (this.revisions[s] !== revision) continue;
      break;
    }
    if (change.asked !== undefined) {
      change.asked.ms = seg.ms;
      if (box !== undefined) change.asked.box = box;
    }
    // Or put a different change ahead of this one.
    const index = list.indexOf(change);
    if (index >= 0) list.splice(index, 1);
  }
  if (list.length === 0) {
    (this.pending as (Change[] | undefined)[])[s] = undefined;
    this.flag(s, PENDING, false);
  }
}

export function insert<I>(this: Motions<I>, s: number, seg: Segment): boolean {
  const list = this.older?.[s];
  const currentAt = this.runs[this.base(s) + RunField.AT] as number;
  const cause = this.causes?.[s];
  const after =
    seg.at > currentAt ||
    (seg.at === currentAt &&
      (cause === undefined ||
        seg.change === undefined ||
        releaseOrder(currentAt, cause, seg.at, seg.change) <= 0));
  // With nothing older kept and no horizon, `advance`'s prune would let the stretch this replaces
  // go straight after. A release that calls the host may have queued a change landing on that one.
  if (
    after &&
    list === undefined &&
    !this.shape.calls &&
    this.alone &&
    reading.horizon === Number.POSITIVE_INFINITY
  ) {
    this.write(s, seg);
    return true;
  }
  const now = this.latest(s);
  if (after && list !== undefined) {
    list.push(now);
    this.write(s, seg);
    return true;
  }
  // Do not replace the run or consume the queued change before every release succeeds.
  const revision = this.revisions[s];
  const chain = [...(list ?? []), now];
  if (
    !insertStretch(
      this,
      this.numbers.subject(s),
      chain,
      seg,
      !this.alone || reading.horizon !== Number.POSITIVE_INFINITY,
      true,
    ) ||
    this.revisions[s] !== revision
  )
    return false;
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
  else this.revisions[s] = (revision ?? 0) + 1;
  return true;
}
