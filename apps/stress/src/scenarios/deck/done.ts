import type { Handle } from '@msb235/blits';
import type { Finding } from '@stress/scenario';

/** Frames a voice may take to be `done` after its scheduled end, and its promise to resolve after that. */
const GRACE = 60;

/** One time a voice left the mix. Every `done` promise shown for it is judged against this. */
interface Ending {
  /** The frame its wait for a resolution began. */
  since: number;
  /** Whether a promise of its own may still resolve in time. */
  open: boolean;
  resolved: boolean;
  /** Whether a replacement shown after it resolved has had its one further wait. */
  renewed: boolean;
}

/** What is known of one promise. */
interface Hooked {
  resolved: boolean;
  /** Resolved before its voice was `done`, and flagged as that. */
  early: boolean;
  /** The ending it was shown for; unset while its voice has yet to end. */
  ending: Ending | undefined;
  /** Replaced while the pass had no evidence of a removal. */
  abandoned: boolean;
}

interface Voice<I> {
  handle: Handle<I>;
  /** The mix time it is scheduled to end at. */
  end: number;
  promise: Promise<void>;
  hooked: Hooked;
  /** The ending it stands at; unset while it is not `done`. */
  ending: Ending | undefined;
  /** Endings a seek back took it out of before they resolved. */
  owed: Ending[];
  /** The frame it was first seen past its end and not `done`. */
  overdue: number | undefined;
  /** A seek landed exactly at this end, and the engine had brought the voice back. */
  revivedAtEnd: boolean;
}

/**
 * Judges each time a voice ends, by the frames `scan` sees. A voice has to be `done` soon after the
 * mix passes its end in `ends`, and that ending has to resolve its `done` once, in time, even where a
 * seek back revives the voice first. A fail is an ending that comes late or never, one that resolves
 * late, never, or twice, a promise that resolves before its voice is done, and one that shows as
 * already resolved on a voice live again or at a later ending. The host must yield between frames
 * for the `.then` handlers to run.
 */
export function doneWatch<I>(handles: readonly Handle<I>[], ends: readonly number[]) {
  /** Weak, so a promise no handle shows any longer can be collected. */
  const known = new WeakMap<Promise<void>, Hooked>();
  const flagged = new Set<string>();
  const found: Finding[] = [];
  let resolutions = 0;
  let renewed = 0;
  let frame = 0;
  /** The earliest mix time a seek back has landed on since the last scan. */
  let low = Number.POSITIVE_INFINITY;
  let lastNow = Number.NEGATIVE_INFINITY;
  /** Furthest time observed before a rewind during this scan interval. */
  let reached = lastNow;
  let beforeBack = lastNow;

  function flag(key: string, f: number, what: string): void {
    if (flagged.has(key)) return;
    flagged.add(key);
    found.push({ kind: 'fail', at: f, what });
  }

  function hook(h: Handle<I>, promise: Promise<void>): Hooked {
    const old = known.get(promise);
    if (old) return old;
    const c: Hooked = { resolved: false, early: false, ending: undefined, abandoned: false };
    known.set(promise, c);
    promise.then(() => {
      c.resolved = true;
      resolutions++;
      const e = c.ending;
      if (e) {
        if (e.resolved) {
          flag(
            `twice${h.id}`,
            frame,
            `voice ${h.id} resolved done a second time without a seek back reviving it`,
          );
        }
        e.resolved = true;
        e.open = false;
      } else if (c.abandoned || (h.state !== 'done' && h.done === promise)) {
        // A seek back can revive the voice, with a new promise, before this runs.
        c.early = true;
        flag(
          `early${h.id}`,
          frame,
          `voice ${h.id} resolved its done while still ${h.state}, before it was done`,
        );
      }
    });
    return c;
  }

  function opened(c: Hooked, f: number): Ending {
    const e = { since: f, open: !c.resolved, resolved: c.resolved, renewed: false };
    c.ending = e;
    return e;
  }

  const reused = (h: Handle<I>, f: number, c: Hooked) =>
    flag(
      `stale${h.id}`,
      f,
      `voice ${h.id} is done again, but shows a done ${c.resolved ? 'that resolved' : 'still owed'} at an earlier ending`,
    );

  /** The ending a voice first seen `done` is at, which the promise it showed until now is for. */
  function end(v: Voice<I>, f: number): Ending {
    const c = v.hooked;
    c.early = false;
    if (!c.ending) return opened(c, f);
    reused(v.handle, f, c);
    return { since: f, open: true, resolved: false, renewed: false };
  }

  /** Takes a promise shown in place of another while its voice stands at `e`. */
  function replaced(v: Voice<I>, e: Ending, f: number): void {
    const c = v.hooked;
    if (c.resolved) {
      if (c.ending !== e) reused(v.handle, f, c);
      return;
    }
    if (c.ending) {
      if (c.ending !== e) reused(v.handle, f, c);
      return;
    }
    c.ending = e;
    // An ending still waiting keeps its deadline, however often its promise changes.
    if (!e.resolved || e.renewed) return;
    e.renewed = true;
    e.open = true;
    e.since = f;
  }

  /** Takes a voice back out of the ending it stood at. */
  function revive(v: Voice<I>, e: Ending): void {
    v.ending = undefined;
    if (e.open) v.owed.push(e);
  }

  function expire(h: Handle<I>, e: Ending, f: number): void {
    if (!e.open || f - e.since <= GRACE) return;
    e.open = false;
    flag(
      `late${h.id}`,
      f,
      `voice ${h.id} was done ${f - e.since} frames ago and its done never resolved`,
    );
  }

  const voices = handles.map((handle, i): Voice<I> => {
    const promise = handle.done;
    return {
      handle,
      end: ends[i] ?? Number.POSITIVE_INFINITY,
      promise,
      hooked: hook(handle, promise),
      ending: undefined,
      owed: [],
      overdue: undefined,
      revivedAtEnd: false,
    };
  });

  const endsAt = new Map<number, Voice<I>[]>();
  for (const v of voices) {
    const group = endsAt.get(v.end);
    if (group) group.push(v);
    else endsAt.set(v.end, [v]);
  }

  /** Looks at every handle after frame `f`'s sync, which left the mix at `now`. */
  function scan(f: number, now: number): void {
    frame = f;
    for (const v of voices) {
      const h = v.handle;
      const { state, done: promise } = h;
      const before = v.hooked;
      const changed = promise !== v.promise;
      const rewound = low < v.end || v.revivedAtEnd || (now < v.end && now < lastNow);
      const reachedEnd = Math.max(beforeBack, lastNow) >= v.end;
      if (rewound && v.ending) revive(v, v.ending);
      v.revivedAtEnd = false;
      if (low <= v.end || now <= v.end) v.overdue = undefined;
      if (state !== 'done' && now > v.end) v.overdue ??= f;
      if (v.overdue !== undefined && f - v.overdue > GRACE) {
        flag(
          `endless${h.id}`,
          f,
          `voice ${h.id} is ${state === 'done' ? 'first seen done' : `still ${state}`} ${f - v.overdue} frames after the mix passed its end at ${v.end}`,
        );
      }
      if (state === 'done' && now < v.end && !v.ending)
        flag(
          `premature${h.id}`,
          f,
          `voice ${h.id} is done at ${now}, before its scheduled end at ${v.end}`,
        );
      if (changed) {
        renewed++;
        if (!before.ending) {
          if (rewound && reachedEnd) {
            const e = opened(before, f);
            if (e.open) v.owed.push(e);
          } else if (state === 'done') {
            v.ending = end(v, f);
          } else {
            before.abandoned = true;
            flag(
              `replace${h.id}`,
              f,
              `voice ${h.id} replaced its done without reaching an ending and seeking back`,
            );
            if (before.resolved)
              flag(
                `early${h.id}`,
                f,
                `voice ${h.id} resolved its done while still ${state}, before it was done`,
              );
          }
        }
        v.promise = promise;
        v.hooked = hook(h, promise);
      }
      if (state === 'done') {
        if (!v.ending) v.ending = end(v, f);
        else if (changed) replaced(v, v.ending, f);
        v.overdue = undefined;
        expire(h, v.ending, f);
      } else if (v.hooked.resolved && !v.hooked.early) {
        flag(
          `stale${h.id}`,
          f,
          `voice ${h.id} is ${state} again after a seek back, but its done is still resolved`,
        );
      }
      if (v.owed.length === 0) continue;
      for (const e of v.owed) expire(h, e, f);
      v.owed = v.owed.filter((e) => e.open);
    }
    low = Number.POSITIVE_INFINITY;
    lastNow = now;
    reached = now;
    beforeBack = Number.NEGATIVE_INFINITY;
  }

  /** Records a landing without visiting the deck, except at an exact end boundary. */
  function soughtBack(at: number): void {
    beforeBack = Math.max(beforeBack, reached);
    reached = at;
    low = Math.min(low, at);
    const boundary = endsAt.get(at);
    if (boundary) for (const v of boundary) v.revivedAtEnd ||= v.handle.state !== 'done';
  }

  function soughtForward(at: number): void {
    reached = Math.max(reached, at);
  }

  /** Whether an ending is still inside the grace it has to come, or to resolve. */
  function outstanding(): boolean {
    return voices.some(
      (v) =>
        v.ending?.open ||
        v.owed.some((e) => e.open) ||
        (v.overdue !== undefined && frame - v.overdue <= GRACE),
    );
  }

  return {
    scan,
    soughtBack,
    soughtForward,
    outstanding,
    findings: () => found,
    stats: () => ({ resolutions, renewed }),
  };
}
