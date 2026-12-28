import type { Handle, Mix } from '@msb235/blits';
import { mix, transport } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { inert } from './inert';
import { releaseAll } from './release';
import {
  type Attached,
  FRAME,
  type Frame,
  HISTORY,
  HISTORY_MARGIN,
  type Scene,
  type SceneEvent,
  type VoiceDef,
} from './scene';
import { VoiceSwitches } from './voice-switches';

interface Played<I, O> {
  mix: Mix<I, O>;
  handles: Handle[];
}

/**
 * One frame of the mix as it was synced, by frame number: where its clock stood, and how far it ran
 * ahead of the explainer's. The lead moves only where an event moves the mix's clock (a rebase), so
 * the explainer's time is always the mix's less the lead.
 */
type Nows = { now: number; lead: number }[];

export interface PlayerOptions {
  /** What a debugger lists the main mix as; each voice's solo mix is listed after it. */
  name: string;
  /** Explainer ms one run lasts: how far back history has to reach, and where `end` is announced. */
  duration: number;
  /**
   * False for a run nobody watches or scrubs: no history, and every mix off a debugger's list from
   * the start.
   */
  listed?: boolean;
}

/**
 * Plays a scene on one mix for the player's life, frame by frame. Moving back seeks the mix, which
 * keeps history and a tape for the purpose, so the mix a debugger has picked stays the one playing.
 * Where the mix is not where this player left it, because a debugger held, stepped or sought it,
 * the player's time follows the mix.
 */
export class Player<I, O, C> {
  private readonly main: Played<I, O>;
  /** One single-voice mix per voice, played in step, so the ledger can itemize the fold. */
  private readonly solos: Played<I, O>[];
  private readonly clock: Pick<Mix<I, O>, 'sync' | 'seek' | 'onSeek' | 'rebase' | 'rate' | 'when'>;
  /** The clock's sequence after each visible frame. */
  private readonly seqs: (number | undefined)[] = [];
  private readonly subjects: I[];
  private readonly voices: VoiceDef<I, O>[];
  private readonly events: SceneEvent<I, O>[];
  private readonly nows: Nows = [];
  private poses: O[];
  private alone: O[];
  private hidden = false;
  /** Every frame's `record` this run, so a seek back can show the trace as it stood. */
  /** `k` is the frame each entry was kept for; `t` the explainer time its poses were read at. */
  private history: { k: number; t: number; values: number[] }[] = [];
  /** The frame shown, as a count of `FRAME`s from 0; -1 before the first. */
  private k = -1;
  /** The furthest frame played; events up to it are on the tape, and play from there. */
  private reached = -1;
  /**
   * The timestamp used to sample fixed frames for an offline preview or a seek into unplayed time.
   * Live playback uses the frame's actual timestamp instead.
   */
  private sampleAt = 0;
  private needsRebase = true;
  private lastRaf: number | undefined;
  private closed = false;
  /** True while this player is the one calling the mix, so a wake it causes is not a debugger's. */
  private own = false;
  /** Set where something else sought the main mix, so the next frame follows it there. */
  private sought = false;
  /**
   * Set where a seek back did not move the main mix, because a debugger holds its clock and queued
   * the seek until it lets go; until it does, the player follows the mix rather than queue more.
   */
  private stalled = false;
  /**
   * Set where a debugger may hold the mix's clock: something else woke it, or a sync left its time
   * where it stood. Until a sync moves it, no event runs, since the frame it is due on may not come.
   */
  private held = false;
  /**
   * Explainer ms from the first frame to where the run ends, which the main mix announces as `end`;
   * null for an unlisted run.
   */
  private readonly end: number | null;
  /**
   * The frame `end` is announced on: the one the last event runs on, so the mark is placed through
   * every rebase an event makes.
   */
  private endFrame = 0;
  /** Set until the mix is seen to hold the `end` mark, and again by a seek back that may lose it. */
  private unmarked: boolean;
  private readonly attached: Attached | null;
  private readonly cleanup: (() => void)[] = [];
  private readonly switches = new VoiceSwitches();

  constructor(
    private readonly scene: Scene<I, O, C>,
    private readonly config: C,
    opts: PlayerOptions,
  ) {
    const listed = opts.listed ?? true;
    this.end = listed ? opts.duration : null;
    this.unmarked = listed;
    const history = listed
      ? { ms: opts.duration + HISTORY_MARGIN, every: FRAME, inputs: true, tape: createHistory }
      : undefined;
    const shared = scene.ledger ? transport({ history }) : undefined;
    const options = {
      ...scene.options?.(config),
      ...(shared ? { transport: shared } : { history }),
    };
    this.voices = scene.voices(config);
    this.subjects = scene.subjects(config);
    const play = (voices: VoiceDef<I, O>[], name: string): Played<I, O> => {
      const m = mix<I, O>(scene.kit, { ...options, name, listed });
      this.cleanup.push(() => m.close());
      return { mix: m, handles: voices.map((v) => m.cue({ name: v.name, ...v.spec })) };
    };
    try {
      this.main = play(this.voices, opts.name);
      this.clock = shared ?? this.main.mix;
      this.attached = listed
        ? (scene.attach?.(this.main.mix, config, this.main.handles, shared) ?? null)
        : null;
      if (this.attached) this.cleanup.push(() => this.attached?.close());
      const named = new Map<string, number>();
      this.solos = scene.ledger
        ? this.voices.map((v) => {
            const count = (named.get(v.name) ?? 0) + 1;
            named.set(v.name, count);
            const suffix = count > 1 ? ` (${count})` : '';
            return play([v], `${opts.name}: ${v.name} alone${suffix}`);
          })
        : [];
      this.cleanup.push(
        this.clock.onSeek((s) => {
          if (!this.own) {
            this.sought = true;
            this.stalled = false;
          }
          if (!s.back) return;
          const i = this.seqs.findIndex((seq) => seq !== undefined && seq > s.frame);
          if (i >= 0) this.seqs.length = i;
          if (!this.own) {
            this.reached = Math.min(this.reached, this.lastNow(this.k, true)?.k ?? -1);
            this.unmarked = this.end !== null;
          }
        }),
      );
      this.cleanup.push(
        this.main.mix.onWake(() => {
          if (!this.own) this.held = true;
        }),
      );
      if (!listed) for (const p of [this.main, ...this.solos]) p.mix.close();
      this.events = (scene.events?.(config) ?? [])
        .filter((e) => e.at <= opts.duration)
        .sort((a, b) => a.at - b.at);
    } catch (error) {
      try {
        this.close();
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'explainer setup and cleanup failed');
      }
      throw error;
    }
    const lastAt = this.events[this.events.length - 1]?.at ?? 0;
    this.endFrame = Math.max(0, Math.ceil(lastAt / FRAME - 1e-6));
    this.poses = this.subjects.map(() => ({}) as O);
    this.alone = this.voices.map(() => ({}) as O);
  }

  /** Takes the mix off the list a debugger reads, for a player done with. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    releaseAll(this.cleanup.splice(0).reverse());
  }

  /**
   * The frame at `t`: played forward to it, or sought back to it. The frame's own `t` can differ,
   * where a debugger moved the mix and the player followed. `playing` says the explainer is playing
   * on in time rather than jumping there, as a scrub or a step does.
   */
  at(t: number, playing = false): Frame<I, O> {
    if (!Number.isFinite(t))
      throw new RangeError(`explainer player: at() takes a finite time in ms, not ${t}`);
    if (this.sought) {
      const now = this.main.mix.now;
      if (!Number.isNaN(now)) {
        this.attached?.moving?.(false);
        this.follow(now);
        return this.frame();
      }
    }
    const target = Math.max(0, Math.floor(t / FRAME + 1e-6));
    this.needsRebase = true;
    this.own = true;
    try {
      if (target !== this.k) this.attached?.moving?.(playing && target > this.k);
      if (target < this.k) this.back(target);
      while (this.k < target) {
        if (!this.step()) break;
      }
    } finally {
      this.own = false;
    }
    return this.frame();
  }

  /**
   * Seeks to a visible score time, including the fraction between samples. `preserveRate` plays on
   * from there at the rate it has now. A seek back writes that rate even where it lands on the same
   * one: with no write, the rates recorded further on would play again. A seek ahead plays there
   * frame by frame, at rate 1 whatever the mix's own is, which it takes up again there.
   */
  seek(t: number, preserveRate = false): { frame: Frame<I, O>; t: number } {
    const m = this.main.mix;
    const { rate, now } = m;
    const ahead = this.k >= 0 && !this.held && t > this.place();
    if (ahead && rate !== 1) this.turn(1);
    try {
      return this.seekFrame(t);
    } finally {
      if ((ahead || preserveRate) && (m.now < now || m.rate !== rate)) this.turn(rate);
    }
  }

  private seekFrame(t: number): { frame: Frame<I, O>; t: number } {
    const frame = this.at(t);
    const kept = this.nows[this.k];
    const m = this.main.mix;
    if (this.hidden || this.held || kept === undefined || frameOf(t) !== this.k) {
      return { frame, t: kept ? m.now - kept.lead : frame.t };
    }
    const to = kept.lead + t;
    if (to < m.horizon || Math.abs(m.now - to) <= 1e-6) {
      return { frame, t: m.now - kept.lead };
    }
    this.own = true;
    try {
      this.clock.seek(to);
      const now = m.now;
      if (Math.abs(now - to) > 1e-6) {
        this.follow(now);
      } else {
        this.nows[this.k] = { now, lead: kept.lead };
        this.seqs[this.k] = m.seq;
        this.sampleAt = m.timestamp;
        this.read(frame.t, true);
        if (this.history.at(-1)?.k === this.k) this.history.pop();
        this.keep(frame.t, now, t);
      }
      const reached = this.nows[this.k];
      const next = this.frame();
      return { frame: next, t: reached ? m.now - reached.lead : next.t };
    } finally {
      this.own = false;
    }
  }

  /**
   * Plays at a browser frame timestamp and reads the elapsed time from the mix. A scene may
   * model a hidden tab by skipping some syncs while leaving host time running.
   */
  sync(timestamp: number): { frame: Frame<I, O>; t: number } {
    if (this.k < 0) this.at(0);
    const m = this.main.mix;
    this.catchUp();
    const previous = this.lastNow(this.k);
    const lead = previous?.lead ?? 0;
    this.own = true;
    try {
      if (
        this.needsRebase &&
        this.hidden &&
        this.lastRaf !== undefined &&
        Number.isFinite(m.timestamp)
      ) {
        // Keep the part of the simulated hidden gap before the real pause.
        const elapsed = Math.max(0, this.lastRaf - m.timestamp);
        this.clock.rebase();
        this.clock.sync(timestamp - elapsed);
        this.needsRebase = false;
      }
      this.lastRaf = timestamp;
      const anchored = this.needsRebase && previous !== undefined;
      const predicted = anchored ? previous.now : m.time(timestamp);
      const planned = Number.isFinite(predicted) ? predicted - lead : 0;
      const k = Math.max(this.k, frameOf(planned));
      const t = k * FRAME;
      const advances = k > this.k;
      if (!anchored) this.attached?.moving?.(m.rate > 0 && !this.held);
      const held = this.held;
      const reached = this.reached;
      this.k = k;
      // A debugger waking the mix can hold or step it while the scene models missing frames.
      if (!held && this.hiddenAt(k)) {
        this.sampleAt = timestamp;
        if (!this.hidden || this.history.at(-1)?.k !== k) this.keep(t);
        this.hidden = true;
        return { frame: this.frame(), t: Math.max(t, planned) };
      }
      this.hidden = false;
      const previousFrame = previous?.k ?? -1;
      const ran = advances && !held && this.due(k, previousFrame, reached, false);
      const was = m.now;
      if (!held) this.scene.beforeSync?.(t, this.config);
      if (anchored) this.clock.rebase();
      this.clock.sync(timestamp);
      this.needsRebase = false;
      this.sampleAt = timestamp;
      const now = m.now;
      const changedByScene = ran && Math.abs(now - predicted) > 1e-6;
      const accepted = now !== was || changedByScene;
      if (accepted) this.held = false;
      else if (!anchored && predicted !== was && Number.isFinite(was)) this.held = true;
      const nextLead = previous === undefined || changedByScene ? now - planned : lead;
      if (this.held || frameOf(now - nextLead) !== k) {
        this.follow(now);
        return { frame: this.frame(), t: Math.max(0, now - nextLead) };
      }
      this.nows[k] = { now, lead: nextLead };
      this.seqs[k] = m.seq;
      if (accepted && advances) {
        if (held) {
          this.scene.beforeSync?.(t, this.config);
          this.due(k, previousFrame, reached, false);
        }
        if (this.due(k, previousFrame, reached, true, nextLead)) this.seqs[k] = m.seq;
        this.reached = Math.max(this.reached, k);
      }
      this.placeEnd(k, timestamp + (this.end ?? 0) - (now - nextLead));
      this.read(t);
      if (this.history.at(-1)?.k === k) this.history.pop();
      // Plotted at the time the poses were read, not the frame's grid time, or a trace kinks.
      const at = Math.max(0, now - nextLead);
      this.keep(t, now, at);
      return { frame: this.frame(), t: at };
    } finally {
      this.own = false;
    }
  }

  /** Switches live contributions on the main and solo mixes while keeping their clocks. */
  setVoiceEnabled(name: string, on: boolean): Frame<I, O> {
    this.own = true;
    try {
      this.voices.forEach((voice, i) => {
        if (voice.name !== name) return;
        this.switches.set(this.main.handles[i] as Handle, on);
        const solo = this.solos[i]?.handles[0];
        if (solo) this.switches.set(solo, on);
      });
      if (this.k >= 0) {
        this.forget(this.k);
        this.reached = Math.min(this.reached, this.k);
        this.seqs[this.k] = this.main.mix.seq;
        this.read(this.k * FRAME, true);
      }
      return this.frame();
    } finally {
      this.own = false;
    }
  }

  /** Follows the main mix where something else sought it since the last frame. */
  private catchUp(): void {
    const now = this.main.mix.now;
    if (!this.sought || !Number.isFinite(now)) return;
    this.attached?.moving?.(false);
    this.follow(now);
  }

  /** Whether the next sync counts the time since the last one, which it does not after a pause or a seek. */
  get anchored(): boolean {
    return this.k >= 0 && !this.needsRebase;
  }

  /** The frame timestamp the mix last synced at. */
  get timestamp(): number {
    return this.main.mix.timestamp;
  }

  /** Explainer ms where the mix stands, not held within the run. */
  place(): number {
    this.catchUp();
    return this.main.mix.now - (this.lastNow(this.k)?.lead ?? 0);
  }

  /** The frame timestamp the mix reaches explainer time `t` at, ahead of it; Infinity where it never does. */
  when(t: number): number {
    this.catchUp();
    return this.clock.when((this.lastNow(this.k)?.lead ?? 0) + t);
  }

  /**
   * Whether the mix ran back to the earliest moment it keeps, where its rate reads 0 as a pause's
   * does.
   */
  get spent(): boolean {
    const m = this.main.mix;
    return m.rate === 0 && m.now <= m.horizon + 1e-6;
  }

  /** Whether a debugger may hold the mix's clock, so a sync may leave it where it stands. */
  get holding(): boolean {
    return this.held;
  }

  /** The main mix's rate: below 0 while it plays back over its tape. */
  get rate(): number {
    return this.main.mix.rate;
  }

  /** Writes the rate the main mix plays at, as a boomerang turning round does. */
  turn(rate: number): void {
    this.own = true;
    try {
      this.clock.rate = rate;
    } finally {
      this.own = false;
    }
  }

  /**
   * Plays the mix to frame timestamp `now` at its rate below 0: the mix replays its tape backward,
   * and the frame shown follows where its clock reads. The scene gets no input on the way back,
   * which would branch the tape there.
   */
  reverse(now: number): { frame: Frame<I, O>; t: number } {
    const m = this.main.mix;
    this.own = true;
    try {
      this.attached?.moving?.(false);
      if (this.needsRebase) this.clock.rebase();
      this.needsRebase = false;
      const was = m.now;
      this.clock.sync(now);
      if (m.now !== was) this.held = false;
      this.lastRaf = now;
      this.sampleAt = now;
      this.follow(m.now);
    } finally {
      this.own = false;
    }
    return { frame: this.frame(), t: Math.max(0, m.now - (this.nows[this.k]?.lead ?? 0)) };
  }

  /** Tells the scene it stopped moving, as a pause does, so it hushes what it set sounding. */
  halt(): void {
    this.needsRebase = true;
    this.attached?.moving?.(false);
  }

  /**
   * Calls `fn` when something other than this player wakes the mix: a debugger taking its clock,
   * or setting it going, while the explainer is paused. Returns a function that stops listening.
   */
  onWoken(fn: () => void): () => void {
    if (this.closed) return () => {};
    const off = this.main.mix.onWake(() => {
      if (!this.own) fn();
    });
    this.cleanup.push(off);
    return () => {
      const i = this.cleanup.indexOf(off);
      if (i >= 0) this.cleanup.splice(i, 1);
      off();
    };
  }

  /**
   * Calls `fn` when something other than this player seeks the clock, as a debugger does while the
   * explainer is paused. Returns a function that stops listening.
   */
  onSought(fn: () => void): () => void {
    if (this.closed) return () => {};
    const off = this.clock.onSeek(() => {
      if (!this.own) fn();
    });
    this.cleanup.push(off);
    return () => {
      const i = this.cleanup.indexOf(off);
      if (i >= 0) this.cleanup.splice(i, 1);
      off();
    };
  }

  /**
   * The frame the mix is at, where a debugger moved it since the last frame this player played;
   * null where it is where the player left it.
   */
  moved(): Frame<I, O> | null {
    // A hidden frame keeps no clock of its own: the mix stands where the last synced frame left it.
    const kept = this.lastNow(this.k);
    const now = this.main.mix.now;
    if (Number.isNaN(now)) return null;
    if (!this.sought && (kept === undefined || Math.abs(now - kept.now) <= 0.5)) return null;
    this.attached?.moving?.(false);
    this.follow(now);
    const frame = this.frame();
    const lead = this.nows[this.k]?.lead;
    return lead === undefined ? frame : { ...frame, t: this.timeAt(now, lead, frame.t) };
  }

  private frame(): Frame<I, O> {
    const ledger = this.scene.ledger;
    const weights = ledger
      ? this.main.handles.map((h) => h.weightOf(ledger.subject(this.subjects)))
      : [];
    return {
      t: Math.max(0, this.k) * FRAME,
      now: this.main.mix.now,
      subjects: this.subjects,
      // Copies, so a frame kept stays as it was when later frames are played.
      poses: this.poses.slice(),
      voices: this.voices,
      alone: this.alone.slice(),
      handles: this.main.handles,
      weights,
      history: this.history.slice(-Math.max(HISTORY, Math.ceil((this.end ?? 0) / FRAME) + 1)),
      hidden: this.hidden,
    };
  }

  /** Plays one frame on; false where the mix was found elsewhere and the player followed it. */
  private step(): boolean {
    const k = this.k + 1;
    const t = k * FRAME;
    const held = this.held;
    const previous = this.reached;
    this.k = k;
    // A hidden frame passes on the host's clock too; only the sync is missing.
    this.sampleAt += FRAME;
    if (this.hiddenAt(k)) {
      this.hidden = true;
      this.keep(t);
      return true;
    }
    this.hidden = false;
    const before = this.lastNow(k - 1);
    const previousFrame = before?.k ?? -1;
    const ran = !held && this.due(k, previousFrame, previous, false);
    const was = this.main.mix.now;
    if (!held) this.scene.beforeSync?.(t, this.config);
    this.clock.sync(this.sampleAt);
    this.seqs[k] = this.main.mix.seq;
    const moved = this.main.mix.now !== was;
    if (moved) this.held = false;
    else if (!Number.isNaN(was)) this.held = true;
    const now = this.main.mix.now;
    const lead = this.nows[k]?.lead ?? (ran || before === undefined ? now - t : before.lead);
    if (frameOf(now - lead) !== k) return this.follow(now);
    this.nows[k] = { now, lead };
    if (moved) {
      // When the clock is released, run the events the held frame could not accept.
      if (held) {
        this.scene.beforeSync?.(t, this.config);
        this.due(k, previousFrame, previous, false);
      }
      if (this.due(k, previousFrame, previous, true, lead)) this.seqs[k] = this.main.mix.seq;
      this.reached = Math.max(this.reached, k);
    }
    // The tape replays the mark where a seek back went before it; announced again only where a
    // later call cut that branch off.
    if (moved) this.placeEnd(k, this.sampleAt + (this.end ?? 0) - t);
    this.read(t);
    this.keep(t);
    return true;
  }

  private placeEnd(k: number, at: number): void {
    if (!this.unmarked || this.end === null || k < this.endFrame) return;
    this.unmarked = false;
    if (!this.marked()) this.main.mix.announce('end', { at });
  }

  /** Whether the main mix holds the `end` mark this player announces. */
  private marked(): boolean {
    return this.main.mix
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .some((m) => m.voice === undefined && m.name === 'end');
  }

  /**
   * Runs the events due in this phase of frame `k`; true where any ran. Past the furthest frame
   * played, that is every event since it, so one a debugger's seek jumped over runs late rather than
   * never; that bound is the top an earlier frame used, so none runs twice. On a frame played
   * before, the tape replays the rest, and only those it does not keep run again.
   */
  private due(k: number, previous: number, reached: number, afterSync: boolean, lead = 0): boolean {
    const t = k * FRAME;

    let ran = false;
    for (const e of this.events) {
      const from = (e.replays ? Math.min(previous, reached) : reached) * FRAME;
      if (Boolean(e.afterSync) !== afterSync || e.at <= from || e.at > t) continue;
      ran = true;
      e.run(this.main.mix, this.main.handles, undefined, lead + e.at);
      this.solos.forEach((solo, i) => {
        const only = this.main.handles.map((_, j) => (j === i ? solo.handles[0] : inert));
        e.run(solo.mix, only as Handle[], i, lead + e.at);
      });
    }
    return ran;
  }

  /**
   * The last frame at or before `k` that synced, and where the mix's clock stood then; `held`, the
   * last a seek can still go to.
   */
  private lastNow(k: number, held = false): ({ k: number } & Nows[number]) | undefined {
    for (let j = k; j >= 0; j--) {
      const kept = this.nows[j];
      if (kept !== undefined && (!held || this.keeps(j))) return { k: j, ...kept };
    }
    return undefined;
  }

  /**
   * Moves the player to the frame the mix's clock says, after a debugger moved it. The lead is the
   * one in effect where the mix now is, and stays: a mix a debugger slowed lands mid-frame, and
   * taking that as the frame's start would drop the part-frame it ran on every frame it is followed.
   */
  private follow(now: number): false {
    // Run back to before every frame it keeps, it is under the first one's.
    let lead = this.nows.find((kept) => kept !== undefined)?.lead ?? 0;
    const seq = this.main.mix.seq;
    for (let j = this.seqs.length - 1; j >= 0; j--) {
      const kept = this.nows[j];
      const saved = this.seqs[j];
      if (saved !== undefined && saved <= seq && kept !== undefined && kept.now <= now + 0.5) {
        lead = kept.lead;
        break;
      }
    }
    const k = Math.max(0, frameOf(now - lead));
    if (this.sought) {
      const own = this.own;
      this.own = true;
      try {
        this.switches.restore();
      } finally {
        this.own = own;
      }
    }
    this.sought = false;
    this.forget(k);
    this.k = k;
    this.hidden = this.hiddenAt(k);
    const t = k * FRAME;
    this.history = this.history.filter((h) => h.k < k);
    if (this.hidden) {
      const kept = this.lastNow(k - 1, true);
      const seq = kept === undefined ? undefined : this.seqs[kept.k];
      if (kept === undefined || seq === undefined) this.fresh(k);
      else this.read(kept.k * FRAME, true, seq);
      this.keep(t, kept?.now ?? Number.NaN);
    } else {
      this.nows[k] = { now, lead };
      this.seqs[k] = this.main.mix.seq;
      this.read(t, true);
      this.keep(t, now, this.timeAt(now, lead, t));
    }
    return false;
  }

  /**
   * Seeks every mix back to frame `k`, or to the last one before it that synced and is still held.
   * Where none before it synced, as where the host hid the first frames, the mixes go to the first
   * that did, and the frames up to it show as a fresh run shows them.
   */
  private back(k: number): void {
    const last = this.stalled ? undefined : this.seekKept(k);
    const main = this.main.mix;
    if (last === undefined) {
      if (!Number.isNaN(main.now)) {
        this.follow(main.now);
        return;
      }
      this.sampleAt = (k + 1) * FRAME;
      this.k = k;
      this.hidden = this.hiddenAt(k);
      this.fresh(k);
      return;
    }
    this.stalled = Math.abs(main.now - last.now) > 0.5;
    if (this.stalled || (last.k > k && this.lastNow(k) !== undefined)) {
      this.follow(main.now);
      return;
    }
    this.forget(last.k);
    this.switches.restore();
    this.seqs[last.k] = main.seq;
    if (this.end !== null) this.unmarked = true;
    this.sampleAt = main.timestamp + (k - last.k) * FRAME;
    this.k = k;
    this.hidden = this.hiddenAt(k);
    if (last.k > k) {
      this.fresh(k);
      return;
    }
    if (last.k < k && !this.hidden) {
      const t = k * FRAME;
      this.clock.seek(last.lead + t);
      this.nows[k] = { now: main.now, lead: last.lead };
      this.seqs[k] = main.seq;
      this.sampleAt = main.timestamp;
      this.read(t, true);
      this.keep(t);
      return;
    }
    this.read(last.k * FRAME, true);
    // At hidden frames, the trace holds what the last synced frame showed.
    for (let j = last.k + 1; j <= k; j++) this.keep(j * FRAME);
  }

  /** The closest retained frame at or before the request, or the first still in memory. */
  private seekKept(k: number): ({ k: number } & Nows[number]) | undefined {
    for (;;) {
      const index = this.lastNow(k, true)?.k ?? this.nows.findIndex((_, j) => this.keeps(j));
      const kept = this.nows[index];
      const seq = this.seqs[index];
      if (kept === undefined || seq === undefined) return undefined;
      try {
        this.clock.seek({ frame: seq });
        return { ...kept, k: index };
      } catch (error) {
        // A long pause at one mix time can age out a sequence without moving the horizon.
        if (
          !(error instanceof Error) ||
          !error.message.startsWith(`blits: frame ${seq} is not one this mix's history holds:`)
        )
          throw error;
        this.seqs[index] = undefined;
      }
    }
  }

  private keeps(k: number): boolean {
    const kept = this.nows[k];
    return this.seqs[k] !== undefined && kept !== undefined && kept.now >= this.main.mix.horizon;
  }

  /** Shows frame `k`, before any frame synced, as a fresh run shows it: nothing probed yet. */
  private fresh(k: number): void {
    this.poses = this.subjects.map(() => ({}) as O);
    this.alone = this.voices.map(() => ({}) as O);
    this.history = this.history.filter((h) => h.k <= k);
  }

  /** Whether the host gets no frame `k`: a hidden tab, as `syncing` models it. */
  private hiddenAt(k: number): boolean {
    return !!this.scene.syncing && !this.scene.syncing(k * FRAME, this.config);
  }

  /** Lets go of what was kept after frame `k`: a seek back to it replaces those frames. */
  private forget(k: number): void {
    this.nows.length = Math.min(this.nows.length, k + 1);
    this.seqs.length = Math.min(this.seqs.length, k + 1);
    this.history = this.history.filter((h) => h.k <= k);
  }

  /**
   * Probes each subject the host asks about at `t`. After a move, one it does not ask about shows
   * what it did the last frame it was asked about, read back through `project`.
   */
  private read(t: number, moved = false, frame?: number): void {
    const { scene, config } = this;
    const main = frame === undefined ? this.main.mix : this.main.mix.project({ frame });
    this.subjects.forEach((s, i) => {
      if (!scene.probing || scene.probing(t, s, config)) {
        this.poses[i] = main.probe(s, {} as O);
        return;
      }
      if (!moved) return;
      for (let j = Math.floor(t / FRAME + 1e-6) - 1; j >= 0; j--) {
        const seq = this.seqs[j];
        if (seq === undefined || !this.keeps(j) || !scene.probing(j * FRAME, s, config)) continue;
        this.poses[i] = this.main.mix.project({ frame: seq }).probe(s, {} as O);
        return;
      }
      // Never asked about by then: the empty pose a fresh run shows.
      this.poses[i] = {} as O;
    });
    if (scene.ledger) {
      const focus = scene.ledger.subject(this.subjects);
      this.solos.forEach((solo, i) => {
        const source = frame === undefined ? solo.mix : solo.mix.project({ frame });
        this.alone[i] = source.probe(focus, {} as O);
      });
    }
  }

  private timeAt(now: number, lead: number, frame: number): number {
    const t = Math.max(0, now - lead);
    return Math.abs(t - frame) < 1e-6 ? frame : t;
  }

  private keep(t: number, now = this.main.mix.now, at = t): void {
    if (!this.scene.record) return;
    this.history.push({
      k: frameOf(t),
      t: at,
      values: this.scene.record(
        {
          t: at,
          now,
          subjects: this.subjects,
          poses: this.poses,
          alone: this.alone,
        },
        this.config,
      ),
    });
  }
}

/** The frame explainer time `t` falls in. */
const frameOf = (t: number): number => Math.floor(t / FRAME + 1e-6);
