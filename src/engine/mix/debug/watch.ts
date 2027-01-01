import { release } from '../../../shared.js';
import type { MixOptions, Registry, Watched } from '../../../types.js';
import { axesOf } from '../../fold/channels.js';
import { isVec } from '../../fold/vec/vec.js';
import { reachOf } from '../../history/seek/entry.js';
import { inspectPreparedPage } from '../../history/tape/inspect-page.js';
import { projectAll } from '../../history/tape/project.js';
import { marksWithin } from '../../marks/within.js';
import { canSetHostGrid } from '../../time/grid-set.js';
import { throwLater } from '../../time/transport/ticker.js';
import type { Mixer } from '../mixer.js';
import { readingEach, refuseInAnyRead } from '../refuse.js';
import { cueArea } from '../signals/bound.js';
import { wasReadEarly } from './early-reads.js';
import { hold } from './hold.js';
import { ctlOf, recentReads, tap, untap } from './tap.js';

type Change = Parameters<Parameters<Registry['on']>[0]>[0];
type Any = Mixer<unknown, unknown>;

/** The registry as every copy keeps it: its shape is protocol 1, which the key names. */
interface Shared extends Registry {
  readonly refs: Map<number, WeakRef<object>>;
  readonly entries_: WeakMap<object, Watched>;
  readonly fns: Set<(change: Change) => void>;
  readonly gone: FinalizationRegistry<number>;
  readonly labels: WeakMap<object, string>;
  next: number;
  counted: number;
  dispatch?: { backlog: Change[]; telling: boolean };
  notify?: (change: Change) => void;
  /** The transports whose history the registry's default gave; none from a copy older than this one. */
  gave?: WeakSet<object>;
}

const KEY = Symbol.for('@msb235/blits/watch/1');
const slot = globalThis as unknown as Record<symbol, Shared | undefined>;

/**
 * The registry a debugger reads to find every mix made on the page. It is shared by every copy of
 * blits loaded. See `Registry`.
 *
 * @category mix
 */
export function watched(): Registry {
  return registry();
}

/** Builds the same disposable projection for both the pose and its sample time. */
function inspect(mix: Any, at: number, sampled: (time: number) => void = () => {}) {
  const stopped = mix.dropped && at === mix.now;
  const live = !stopped && at === mix.now;
  const project = (source: Any['transport'], originals?: ReadonlyMap<Any, Any>) =>
    projectAll(
      source,
      at,
      stopped ? mix : undefined,
      originals,
      undefined,
      live ? 'engine' : undefined,
      (copies) => sampled(copies.get(mix)?.sampled ?? NaN),
    );
  if (stopped) return project(mix.clock);
  return (live ? null : inspectPreparedPage(mix, at, project)) ?? project(mix.transport);
}

function registry(): Shared {
  const prior = slot[KEY];
  if (prior !== undefined) return adopt(prior);
  const refs = new Map<number, WeakRef<object>>();
  const fns = new Set<(change: Change) => void>();
  const entries_ = new WeakMap<object, Watched>();
  let history: Registry['history'];
  const r: Shared = {
    refs,
    entries_,
    fns,
    labels: new WeakMap(),
    next: 1,
    counted: 0,
    get history() {
      return history;
    },
    set history(value) {
      if (value?.store !== undefined)
        throw new Error(
          'blits: a history store belongs to one clock; set it on its mix or transport',
        );
      history = value;
    },
    gone: new FinalizationRegistry((id) => {
      refs.delete(id);
      tell(r, { kind: 'gone', id });
    }),
    entries() {
      const out: Watched[] = [];
      for (const ref of refs.values()) {
        const mix = ref.deref();
        const entry = mix === undefined ? undefined : entries_.get(mix);
        if (entry !== undefined) out.push(entry);
      }
      return out;
    },
    on(fn) {
      return adopt(r).on(fn);
    },
  };
  slot[KEY] = r;
  return adopt(r);
}

type Listener = (change: Change) => void;

/** Routes direct deliveries from older copies through the same queue as current notifications. */
function adopt(r: Shared): Shared {
  if (r.notify !== undefined) return r;
  const fns = r.fns;
  r.dispatch ??= { backlog: [], telling: false };
  const dispatch = r.dispatch;
  const wrapped = new Map<Listener, Listener>();
  const callbacks = new WeakMap<Listener, Listener>();
  const recipients = new WeakMap<Change, Listener[]>();
  const seen = new WeakSet<Change>();
  // Intermediate releases write directly to the shared queue.
  const backlog = dispatch.backlog;
  const push = backlog.push.bind(backlog);
  backlog.push = (...changes) => {
    for (const change of changes) recipients.set(change, [...fns]);
    return push(...changes);
  };
  let delivering = false;
  const deliver = (change: Change) => {
    delivering = true;
    seen.add(change);
    try {
      for (const sub of recipients.get(change) ?? fns) {
        if (!fns.has(sub)) continue;
        try {
          (callbacks.get(sub) ?? sub)(change);
        } catch (err) {
          throwLater(err);
        }
      }
    } finally {
      recipients.delete(change);
      delivering = false;
    }
  };
  const enqueue = (change: Change) => {
    if (seen.has(change) || recipients.has(change)) return;
    recipients.set(change, [...fns]);
    push(change);
    if (dispatch.telling) return;
    dispatch.telling = true;
    try {
      for (let next = dispatch.backlog.shift(); next !== undefined; next = dispatch.backlog.shift())
        deliver(next);
    } finally {
      dispatch.telling = false;
    }
  };
  const wrap = (fn: Listener) => {
    const sub = (change: Change) => {
      if (seen.has(change)) return;
      // An intermediate copy already owns the drain when it calls us for its next event.
      if (dispatch.telling && !delivering) {
        if (!recipients.has(change)) recipients.set(change, [...fns]);
        deliver(change);
      } else enqueue(change);
    };
    callbacks.set(sub, fn);
    fns.add(sub);
    return sub;
  };
  for (const fn of [...fns]) {
    fns.delete(fn);
    wrapped.set(fn, wrap(fn));
  }
  const remove = fns.delete.bind(fns);
  // Stops already handed out by the old registry still delete their original functions.
  fns.delete = (fn) => {
    const sub = wrapped.get(fn);
    if (sub === undefined) return remove(fn);
    wrapped.delete(fn);
    return remove(sub);
  };
  r.on = (fn) => {
    const sub = wrap(fn);
    return () => {
      fns.delete(sub);
    };
  };
  r.notify = enqueue;
  return r;
}

function tell(shared: Shared, change: Change): void {
  shared.notify?.(change);
}

/**
 * The history a mix or transport made with `opts` keeps: its own, or with none named and no
 * transport, the registry's default. Reads the registry only where one was made.
 */
export function historyFor(opts: {
  history?: MixOptions['history'];
  transport?: unknown;
  listed?: boolean;
}): {
  history: MixOptions['history'];
  added: boolean;
} {
  const fallback = opts.listed === false ? undefined : slot[KEY]?.history;
  if (opts.history !== undefined || opts.transport !== undefined || fallback === undefined)
    return { history: opts.history, added: false };
  // A registry from an older copy can still have a plain history field containing a store.
  if (fallback.store === undefined) return { history: fallback, added: true };
  const { store: _, ...history } = fallback;
  return { history, added: true };
}

/** Marks a transport whose history the registry's default gave. */
export function gave(transport: object): void {
  const r = registry();
  r.gave ??= new WeakSet();
  r.gave.add(transport);
}

function orphanedHold(t: Any['transport'], r: Shared, except?: Any) {
  const held = ctlOf(t).held;
  return held !== null &&
    !t.members.some((m) => m !== except && r.refs.has(r.entries_.get(m)?.id ?? -1))
    ? held
    : null;
}

// Keep this registry separate from the shared protocol's numeric gone notification.
const collected = new FinalizationRegistry<WeakRef<Any['transport']>>((ref) => {
  const t = ref.deref();
  if (t === undefined) return;
  try {
    orphanedHold(t, registry())?.free();
  } catch (error) {
    throwLater(error);
  }
});

/** Lists a mix the host made, under an entry this copy builds. */
export function register(mix: Any): void {
  const r = registry();
  const id = r.next++;
  const transport = mix.transport;
  // Once closed, nothing would take back a watcher or a hold made through an entry kept since.
  const open = () => {
    if (!r.refs.has(id))
      throw new Error('blits: that mix is closed, so it cannot be watched or held');
  };
  const entry: Watched = {
    id,
    release,
    name: mix.name,
    mix,
    get history() {
      const h = transport.history;
      return h === undefined
        ? undefined
        : {
            ms: h.ms,
            tape: transport.tape !== undefined,
            added: r.gave?.has(transport) === true,
          };
    },
    get reach() {
      if (!mix.dropped) return reachOf(transport, false);
      // Its transport's clock may run back past where it stopped, which only history follows.
      return transport.history === undefined
        ? mix.now
        : Math.min(mix.now, reachOf(transport, false));
    },
    get sampled() {
      return mix.sampled;
    },
    sampledAt: (at) => {
      if (!Number.isFinite(at)) return at;
      if (at === mix.now) return mix.sampled;
      if (
        at > mix.now &&
        !mix.dropped &&
        !transport.callsAhead &&
        mix.grids === null &&
        transport.grids === null
      )
        return at;
      // An absent member has no sample at that time.
      let time = NaN;
      inspect(mix, at, (sample) => {
        time = sample;
      });
      return time;
    },
    channels: mix.names as string[],
    kinds: mix.channels.map((c) => c.kind ?? (isVec(c) ? `vec(${axesOf(c)})` : undefined)),
    get axes() {
      return mix.places?.axes;
    },
    voice: (handle) => {
      const v =
        mix.cued.find((c) => c.handle === handle) ?? mix.gone.find((c) => c.handle === handle);
      return v === undefined
        ? undefined
        : {
            name: v.spec.name,
            tags: v.spec.tags ?? [],
            track: v.spec.track,
            within: v.bound?.area ?? cueArea(mix, v),
          };
    },
    label: (subject) => labelOf(mix, subject),
    watch: (fn, selection) => {
      open();
      return tap(mix, fn, selection);
    },
    subjects: () => subjectsOf(mix),
    knows: (subject) =>
      mix.chains.has(subject) || wasReadEarly(mix, subject) || knowsCued(mix, subject),
    read: (subject, at) => {
      const time = at === undefined ? mix.now : at;
      if (at === undefined && Number.isNaN(time))
        return readingEach([mix], () => {
          const pose = mix.pose();
          return mix.bounded.length === 0 ? pose : mix.clamp(pose as Record<string, unknown>);
        });
      return inspect(mix, time).of(mix).probe(subject);
    },
    marks: (from, to) => marksWithin(mix, from, to),
    get canHold() {
      return !mix.dropped && r.refs.has(id);
    },
    get canPlay() {
      return !mix.dropped && transport.plays;
    },
    get canSetGrid() {
      return !mix.dropped && canSetHostGrid(mix);
    },
    get held() {
      return !mix.dropped && ctlOf(transport).held !== null;
    },
    hold: () => {
      open();
      // Its clock no longer moves with the transport's, so a hold there would not move it.
      if (mix.dropped)
        throw new Error('blits: that mix was dropped from its transport, so it cannot be held');
      return hold(transport);
    },
  };
  r.entries_.set(mix, entry);
  r.refs.set(id, new WeakRef(mix));
  r.gone.register(mix, id, mix);
  collected.register(mix, new WeakRef(transport), mix);
  tell(r, { kind: 'add', entry });
}

/** Unlists a mix, telling every listener it is gone; one not listed is left alone. */
export function unregister(mix: Any): void {
  const r = registry();
  const entry = r.entries_.get(mix);
  if (entry === undefined || !r.refs.has(entry.id)) {
    mix.closing?.();
    return;
  }
  const t = mix.transport;
  const held = orphanedHold(t, r, mix);
  if (held !== null) refuseInAnyRead(t.members, 'free the hold');
  mix.closing?.();
  r.refs.delete(entry.id);
  r.gone.unregister(mix);
  collected.unregister(mix);
  untap(mix);
  held?.free();
  tell(r, { kind: 'gone', id: entry.id });
}

function labelOf(mix: Any, subject: unknown): string {
  const own = (mix.opts.labelOf as ((s: unknown) => string | undefined) | undefined)?.(subject);
  return own ?? guess(subject);
}

interface DomLike {
  id: string;
  tagName: string;
  classList: Iterable<string>;
}

/** A name for a subject from the subject itself, numbered by class where nothing names it. */
function guess(subject: unknown): string {
  if (typeof subject !== 'object' || subject === null)
    return typeof subject === 'function' ? subject.name || 'function' : String(subject);
  const Element = (globalThis as { Element?: new () => DomLike }).Element;
  if (Element !== undefined && subject instanceof Element) {
    const id = subject.id ? `#${subject.id}` : '';
    const classes = [...subject.classList].map((c) => `.${c}`).join('');
    return `${subject.tagName.toLowerCase()}${id}${classes}`;
  }
  const o = subject as Record<string, unknown>;
  for (const k of ['name', 'id']) {
    const v = o[k];
    if ((typeof v === 'string' && v !== '') || typeof v === 'number') return String(v);
  }
  const r = registry();
  let label = r.labels.get(subject);
  if (label === undefined) {
    label = `${subject.constructor?.name || 'Object'} #${++r.counted}`;
    r.labels.set(subject, label);
  }
  return label;
}

function subjectsOf(mix: Any): unknown[] {
  const out = new Set<unknown>(recentReads(mix));
  for (const s of cuedSubjects(mix)) out.add(s);
  return [...out];
}

function* cuedSubjects(mix: Any) {
  for (const v of mix.cued) if (v.state !== 'done') yield* v.named?.list ?? [];
}

function knowsCued(mix: Any, subject: unknown): boolean {
  for (const s of cuedSubjects(mix)) if (s === subject || Object.is(s, subject)) return true;
  return false;
}
