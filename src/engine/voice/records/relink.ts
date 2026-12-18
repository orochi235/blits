import type { Subject } from '../../subject/subject.js';

/** What `patch` needs of a voice: its place in voice order, and whether it shares one record. */
interface Ordered {
  readonly id: number;
  /** A voice sharing one record is in no chain, and never was: it shares from its cue alone. */
  readonly sharing: boolean;
}

/** What `patch` asks a mix: a voice's record for a subject where a full relink would link it. */
interface Linker<V, I> {
  linkable(voice: V, subject: I, slot: number): Subject<unknown> | null;
  /** Scratch the wanted records are kept in, from `linkTop` up, as `relink` describes. */
  readonly linkHeld: (Subject<unknown> | null)[];
  linkTop: number;
}

/**
 * The voices over every subject behind each step of a mix's `version`, so a chain linked a few
 * steps back can be brought up to date by those voices alone; a step that changed anything else
 * sends every chain to link afresh. Kept as parallel arrays, the voice null where it was removed:
 * a list mixing voices with removal records made each `id` and `sharing` read in `patch`
 * polymorphic, `swapkeys` 10,000×1 `patch` 7.9% → 12.4% of its time (2026-12-08).
 */
export class Steps<V extends Ordered, I> {
  /** Each step's voice id, or -1 for a step that changed anything else. */
  private ids: number[] = [];
  /** Each step's voice, null where the step removed it or changed anything else. */
  private voices: (V | null)[] = [];
  /** The version before the first step. */
  private from = 0;

  /** Records the step to `version`, made by `voice`. */
  push(voice: V | null, version: number, removed = false): void {
    if (this.ids.length >= 64) {
      this.ids = this.ids.slice(32);
      this.voices = this.voices.slice(32);
      this.from += 32;
    }
    if (this.from + this.ids.length !== version - 1) {
      this.ids = [];
      this.voices = [];
      this.from = version - 1;
    }
    if (voice === null) {
      this.ids.push(-1);
      this.voices.push(null);
      return;
    }
    if (removed)
      for (let i = 0; i < this.voices.length; i++)
        if (this.voices[i] === voice) this.voices[i] = null;
    this.ids.push(voice.id);
    this.voices.push(removed ? null : voice);
  }

  /** Lets go of every step, as a seek back does: each chain links afresh at its next read. */
  clear(): void {
    this.ids = [];
    this.voices = [];
    this.from = Number.POSITIVE_INFINITY;
  }

  /**
   * A chain linked at `version`, its first record `head` (null where it holds none), with each voice
   * stepped since taken off it or put on at its place in voice order by `mix.linkable`, which gives
   * the voice's record where a full relink would link it and null where it would not. undefined
   * where the steps since do not say, so the chain must link afresh. It takes the mix and the
   * subject, not a function closed over them: a closure and its context a subject cost the `swap`
   * row about 138 B each (bench/allocs.mjs, 2026-10-09).
   */
  patch(
    head: Subject<unknown> | null,
    version: number,
    mix: Linker<V, I>,
    subject: I,
    slot: number,
  ): Subject<unknown> | null | undefined {
    if (!(version >= this.from)) return undefined;
    const ids = this.ids;
    const voices = this.voices;
    const from = version - this.from;
    const end = ids.length;
    const wants = mix.linkHeld;
    const base = mix.linkTop;
    for (let k = from; k < end; k++) {
      if ((ids[k] as number) < 0) {
        mix.linkTop = base;
        return undefined;
      }
      const live = voices[k] as V | null;
      const want = live === null ? null : mix.linkable(live, subject, slot);
      wants[mix.linkTop++] = want;
    }
    mix.linkTop = base;
    for (let k = from; k < end; k++) {
      const id = ids[k] as number;
      const live = voices[k] as V | null;
      const w = base + k - from;
      const want = wants[w] ?? null;
      wants[w] = null;
      if (want === null && live !== null && live.sharing) continue;
      let prev: Subject<unknown> | null = null;
      let at = head;
      while (at !== null && (at.voice as V).id < id) {
        prev = at;
        at = at.next;
      }
      const here = at !== null && (at.voice as V).id === id ? at : null;
      if (want === here) continue;
      const after = here === null ? at : here.next;
      if (here !== null) here.next = null;
      if (want !== null) {
        want.voice = live;
        want.next = after;
      }
      const link = want ?? after;
      if (prev === null) head = link;
      else prev.next = link;
    }
    return head;
  }
}
