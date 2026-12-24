import { tellEach, throwLater } from './deliver.js';
import type { Command, Event, Source } from './protocol.js';
import { Samples } from './store.js';

/**
 * One end of a channel that carries strings: a `chrome.runtime.Port`, a window bridge, a
 * `MessagePort`. The panel's two halves talk across one when they are not in the same page.
 */
export interface Wire {
  send(text: string): void;
  /** Returns what stops listening. */
  listen(fn: (text: string) => void): () => void;
}

type Message = { e: Event } | { c: Command } | { hello: true };

/** JSON, keeping the numbers JSON has no word for: NaN and the infinities. */
export function encode(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => {
    if (typeof v === 'number' && !Number.isFinite(v)) return { $n: String(v) };
    if (!record(v)) return v;
    const entries = Object.entries(v);
    return entries.some(([k]) => k.startsWith('$'))
      ? Object.fromEntries(entries.map(([k, item]) => [k.startsWith('$') ? `$${k}` : k, item]))
      : v;
  });
}

export function decode<T>(text: string): T {
  return JSON.parse(text, (_k, v: unknown) => {
    if (!record(v)) return v;
    const entries = Object.entries(v);
    if (entries.length === 1 && entries[0]?.[0] === '$n') {
      const marked = v.$n;
      if (marked === 'NaN' || marked === 'Infinity' || marked === '-Infinity')
        return Number(marked);
    }
    return entries.some(([k]) => k.startsWith('$$'))
      ? Object.fromEntries(entries.map(([k, item]) => [k.startsWith('$$') ? k.slice(1) : k, item]))
      : v;
  }) as T;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function message(text: string): Message | null {
  try {
    const value = decode<unknown>(text);
    return record(value) ? (value as Message) : null;
  } catch {
    return null;
  }
}

/**
 * The panel's side of a wire: a `Source` whose events come from `serve` on the other end. Asks
 * the other end for the state as it stands on its first subscriber, so nothing sent before the
 * panel was listening is missed. Additional subscribers get the latest state immediately.
 */
export function wireSource(wire: Wire): Source & { refresh(): void; close(): void } {
  /** One subscription. While it is `opening`, what it throws is kept for its `subscribe` to throw. */
  interface Subscriber {
    fn: (event: Event) => void;
    opening: boolean;
    failed?: { error: unknown };
  }
  const subscribers = new Set<Subscriber>();
  /** The latest event of each kind but `samples`, which add up: `plotted` keeps those of the pick. */
  const latest = new Map<Event['kind'], Event>();
  const plotted = new Samples();
  /** Whether the other end has sent any samples, as one that never sends a pick can. */
  let sampled = false;
  const forget = () => {
    latest.clear();
    plotted.reset();
    sampled = false;
  };
  /** Takes `event` into what an additional subscriber is sent. */
  const keep = (event: Event) => {
    if (event.kind === 'samples') {
      sampled = true;
      if (event.reset) plotted.reset();
      for (const s of event.samples) plotted.push(s);
      return;
    }
    if (event.kind === 'picked') {
      const last = latest.get('picked');
      const was = last?.kind === 'picked' ? last : { mix: null, subject: null };
      if (was.mix !== event.mix || was.subject !== event.subject) plotted.reset();
      // As the panel does (`reduce` in ui/state.ts): these were of the mix before.
      if (was.mix !== event.mix)
        for (const kind of ['subjects', 'voices', 'marks', 'hold'] as const) latest.delete(kind);
    }
    latest.set(event.kind, event);
  };
  /** The state as it stands, the samples after the pick they are of, which resets a panel's own. */
  const state = (): Event[] =>
    sampled
      ? [...latest.values(), { kind: 'samples', samples: plotted.all(), reset: true }]
      : [...latest.values()];
  const pending: (() => void)[] = [];
  let closed = false;
  let delivering = false;
  const failed = (error: unknown, to: Subscriber) => {
    if (!to.opening) return throwLater(error);
    to.failed ??= { error };
    subscribers.delete(to);
  };
  const deliver = (events: readonly Event[], to: readonly Subscriber[]) => {
    pending.push(() => {
      for (const event of events)
        tellEach(
          to,
          (one) => {
            if (subscribers.has(one)) one.fn(structuredClone(event));
          },
          failed,
        );
    });
    if (delivering) return;
    delivering = true;
    try {
      for (let i = 0; i < pending.length; i++) pending[i]?.();
    } finally {
      pending.length = 0;
      delivering = false;
    }
  };
  const stop = wire.listen((text) => {
    const m = message(text);
    if (closed || m === null || !('e' in m) || !record(m.e)) return;
    const event = m.e;
    keep(event);
    deliver([event], [...subscribers]);
  });
  const refresh = () => {
    if (closed) return;
    forget();
    wire.send(encode({ hello: true }));
  };
  return {
    subscribe(fn) {
      if (closed) return () => {};
      const own: Subscriber = { fn, opening: true };
      const off = () => {
        subscribers.delete(own);
      };
      subscribers.add(own);
      try {
        if (subscribers.size === 1) refresh();
        else deliver(state(), [own]);
        if (own.failed !== undefined) throw own.failed.error;
      } catch (error) {
        off();
        throw error;
      } finally {
        own.opening = false;
      }
      return off;
    },
    send(command) {
      if (closed) return;
      wire.send(encode({ c: command }));
    },
    /** Asks the other end for its state again, as after it was replaced by a reload. */
    refresh,
    close() {
      if (closed) return;
      closed = true;
      subscribers.clear();
      forget();
      stop();
    },
  };
}

/** The page's side of a wire: hands `source`'s events across and its commands back. */
export function serve(source: Source, wire: Wire): () => void {
  let off: (() => void) | undefined;
  let stop: (() => void) | undefined;
  let epoch = 0;
  let closed = false;
  /** Whether `serve` has returned, so its caller can close what a failure leaves. */
  let served = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try {
      stop?.();
    } finally {
      off?.();
      off = undefined;
    }
  };
  const listen = () => {
    const version = ++epoch;
    const previous = off;
    off = undefined;
    let subscribing = true;
    let unsent: { error: unknown } | undefined;
    try {
      previous?.();
      const unsubscribe = source.subscribe((e) => {
        if (closed || version !== epoch || unsent !== undefined) return;
        try {
          wire.send(encode({ e }));
        } catch (error) {
          if (!subscribing) throw error;
          // Thrown through `subscribe`, it would lose what unsubscribes.
          unsent = { error };
        }
      });
      subscribing = false;
      if (unsent !== undefined) {
        unsubscribe();
        throw (unsent as { error: unknown }).error;
      }
      if (!closed && version === epoch) off = unsubscribe;
      else unsubscribe();
    } catch (error) {
      // A later snapshot can fail for a moment, as while the wire reconnects: the next hello has to
      // find someone listening. Events wait for the state that hello brings.
      if (!served) close();
      else if (version === epoch) epoch++;
      throw error;
    }
  };
  stop = wire.listen((text) => {
    if (closed) return;
    const m = message(text);
    if (m === null) return;
    if ('hello' in m && m.hello === true) listen();
    else if ('c' in m && record(m.c)) source.send(m.c);
  });
  if (closed) stop();
  else if (epoch === 0) listen();
  served = true;
  return close;
}
