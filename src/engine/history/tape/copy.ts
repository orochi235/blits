import { recount } from '../../fold/roles/roster.js';
import { copyRead, readTime } from '../../fold/weigh.js';
import { copySample } from '../../mix/debug/clone.js';
import { Mixer } from '../../mix/mixer.js';
import { ownBlends } from '../../mix/signals/blend.js';
import { copyBound } from '../../mix/signals/bound.js';
import { standsFor } from '../../mix/signals/signals.js';
import type { Subject } from '../../subject/subject.js';
import { rewire } from '../../time/owner.js';
import { pin } from '../../time/place.js';
import { trackBounds } from '../../time/span-staggers.js';
import { trackEndFit } from '../../time/spans.js';
import { copyStart } from '../../time/started.js';
import { carryProjectedWakes } from '../../time/transport/doze.js';
import { copyJoin } from '../../time/transport/joined.js';
import type { Transport } from '../../time/transport/transport.js';
import { slotOf } from '../../voice/records/chain.js';
import type { Share } from '../../voice/records/everyone.js';
import { originate } from '../../voice/records/held.js';
import { isRested } from '../../voice/records/record.js';
import { unreached } from '../../voice/records/unreached.js';
import { type Asked, previewAnswers } from '../../voice/stagger/asked.js';
import { reservedDelay } from '../../voice/stagger/delay.js';
import type { Voice } from '../../voice/voice.js';
import { copyHeld, unread } from '../history.js';
import type { Cut } from '../seek/cut.js';
import { Masked } from '../seek/masked.js';
import { Along, type Stand, Store } from '../seek/store.js';
import type { BandView } from './outstanding.js';
import { placeOn, queuedOn } from './stagger-branches.js';

/**
 * A projection's empty copy of `mix`, on the projection's own transport `on`. It joins in the mix's
 * own slot, so the copies there are placed in the order their mixes are, whatever dropped between them.
 * A mix off its transport is copied as it was on it, and with `stopped` as it stands off it.
 */
export function copyMix<I, O>(
  mix: Mixer<I, O>,
  on: Transport,
  name = mix.opts.name,
  stopped = false,
): Mixer<I, O> {
  on.slots = mix.slot;
  const copy = new Mixer<I, O>(
    mix.kit,
    {
      ...mix.opts,
      reduce: mix.reductionInRead ?? mix.opts.reduce,
      name,
      history: undefined,
      lanes: false,
      grid: undefined,
      transport: on,
    },
    null,
  );
  standIn(mix, copy, stopped);
  return copy;
}

/** Gives a projection's copy of `mix` what it takes of the mix before anything is copied into it. */
function standIn<I, O>(mix: Mixer<I, O>, copy: Mixer<I, O>, stopped: boolean): void {
  standsFor(copy, mix);
  copyJoin(mix, copy);
  copy.projecting = true;
  copy.playedMotions = mix.playedMotions;
  copy.playedBy = mix.playedBy ?? mix.owner;
  copy.unmoved = mix.unmoved;
  copy.owesFit = mix.owesFit;
  copy.gained = mix.gained;
  if (copy.lanes !== null) copy.lanes.gain = mix.gained;
  copy.holdsQuiet = mix.holdsQuiet;
  copy.share = mix.share;
  copy.places = mix.places;
  copy.grids = (mix.dropped && !stopped ? mix.returnGrids : mix.grids)?.copy() ?? null;
}

/**
 * A mix's copy for a read ahead: its voices as they stand, each subject carried from the live one,
 * or from the copy at the known event before.
 */
export function copyAhead<I, O>(
  mix: Mixer<I, O>,
  c: Mixer<I, O>,
  pins = true,
  current = false,
  bands?: BandView,
): void {
  const cued = mix.cued.filter((v) => v.state !== 'done');
  copyVoices(
    mix,
    c,
    cued,
    (v) => {
      const link = linkOf(mix, v, c);
      const store = new Along<I, Subject<unknown>>(
        link.line as Store<I, Stand<Subject<unknown>>>,
        link.at,
        (subject, before, known) => carry(link, subject, c, copy, before, known, current, bands),
      );
      const copy: Voice<I, O> = v.copy(store);
      join(link, copy);
      // A live fade can take its record out before a retained projection first reads it.
      if (!mix.projecting && copy.parts !== null)
        for (const subject of copy.parts.keys()) store.get(subject);
      if (mix.leapt?.has(v)) {
        c.leapt ??= new Set();
        c.leapt.add(copy);
      }
      return copy;
    },
    pins,
    undefined,
    current,
    true,
  );
  c.lastPoses = new Masked(mix.lastPoses);
  c.waking = mix.waking;
  c.stirred = mix.stirred;
  if (mix.projecting) carryProjectedWakes(mix, c);
  c.rolesAhead = (subject) =>
    bands === undefined ? mix.chains.get(subject)?.roles : bands.role(mix, subject);
  recount(c);
  if (mix.gone.length > 0 || mix.departed.all.size > 0 || cued.length !== mix.cued.length)
    takeLeft(mix, c);
}

/** Gives a copy the voices that have left its mix, which an anchor can still name, held by its copies of their owners. */
function takeLeft<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>): void {
  const byId = new Map(c.cued.map((v) => [v.id, v]));
  for (const list of [mix.gone, mix.cued])
    for (const v of list) {
      if (v.state !== 'done') continue;
      const owner = v.owner === null ? undefined : byId.get(v.owner.id);
      const copy = v.copy(new Masked(v.subjects));
      copy.owner = owner ?? v.owner;
      copy.keyed = null;
      c.gone.push(copy);
    }
  ownBlends(c.gone);
  c.departed.copyFrom(mix.departed, (id) => byId.get(id) as Voice<unknown, unknown> | undefined);
}

/**
 * A copy for the read ahead `c` of a voice a seek parked, for `c` to cue as the live mix will. It
 * holds no record yet, as the parked voice has none, and answers `stagger` from that one's journal.
 */
export function copyParked<I, O>(
  mix: Mixer<I, O>,
  c: Mixer<I, O>,
  parked: Voice<I, O>,
): Voice<I, O> {
  const link = linkOf(mix, parked, c);
  const copy: Voice<I, O> = parked.copy(
    new Along<I, Subject<unknown>>(
      link.line as Store<I, Stand<Subject<unknown>>>,
      link.at,
      () => undefined,
    ),
  );
  join(link, copy);
  // No live frame has sampled its bound: the cue is yet to play again there.
  ownCopy(c, parked, copy, false);
  return copy;
}

/**
 * Fills a projection's copy with a copy of each of `voices` that `each` makes, given the starts
 * pinned to host time where `pins` says, and links the copies' blends and owners among themselves.
 */
export function copyVoices<I, O>(
  mix: Mixer<I, O>,
  c: Mixer<I, O>,
  voices: readonly Voice<I, O>[],
  each: (v: Voice<I, O>) => Voice<I, O>,
  pins: boolean,
  cut?: Cut,
  current = false,
  ahead = false,
): void {
  mirror(mix, c);
  c.cued = voices.map((v) => {
    const copy = each(v);
    ownCopy(c, v, copy, current);
    const at = pins ? mix.pins?.get(v) : undefined;
    if (at !== undefined) pin(c, copy, at);
    return copy;
  });
  ownBlends(c.cued, current || ahead ? { live: mix, copy: c.frame, reuse: current } : undefined);
  rewire(c.cued, cut);
}

/**
 * Gives `copy`, a projection `c`'s copy of `v`, what it keeps of its own apart from `v`: its spatial
 * bound, read against `c`'s frame and places, and the start `v` recorded. With `current`, the bound
 * carries the ball the live frame sampled. Every copy a projection makes of a voice, whether there
 * as the projection is made or cued again as it replays, takes it here.
 */
export function ownCopy<I, O>(
  c: Mixer<I, O>,
  v: Voice<I, O>,
  copy: Voice<I, O>,
  current: boolean,
): void {
  if (v.bound !== null) copy.bound = copyBound(c, copy, v.bound, current);
  copyStart(v, copy);
  trackBounds(c, copy);
  if (copy.outSet) trackEndFit(c, copy);
}

/** Gives a projection's copy what it reads of the live mix as it is, before its voices are copied. */
export function mirror<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>): void {
  c.lastPoses = mix.lastPoses;
  c.sampleOrder = mix.sampleOrder;
  c.wantsPose = mix.wantsPose;
  c.poseHost = mix.poseHost;
  c.movedTo = mix.movedTo;
  c.moveOwed = mix.moveOwed;
  c.reducedNow = c.backward ? mix.reduced : mix.reducedNow;
  c.reducedFrames = mix.reducedFrames?.slice() ?? null;
}

/** A voice's record of a subject, the one it shares among those it does not reach included. */
export function recordOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
): Subject<unknown> | undefined {
  // A voice sharing one record has that for every subject a chain has asked it about, pointed at
  // the subject for the caller to copy from.
  if (voice.sharing) {
    const slot = slotOf(mix, subject);
    const share = mix.share as Share;
    if (!share.sighted(voice, slot)) return undefined;
    const all = { ...(voice.everyone as Subject<unknown>) };
    share.open(voice, all, slot);
    all.weight = share.weightAt(voice, slot);
    return all;
  }
  return standing(mix, voice, subject, voice.subjects.get(subject) as Subject<unknown> | undefined);
}

/** As `recordOf`, for a voice sharing no record whose store holds `held` for `subject`. */
function standing<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | undefined,
): Subject<unknown> | undefined {
  if (held !== undefined || voice.unreachedBits === null) return held;
  return unreached(voice, slotOf(mix, subject)) ? (voice.unreached as Subject<unknown>) : undefined;
}

/**
 * Where a read ahead's copy of a voice came from, and how it stood when it was made. It answers the
 * copy's `stagger` for a subject as the live voice will on replay, else from its record, so a
 * subject the copy meets afresh, as after a drop on the way, starts where the live mix meets it,
 * not from `stagger` asked again.
 */
class Link implements Asked<unknown> {
  /** The link of `voice`, where it is itself a copy at the stop before. */
  readonly up: Link | undefined;
  /** The voice in the live mix the copies descend from. */
  readonly live: Voice<unknown, unknown>;
  private readonly liveTransport: Mixer<unknown, unknown>['transport'];
  private readonly preview: Asked<unknown> | undefined;
  /** The copy's `made` as it was made. */
  made = 0;
  restEpoch = 0;
  /** Whether the copy has taken a record from `voice`. */
  filled = false;
  /** The store the copies descending from one live voice share, and this copy's place along it. */
  readonly line: Store<unknown, Stand<Subject<unknown>>>;
  readonly at: number;

  constructor(
    readonly mix: Mixer<unknown, unknown>,
    readonly voice: Voice<unknown, unknown>,
    readonly copy: Mixer<unknown, unknown>,
  ) {
    this.up = links.get(voice);
    this.live = this.up?.live ?? voice;
    this.liveTransport = this.up?.liveTransport ?? mix.transport;
    this.preview = this.up?.preview ?? previewAnswers(this.live);
    this.line = this.up?.line ?? new Store();
    this.at = this.up === undefined ? 0 : this.up.at + 1;
  }

  delay(subject: unknown): number | undefined {
    const live = this.live;
    const h = live.subjects.get(subject) as Subject<unknown> | undefined;
    // A copy meets afresh a subject the live voice holds only once it has left on the way.
    const { branch } = this.copy.transport;
    const next =
      live.staggers === null
        ? undefined
        : live.staggers.next(
            subject,
            h?.reaches === true,
            placeOn(this.copy.transport),
            branch === undefined
              ? undefined
              : queuedOn(live.staggers, subject, branch, this.mix.slot, live.id),
          );
    if (next !== undefined) return next;
    if (h?.reaches) return h.delay;
    return (
      reservedDelay(this.liveTransport, live, subject) ??
      this.preview?.delay(subject) ??
      live.asked?.delay(subject)
    );
  }

  reaches(subject: unknown): boolean | undefined {
    return this.preview?.reaches(subject) ?? this.live.asked?.reaches(subject);
  }
}

/** Each read ahead copy's link, by the copy. */
const links = new WeakMap<object, Link>();

function linkOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, copy: Mixer<I, O>): Link {
  return new Link(
    mix as unknown as Mixer<unknown, unknown>,
    voice as Voice<unknown, unknown>,
    copy as unknown as Mixer<unknown, unknown>,
  );
}

/** Has `copy` ask through `link`, and the copies made from it at later stops find it. */
function join<I, O>(link: Link, copy: Voice<I, O>): void {
  link.made = copy.made;
  link.restEpoch = copy.restEpoch;
  links.set(copy, link);
  copy.asked = link as Asked<I>;
}

/**
 * Whether a read ahead's copy of a voice holds a record only where the copy it was made from does:
 * it has met no subject, taken no record, shares none, and reaches none it was asked about.
 */
function empty(voice: Voice<unknown, unknown>, link: Link): boolean {
  return (
    voice.made === link.made &&
    !link.filled &&
    voice.unreached === null &&
    voice.unreachedBits === null
  );
}

/**
 * Whether a subject's record on a read ahead's copy at a stop can go on to the copy at the next
 * stop as it is: each stop reads a subject once, before the next carries it on, and nothing reads
 * the record there again. Not one a voice shares among subjects, or one the live mix holds.
 */
function handable<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>, h: Subject<unknown>): boolean {
  return mix.projecting && h.reaches && !voice.sharing && h !== voice.unreached && h.roles === null;
}

/** A record handed on as `copyHeld` would copy it, its place in the stop's chain let go. */
function handOn(h: Subject<unknown>): Subject<unknown> {
  h.restored = null;
  return unread(h);
}

/**
 * A projection ahead starts each subject from where the live mix holds it, its `since` worked out
 * again where it was still ahead, since the copy's clock may have moved it. Where `known`, `before`
 * is what the store of the voice copied from holds.
 */
function carry<I, O>(
  link: Link,
  subject: I,
  c: Mixer<I, O>,
  copy: Voice<I, O>,
  before: Subject<unknown> | undefined,
  known: boolean,
  current: boolean,
  bands?: BandView,
): Subject<unknown> | undefined {
  const mix = link.mix as unknown as Mixer<I, O>;
  const voice = link.voice as unknown as Voice<I, O>;
  // Faded out on the way, before the copy first asked for it: the record left with it.
  if (copy.parted?.has(subject)) return undefined;
  let live: Subject<unknown> | undefined;
  if (known && !voice.sharing) live = standing(mix, voice, subject, before);
  else {
    // A voice starting many stops on would otherwise ask every copy before it, one by one. Where
    // the first copy that may hold one has none, each copy after it has none, dropped or not.
    let from = link;
    while (from.up !== undefined && empty(from.voice, from.up)) from = from.up;
    if (from !== link && recordOf(from.mix, from.voice, subject as unknown) === undefined)
      return undefined;
    live = recordOf(mix, voice, subject);
  }
  if (
    live === undefined ||
    (!live.reaches && voice.parted?.has(subject) === true && copy.parts?.has(subject) === true)
  )
    return undefined;
  const probed = readTime(mix, voice, live, subject, c.sampled);
  const h =
    !current && handable(mix, voice, live)
      ? handOn(live)
      : copyHeld(voice, live, false, bands?.voice(live));
  copyRead(mix, voice, subject, live, h);
  if (isRested(h)) {
    if (copy.restEpoch !== link.restEpoch) {
      h.restedAt = Number.NaN;
      h.restedSeq = Number.POSITIVE_INFINITY;
    } else if (copy.out?.rest) {
      // The copy already inherited the count. Keep the record so its rise clears this flag.
      copy.restedRecords ??= new Set();
      copy.restedRecords.add(h);
    }
  }
  if (voice.sharing) h.probed = probed;
  if (
    current &&
    probed === live.probed &&
    probed === mix.sampled &&
    probed === c.sampled &&
    live.delta !== null
  ) {
    h.probed = probed;
    // A keys voice's delta holds its scratch, which another subject's read may have written over
    // since: read again then, from the stops.
    h.delta =
      voice.scratch.length > 0 && voice.holder !== live
        ? null
        : (copySample(live.delta) as typeof live.delta);
    h.deltaWeight = live.deltaWeight;
    h.steppedFrom = live.steppedFrom;
    h.steppedFromAt = live.steppedFromAt;
    h.steppedFromSeq = live.steppedFromSeq;
    h.phase = live.phase;
    h.seeks = live.seeks;
  }
  if (
    voice.holding === null &&
    voice.patch.step === undefined &&
    probed < c.sampled &&
    probed > h.stepped
  )
    h.stepped = probed;
  if (h.reaches && !(h.since <= mix.sampled)) {
    const since = h.since;
    originate(c, copy, h);
    if (h.stepped === since || h.stepped > h.since) h.stepped = h.since;
  }
  h.from = h.stepped;
  link.filled = true;
  return h;
}
