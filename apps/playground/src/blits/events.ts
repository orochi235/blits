import type { BookedHit, Booker, Marked, Sent } from '@msb235/blits';
import type { Built } from './compile';
import type { Subject } from './stage';

/** How far ahead of the host clock the playground books, ms, unless the composition says. */
export const AHEAD = 100;
/** How far the booker's own clock's "jump" moves it, ms: past the 50 ms at which a booker starts over. */
export const JUMP = 500;
/** The most entries each list keeps; the oldest go first. */
export const MAX_EVENTS = 200;

/** One item `mix.book` handed over: when on the booker's clock, how many host ms late, and whether it was taken back. */
export interface Booked {
  item: Marked | BookedHit;
  when: number;
  lateBy: number;
  canceled: boolean;
}

const push = <T>(list: T[], item: T) => {
  list.push(item);
  if (list.length > MAX_EVENTS) list.shift();
};

/**
 * What the full mix reports as it plays: every mark and hit `mix.book` hands over, and every event
 * `mix.drain` returns. A solo mix is drained too, and what it sent thrown away.
 */
export class EventLog {
  /** Only the voices carrying this tag are booked and drained; undefined for all. */
  tag: string | undefined;
  /** The tag last asked for, which stands while every tag is booked, to ask for again. */
  chosen = '';
  booked: Booked[] = [];
  sent: Sent<Subject>[] = [];
  private booker: Booker | null = null;
  // How far the jumps have moved the booker's own clock, ms; it outlives a rebuild, as a real clock would.
  private jumped = 0;

  inherit(prior: EventLog): void {
    this.tag = prior.tag;
    this.chosen = prior.chosen;
    this.jumped = prior.jumped;
  }

  /**
   * Starts over on a new build, booking against `host`, the host's clock, or on a clock of the
   * booker's own where the composition sets one: `book.clock.rate` times the host's, plus its jumps.
   */
  attach(built: Built, host: () => number): void {
    this.sent = [];
    this.subscribe(built, host);
  }

  private subscribe(built: Built, host: () => number): void {
    this.booker?.cancel();
    this.booked = [];
    const rate = built.bookRate;
    this.booker = built.mix.book({
      clock: rate === null ? host : () => host() + this.jumped / rate,
      ahead: built.ahead,
      late: Number.POSITIVE_INFINITY,
      ...(this.tag !== undefined ? { tag: this.tag } : {}),
      take: (item, when, lateBy) => {
        if ('score' in item && item.score !== undefined && built.soloScores.has(item.score)) return;
        const entry: Booked = { item, when: when * (rate ?? 1), lateBy, canceled: false };
        push(this.booked, entry);
        return {
          cancel: () => {
            entry.canceled = true;
          },
        };
      },
    });
  }

  /** Switches the subscription on the current mix, preserving its playback. */
  retag(tag: string | undefined, built: Built, clock: () => number): void {
    if (tag !== undefined) this.chosen = tag;
    if (this.tag === tag) return;
    this.tag = tag;
    if (tag !== undefined) this.sent = this.sent.filter((event) => event.tags.includes(tag));
    this.subscribe(built, clock);
  }

  /** Moves the booker's own clock `ms` ahead, as a suspended audio context comes back later. */
  jump(ms = JUMP): void {
    this.jumped += ms;
  }

  /** Cancels every booking still ahead and books nothing more, for a player done with. */
  detach(): void {
    this.booker?.cancel();
    this.booker = null;
  }

  /** Takes what was sent since the last frame; call after probing. */
  drain(built: Built): void {
    for (const e of built.mix.drain(this.tag)) push(this.sent, e);
    if (this.tag !== undefined) built.mix.drain();
    for (const solo of built.solos.values()) solo.drain();
  }

  /** Forgets what was sent after mix time `t`, for a seek back to it. */
  cut(t: number): void {
    this.sent = this.sent.filter((e) => e.timestamp <= t);
  }
}
