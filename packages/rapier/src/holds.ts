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
  keep(): number;
  /** Whether history keeps a store, from which a seek can bring back a voice memory let go of. */
  paged: boolean;
  /** Every voice waiting or playing in the mix. */
  voices(): readonly Handle<object>[];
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
  // By voice id, which a replayed cue and a voice paged back in keep, where their handles may be new.
  // The mix knows which of them play, so none of their handles is kept once it has finished.
  private readonly cued = new Map<number, B>();
  /** The voices of `cued` in the mix, by body. */
  private readonly playing = new Map<B, Handle<object>[]>();
  /** Whether the mix may have voices of `cued` back, or have lost some, that `playing` does not show. */
  private moved = false;
  /** Each body's pose the last frame its voices held it. */
  private readonly held = new Map<B, { pose: Placed; at: number }>();
  // When each voice of `cued` was first seen out of the mix, with no store. A seek back can make it
  // play again, so its id is let go only once history can no longer reach its end.
  private readonly doneAt = new Map<number, number>();
  /** Read at the end of each frame, for the next frame's steps to apply. */
  holding: Holds = {};

  constructor(private readonly opts: AuthoredOptions<B>) {}

  track(body: B, voice: Handle<object>): void {
    this.cued.set(voice.id, body);
    const playing = this.playing.get(body);
    if (playing === undefined) this.playing.set(body, [voice]);
    else playing.push(voice);
  }

  /** Notes that a seek, a branch pick or the tape has changed which voices play. */
  move(): void {
    this.moved = true;
  }

  /** Lets go of every voice and hold. */
  clear(): void {
    this.cued.clear();
    this.playing.clear();
    this.held.clear();
    this.doneAt.clear();
    this.holding = {};
  }

  /** Reads from the mix which voices play, at the end of the frame at `at`. */
  private find(at: number): void {
    this.moved = false;
    if (this.cued.size === 0) return;
    this.playing.clear();
    const ids = new Set<number>();
    for (const v of this.opts.voices()) {
      const body = this.cued.get(v.id);
      if (body === undefined) continue;
      this.track(body, v);
      ids.add(v.id);
    }
    for (const body of this.held.keys()) if (!this.playing.has(body)) this.held.delete(body);
    if (this.opts.paged) return;
    for (const id of this.cued.keys())
      if (ids.has(id)) this.doneAt.delete(id);
      else this.finished(id, at);
  }

  private finished(id: number, at: number): void {
    if (!this.opts.paged) this.doneAt.set(id, Math.min(this.doneAt.get(id) ?? at, at));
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
    const keep = this.opts.keep();
    if (this.moved) this.find(at);
    const holds: Holds = {};
    for (const [body, voices] of this.playing) {
      let playing = voices;
      if (voices.some((v) => v.state === 'done')) {
        for (const v of voices) if (v.state === 'done') this.finished(v.id, at);
        playing = voices.filter((v) => v.state !== 'done');
        this.playing.set(body, playing);
      }
      if (playing.length === 0) {
        this.playing.delete(body);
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
    for (const [id, end] of this.doneAt)
      if (end < at - keep || keep === 0) {
        this.doneAt.delete(id);
        this.cued.delete(id);
      }
  }
}
