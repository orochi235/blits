import { tellEach, throwLater } from './deliver.js';
import type { Event } from './protocol.js';

interface Subscriber {
  readonly fn: (event: Event) => void;
  live: boolean;
}

interface Pending {
  readonly event: Event;
  readonly to: readonly Subscriber[];
  /** Hears what a subscriber threw from its first snapshot, in place of `throwLater`. */
  readonly failed?: (error: unknown) => void;
}

/**
 * Hands the agent's events to its subscribers in one order. Everything that sends an event runs as
 * a `unit`, and what it sends waits until the outermost one is done, so a subscriber never runs
 * inside a half-made change. An event reaches every subscriber before the next one does, and what
 * a subscriber's own command sends goes to the back. One that throws stops nothing: its error is
 * thrown again on a microtask, or from `subscribe` where its first snapshot raised it.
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
      this.pending.push({ event, to: this.subscribers });
  }

  /** Wraps `fn` as a unit, which throws only what `fn` threw. */
  unit<A = void>(fn: (arg: A) => void): (arg: A) => void {
    return (arg) => {
      this.depth++;
      try {
        fn(arg);
      } finally {
        this.depth--;
        if (this.depth === 0 && !this.draining) this.drain();
      }
    };
  }

  /**
   * Adds a subscriber, sent what `snapshot` sends before anything newer. One that throws from that
   * is let go, and its error thrown from here, or later where the snapshot had to wait its turn.
   * Where `snapshot` itself throws, `fn` is never called.
   */
  subscribe(
    fn: (event: Event) => void,
    snapshot: (send: (event: Event) => void) => void,
  ): () => void {
    const sub: Subscriber = { fn, live: true };
    const only = [sub];
    let subscribing = true;
    let refused: { error: unknown } | null = null;
    const failed = (error: unknown) => {
      this.remove(sub);
      if (subscribing) refused = { error };
      else throwLater(error);
    };
    this.subscribers = [...this.subscribers, sub];
    try {
      this.unit(() => {
        try {
          snapshot((event) => {
            if (!this.ended) this.pending.push({ event, to: only, failed });
          });
        } catch (error) {
          // Before the unit delivers the part of the state that was sent.
          this.remove(sub);
          throw error;
        }
      })();
      if (refused !== null) throw (refused as { error: unknown }).error;
    } catch (error) {
      this.remove(sub);
      throw error;
    } finally {
      subscribing = false;
    }
    return () => this.remove(sub);
  }

  /** Forgets the events still waiting. */
  drop(): void {
    this.pending.length = 0;
  }

  /**
   * Delivers what is waiting now, inside a unit or not, and lets every subscriber go. Called from
   * inside a subscriber, it returns first: the event going out reaches the rest of them, then what
   * is waiting does, and then they are let go.
   */
  end(): void {
    this.ended = true;
    if (!this.draining) this.drain();
  }

  /** Lets every subscriber go at once, whatever is waiting or going out. */
  private release(): void {
    for (const sub of this.subscribers) sub.live = false;
    this.subscribers = [];
  }

  private remove(sub: Subscriber): void {
    sub.live = false;
    this.subscribers = this.subscribers.filter((s) => s !== sub);
  }

  private drain(): void {
    this.draining = true;
    for (let next = this.pending.shift(); next !== undefined; next = this.pending.shift()) {
      const { event, to, failed } = next;
      tellEach(
        to,
        (sub) => {
          if (sub.live) sub.fn(structuredClone(event));
        },
        failed,
      );
    }
    this.draining = false;
    if (this.ended) this.release();
  }
}
