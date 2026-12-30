import { Delivery } from './delivery.js';
import { voicesAfterPick } from './pick-voices.js';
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

/** `opening`: the event is part of the state that answers a hello. An older `serve` leaves it out. */
type Message = { e: Event; opening?: boolean } | { c: Command } | { hello: true };

/** JSON, keeping NaN, the infinities and signed zero. */
export function encode(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return { $n: String(v) };
      if (Object.is(v, -0)) return { $n: '-0' };
    }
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
      if (marked === 'NaN' || marked === 'Infinity' || marked === '-Infinity' || marked === '-0')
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
 * panel was listening is missed. Additional subscribers get the latest state immediately. A
 * subscriber that throws from the state it is first sent is let go, however late the wire brings it,
 * and its error thrown from `subscribe` where that is still running.
 */
export function wireSource(wire: Wire): Source & { refresh(): void; close(): void } {
  const delivery = new Delivery();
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
    // From a source that is a wire's own: it happened, and is no part of the state.
    if (event.kind === 'renewed') return;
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
      if (was.mix !== event.mix) {
        for (const kind of ['subjects', 'voices', 'marks', 'hold'] as const) latest.delete(kind);
      } else {
        const cached = latest.get('voices');
        if (cached?.kind === 'voices') {
          const voices = voicesAfterPick(cached.voices, was, event);
          if (voices !== cached.voices) latest.set('voices', { kind: 'voices', voices });
        }
      }
    }
    latest.set(event.kind, event);
  };
  /** The state as it stands, the samples after the pick they are of, which resets a panel's own. */
  const state = (): Event[] =>
    sampled
      ? [...latest.values(), { kind: 'samples', samples: plotted.all(), reset: true }]
      : [...latest.values()];
  let closed = false;
  /** Whether a hello is being sent: what arrives meanwhile answers it, flagged or not. */
  let asking = false;
  let awaiting = false;
  const hear = delivery.unit(({ e, opening }: { e: Event; opening?: boolean }) => {
    keep(e);
    const state = opening ?? asking;
    if (state) awaiting = false;
    delivery.emit(e, state || (awaiting ? 'before-state' : false));
  });
  const stop = wire.listen((text) => {
    const m = message(text);
    if (closed || m === null || !('e' in m) || !record(m.e)) return;
    hear(m);
  });
  const refresh = delivery.unit(() => {
    if (closed) return;
    forget();
    delivery.renew({ kind: 'renewed' });
    awaiting = true;
    asking = true;
    try {
      wire.send(encode({ hello: true }));
    } finally {
      asking = false;
    }
  });
  return {
    subscribe(fn) {
      if (closed) return () => {};
      const first = delivery.size === 0;
      return delivery.subscribe(fn, (send) => {
        if (first) refresh();
        else for (const event of state()) send(event);
      });
    },
    send(command) {
      if (closed) return;
      wire.send(encode({ c: command }));
    },
    /**
     * Asks the other end for its state again, as after it was replaced by a reload. Subscribers hear
     * `renewed` first.
     */
    refresh,
    close() {
      if (closed) return;
      closed = true;
      delivery.stop();
      forget();
      stop();
    },
  };
}

/**
 * The page's side of a wire: hands `source`'s events across and its commands back. What `source`
 * identifies as opening state is flagged even when delivery is deferred. For sources without
 * that information, events sent during `subscribe` are treated as opening state.
 */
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
      const unsubscribe = source.subscribe((e, opening = subscribing) => {
        if (closed || version !== epoch || unsent !== undefined) return;
        try {
          wire.send(encode({ e, opening }));
        } catch (error) {
          if (!subscribing) {
            if (opening && version === epoch) {
              epoch++;
              const unsubscribe = off;
              off = undefined;
              unsubscribe?.();
            }
            throw error;
          }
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
  let registering = true;
  let failed: { error: unknown } | undefined;
  stop = wire.listen((text) => {
    if (closed || failed !== undefined) return;
    const m = message(text);
    if (m === null) return;
    try {
      if ('hello' in m && m.hello === true) listen();
      else if ('c' in m && record(m.c)) source.send(m.c);
    } catch (error) {
      if (!registering) throw error;
      failed = { error };
    }
  });
  registering = false;
  if (closed) stop();
  if (failed !== undefined) {
    close();
    throw (failed as { error: unknown }).error;
  }
  if (epoch === 0) listen();
  served = true;
  return close;
}
