import { tellEach, throwLater } from './deliver.js';
import type { Event } from './protocol.js';

interface Subscriber {
  readonly fn: (event: Event, opening?: boolean) => void;
  live: boolean;
  ready: boolean;
  /** Whether nothing newer than its opening state has reached it. */
  opening: boolean;
  heard: boolean;
  /** Lets it go for what it threw from that state. */
  readonly refuse: (error: unknown) => void;
}

interface Pending {
  readonly event: Event;
  readonly to: readonly Subscriber[];
  /** Hears what a subscriber threw from an event that is state, not a change to it. */
  readonly beforeState?: true;
  readonly failed?: (error: unknown, sub: Subscriber) => void;
}

const refuse = (error: unknown, sub: Subscriber) => sub.refuse(error);
const refuseOpening = (error: unknown, sub: Subscriber) =>
  sub.opening ? sub.refuse(error) : throwLater(error);

const tell = (sub: Subscriber, { event, failed, beforeState }: Pending) => {
  if (!sub.live || !sub.ready) return;
  sub.heard = true;
  if (failed === undefined && !beforeState) sub.opening = false;
  sub.fn(structuredClone(event), failed !== undefined);
};

/**
 * Hands a source's events to its subscribers in one order. Everything that sends an event runs as
 * a `unit`, and what it sends waits until the outermost one is done, so a subscriber never runs
 * inside a half-made change. An event reaches every subscriber before the next one does, and what
 * a subscriber's own command sends goes to the back. One that throws stops nothing: its error is
 * thrown again on a microtask, or from `subscribe` where its first snapshot raised it.
 */
export class Delivery {
  /** Replaced, never changed, so an event can keep the list as it was when it was sent. */
  private subscribers: readonly Subscriber[] = [];
  private readonly pending: Pending[] = [];
  private readonly deferred: (() => void)[] = [];
  private depth = 0;
  private draining = false;
  private ended = false;

  get size(): number {
    return this.subscribers.length;
  }

  /**
   * Sends `event` to every subscriber. `state`: it is part of the state as it stands, sent from
   * elsewhere, so it belongs to the first snapshot of one that has heard nothing newer.
   */
  emit(event: Event, state: boolean | 'before-state' = false): void {
    if (this.ended || this.subscribers.length === 0) return;
    const to = this.subscribers;
    this.pending.push(
      state === true
        ? { event, to, failed: refuseOpening }
        : state === 'before-state'
          ? { event, to, beforeState: true }
          : { event, to },
    );
  }

  /**
   * The state is about to be sent again. To a subscriber that has heard any, it is not its first, and
   * `event` goes ahead of it.
   */
  renew(event: Event): void {
    const queued = new Set(this.pending.flatMap(({ to }) => to));
    const to = this.subscribers.filter((sub) => sub.heard || queued.has(sub));
    if (!this.ended && to.length > 0) this.pending.push({ event, to });
  }

  /** Wraps `fn` as a unit, which throws only what `fn` threw. */
  unit<A = void>(fn: (arg: A) => void): (arg: A) => void {
    return (arg) => {
      this.depth++;
      try {
        fn(arg);
      } finally {
        if (this.depth === 1) {
          for (let i = 0; i < this.deferred.length; i++) {
            try {
              this.deferred[i]?.();
            } catch (error) {
              throwLater(error);
            }
          }
          this.deferred.length = 0;
        }
        this.depth--;
        if (this.depth === 0 && !this.draining) this.drain();
      }
    };
  }

  /** Runs external work after any unit already in progress, in the order it was requested. */
  defer<A>(fn: (arg: A) => void): (arg: A) => void {
    const run = this.unit(fn);
    return (arg) => {
      if (this.ended) return;
      if (this.depth === 0) run(arg);
      else this.deferred.push(() => run(arg));
    };
  }

  /**
   * Adds a subscriber, sent what `snapshot` sends before anything newer. One that throws from that
   * is let go, and its error thrown from here, or later where the snapshot had to wait its turn.
   * Where `snapshot` itself throws, `fn` is never called.
   */
  subscribe(
    fn: (event: Event, opening?: boolean) => void,
    snapshot: (send: (event: Event) => void) => void,
  ): () => void {
    let subscribing = true;
    let refused: { error: unknown } | null = null;
    const sub: Subscriber = {
      fn,
      live: true,
      ready: false,
      opening: true,
      heard: false,
      refuse: (error) => {
        this.remove(sub);
        if (subscribing) refused = { error };
        else throwLater(error);
      },
    };
    const only = [sub];
    this.subscribers = [...this.subscribers, sub];
    try {
      this.unit(() => {
        // The app's code runs as the state is collected. What it changes is newer than what is
        // sent of the state, so all of that goes first, after what was waiting before.
        const waiting = this.pending.length;
        const state: Pending[] = [];
        try {
          snapshot((event) => {
            state.push({ event, to: only, failed: refuse });
          });
        } catch (error) {
          // Before the unit delivers what else was sent meanwhile.
          this.remove(sub);
          throw error;
        }
        if (!this.ended) {
          sub.ready = true;
          this.pending.splice(waiting, 0, ...state);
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

  /** Forgets the events and work still waiting. */
  drop(): void {
    this.pending.length = 0;
    this.deferred.length = 0;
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

  /** Lets every subscriber go at once, and forgets what is waiting. */
  stop(): void {
    this.ended = true;
    this.drop();
    this.release();
  }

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
      const now = next;
      tellEach(now.to, (sub) => tell(sub, now), now.failed);
    }
    this.draining = false;
    if (this.ended) this.release();
  }
}
