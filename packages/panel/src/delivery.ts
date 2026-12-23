import type { Event } from './protocol.js';

interface Subscriber {
  readonly fn: (event: Event) => void;
  live: boolean;
}

interface Pending {
  readonly event: Event;
  readonly to: readonly Subscriber[];
  /** Part of a subscriber's first snapshot: one that throws from it is let go. */
  readonly first: boolean;
}

/**
 * Hands the agent's events to its subscribers in one order. Everything that sends an event runs as
 * a `unit`, and what it sends waits until the outermost one is done, so a subscriber never runs
 * inside a half-made change. An event reaches every subscriber before the next one does, and what
 * a subscriber's own command sends goes to the back.
 */
export class Delivery {
  /** Replaced, never changed, so an event can keep the list as it was when it was sent. */
  private subscribers: readonly Subscriber[] = [];
  private readonly pending: Pending[] = [];
  private depth = 0;
  private draining = false;
  private ended = false;

  emit(event: Event): void {
    if (!this.ended && this.subscribers.length > 0)
      this.pending.push({ event, to: this.subscribers, first: false });
  }

  /** Wraps `fn` as a unit. Rethrows what `fn` threw, or else the first thing a subscriber did. */
  unit<A = void>(fn: (arg: A) => void): (arg: A) => void {
    return (arg) => {
      this.depth++;
      let first: { error: unknown } | null = null;
      try {
        fn(arg);
      } catch (error) {
        first = { error };
      }
      this.depth--;
      if (this.depth === 0 && !this.draining) {
        const thrown = this.drain();
        first ??= thrown;
      }
      if (first !== null) throw first.error;
    };
  }

  /** Adds a subscriber, sent what `snapshot` sends before anything newer. */
  subscribe(
    fn: (event: Event) => void,
    snapshot: (send: (event: Event) => void) => void,
  ): () => void {
    const sub: Subscriber = { fn, live: true };
    const only = [sub];
    this.subscribers = [...this.subscribers, sub];
    try {
      this.unit(() =>
        snapshot((event) => {
          if (!this.ended) this.pending.push({ event, to: only, first: true });
        }),
      )();
    } catch (error) {
      this.remove(sub);
      throw error;
    }
    return () => this.remove(sub);
  }

  /** Forgets the events still waiting. */
  drop(): void {
    this.pending.length = 0;
  }

  /** Delivers what is waiting now, inside a unit or not, and lets every subscriber go. */
  end(): void {
    this.ended = true;
    const first = this.drain();
    for (const sub of this.subscribers) sub.live = false;
    this.subscribers = [];
    if (first !== null) throw first.error;
  }

  private remove(sub: Subscriber): void {
    sub.live = false;
    this.subscribers = this.subscribers.filter((s) => s !== sub);
  }

  private drain(): { error: unknown } | null {
    let first: { error: unknown } | null = null;
    const outer = this.draining;
    this.draining = true;
    for (let next = this.pending.shift(); next !== undefined; next = this.pending.shift())
      for (const sub of next.to)
        if (sub.live)
          try {
            sub.fn(structuredClone(next.event));
          } catch (error) {
            first ??= { error };
            if (next.first) this.remove(sub);
          }
    this.draining = outer;
    return first;
  }
}
