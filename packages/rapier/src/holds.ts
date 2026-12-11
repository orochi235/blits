import type { Handle } from '@msb235/blits';
import type { Holds } from './frames.js';
import type { Placed } from './rapier.js';

const copyOf = (r: number | readonly number[]): number | number[] =>
  typeof r === 'number' ? r : [...r];

/** What `Authored` needs of a body. */
interface Held {
  readonly key: number;
  readonly simulated: Handle<object>;
}

/** What `Authored` reads of the world it holds bodies in. */
export interface AuthoredOptions<B> {
  /** How far back a seek reaches from memory, in mix ms: 0 for no history. */
  keep: number;
  /** Whether history keeps a store, from which a seek can bring back a voice memory let go of. */
  paged: boolean;
  bodyOf(key: number): B | undefined;
  /** Whether the live world has the body. */
  present(body: B): boolean;
  /** Where the mix shows the body now. */
  shownOf(body: B): Placed;
  weightOf(voice: Handle<object>): number;
}

/**
 * The voices cued in the simulation's role on each body besides its own, and the holds they make:
 * where each held body is shown, and was the frame before, for the next frame's steps to apply.
 */
export class Authored<B extends Held> {
  private readonly voices = new Map<B, Handle<object>[]>();
  /** Each body's pose the last frame its voices held it. */
  private readonly held = new Map<B, { pose: Placed; at: number }>();
  // When each finished authored voice was first seen done. A seek back can make it play again, so
  // it is let go only once history can no longer reach its end.
  private readonly doneAt = new Map<Handle<object>, number>();
  // Finished voices memory no longer reaches, kept for a seek past memory that revives them behind
  // their handles. Apart from `voices`, so a frame does not go through them.
  private readonly parked = new Map<Handle<object>, B>();
  /** Read at the end of each frame, for the next frame's steps to apply. */
  holding: Holds = {};

  constructor(private readonly opts: AuthoredOptions<B>) {}

  track(body: B, voice: Handle<object>): void {
    this.voices.set(body, [...(this.voices.get(body) ?? []), voice]);
  }

  /** Takes back the parked voices a seek has made play again. */
  revive(): void {
    for (const [v, body] of this.parked)
      if (v.state !== 'done') {
        this.parked.delete(v);
        this.track(body, v);
      }
  }

  /** Lets go of every voice and hold. */
  clear(): void {
    this.voices.clear();
    this.parked.clear();
    this.held.clear();
    this.doneAt.clear();
    this.holding = {};
  }

  /** Takes up the holds a logged frame applies, read at the end of the frame at `at`. */
  adopt(holds: Holds, at: number): void {
    this.holding = holds;
    this.held.clear();
    for (const k in holds) {
      const body = this.opts.bodyOf(+k);
      const h = holds[k];
      if (body !== undefined && h !== undefined) this.held.set(body, { pose: h.now, at });
    }
  }

  /** The holds the frame at `at` leaves for the steps after it, which become `holding`. */
  hold(at: number): void {
    const { keep } = this.opts;
    const holds: Holds = {};
    for (const [body, voices] of this.voices) {
      const playing: Handle<object>[] = [];
      const kept: Handle<object>[] = [];
      for (const v of voices) {
        if (v.state !== 'done') {
          this.doneAt.delete(v);
          playing.push(v);
          kept.push(v);
          continue;
        }
        const end = Math.min(this.doneAt.get(v) ?? at, at);
        if (end < at - keep || keep === 0) {
          this.doneAt.delete(v);
          if (this.opts.paged) this.parked.set(v, body);
        } else {
          this.doneAt.set(v, end);
          kept.push(v);
        }
      }
      if (kept.length === 0) this.voices.delete(body);
      else if (kept.length < voices.length) this.voices.set(body, kept);
      if (playing.length === 0) {
        this.held.delete(body);
        continue;
      }
      const p = this.opts.shownOf(body);
      // Shown with none of the simulation, the body is put where it is shown, so the simulation
      // takes it back from there.
      if (
        !this.opts.present(body) ||
        this.opts.weightOf(body.simulated) > 0 ||
        !playing.some((v) => this.opts.weightOf(v) > 0)
      ) {
        this.held.delete(body);
        continue;
      }
      const now = { position: [...p.position], rotation: copyOf(p.rotation) };
      const last = this.held.get(body);
      const prior = this.holding[body.key];
      // A frame taking no time keeps the speed the hold had, as it moves the body no further.
      if (last !== undefined && at === last.at)
        holds[body.key] = {
          now,
          before: prior?.before,
          dt: prior?.dt ?? 0,
          speedAt: prior?.speedAt ?? prior?.now,
        };
      else holds[body.key] = { now, before: last?.pose, dt: last === undefined ? 0 : at - last.at };
      this.held.set(body, { pose: now, at });
    }
    this.holding = holds;
  }
}
