import type { Handle, Mix, Watched } from '@msb235/blits';
import { mix, transport, watched } from '@msb235/blits';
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
import { isOn, VoiceSwitches } from './voice-switches';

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

/** Where the player stands, on a frame that synced or a hidden one. */
interface Stand {
  /** How far the mix's clock runs ahead of the explainer's. */
  lead: number;
  /** Explainer time. On a hidden frame the mix's clock is still where the last synced frame left it. */
  t: number;
}

/**
 * A call on the mix's tape: its stamp there and the stamp of the call before it, which tell it from
 * a call on another branch, as the tape gives its entries no ids.
 */
interface Entry {
  stamp: number;
  after: number | undefined;
}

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
  /** The voices, by name, to start with switched off. */
  off?: ReadonlySet<string>;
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
  private ledgerSubject: I | undefined;
  private readonly voices: VoiceDef<I, O>[];
  private readonly events: SceneEvent<I, O>[];
  /** The events not known to be behind the mix, which each frame looks through; a move back opens all. */
  private open: SceneEvent<I, O>[];
  /** What each event run left on the tape; null where it left nothing a seek back could undo. */
  private readonly made = new Map<SceneEvent<I, O>, Entry | null>();
  private readonly nows: Nows = [];
  private poses: O[];
  private alone: O[];
  private hidden = false;
  /** Every frame's `record` this run, so a seek back can show the trace as it stood. */
  /** `k` is the frame each entry was kept for; `t` the explainer time its poses were read at. */
  private history: { k: number; t: number; values: number[] }[] = [];
  /** The frame shown, as a count of `FRAME`s from 0; -1 before the first. */
  private k = -1;
  private stand: Stand = { lead: 0, t: 0 };
  /** Which way the mix's clock last ran: at rate 0 it keeps the direction it had. */
  private way: 1 | -1 = 1;
  private needsRebase = true;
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
   * Set where something else woke the main mix, until a sync moves it: a debugger that held it and
   * let go rebased it, so the next sync leaves its time where it stood.
   */
  private woken = false;
  /** The main mix as a debugger sees it, which says whether one holds its clock; none for an unlisted run. */
  private readonly watch: Watched | undefined;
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
  /** Set until the `end` mark is announced behind the mix, and again by a move back. */
  private unmarked: boolean;
  /** The announcement on the tape, once made. */
  private marked: Entry | null | undefined;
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
    this.ledgerSubject = scene.ledger?.subject(this.subjects);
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
          this.reopen();
        }),
      );
      this.cleanup.push(
        this.main.mix.onWake(() => {
          if (!this.own) this.woken = true;
        }),
      );
      for (const name of opts.off ?? []) this.switch(name, false);
      this.watch = watched()
        .entries()
        .find((e) => (e.mix as unknown) === this.main.mix);
      if (!listed) for (const p of [this.main, ...this.solos]) p.mix.close();
      this.events = (scene.events?.(config) ?? [])
        .filter((e) => e.at <= opts.duration)
        .sort((a, b) => a.at - b.at);
      this.open = this.events.slice();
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
    this.setGain(1);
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
   * frame by frame whatever the mix's rate is, and writes none on the way: that would cut off the
   * calls the tape holds ahead, such as a voice switched off there.
   */
  seek(t: number, preserveRate = false): { frame: Frame<I, O>; t: number } {
    const m = this.main.mix;
    const { rate, now } = m;
    try {
      return this.seekFrame(t);
    } finally {
      if (preserveRate && (m.now < now || m.rate !== rate)) this.turn(rate);
    }
  }

  private seekFrame(t: number): { frame: Frame<I, O>; t: number } {
    const frame = this.at(t);
    const kept = this.nows[this.k];
    const m = this.main.mix;
    if (this.hidden || this.held || kept === undefined || frameOf(t) !== this.k) {
      return { frame, t: this.stand.t };
    }
    const to = kept.lead + t;
    if (to < m.horizon || Math.abs(m.now - to) <= 1e-6) {
      return { frame, t: this.stand.t };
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
        this.stand = { lead: kept.lead, t };
        const slot = this.k * FRAME;
        this.read(slot, true);
        this.keep(slot, now, t);
      }
      return { frame: this.frame(), t: this.stand.t };
    } finally {
      this.own = false;
    }
  }

  /**
   * Plays at a browser frame timestamp and reads the elapsed time from the mix. A scene may
   * model a hidden tab by skipping some syncs while leaving host time running.
   */
  sync(timestamp: number): { frame: Frame<I, O>; t: number } {
    this.setGain(1);
    if (this.k < 0) this.at(0);
    const m = this.main.mix;
    this.catchUp();
    this.own = true;
    try {
      if (this.needsRebase && this.hidden && !this.held && Number.isFinite(m.timestamp)) {
        // A pause does not count, but the part of the simulated gap played before it does.
        const gap = m.when(this.stand.lead + this.stand.t) - m.timestamp;
        this.clock.rebase();
        this.clock.sync(timestamp - (Number.isFinite(gap) ? Math.max(0, gap) : 0));
        this.needsRebase = false;
      }
      const previous = this.lastNow(this.k);
      const anchored = this.needsRebase && previous !== undefined;
      const predicted = anchored ? previous.now : m.time(timestamp);
      const planned = Number.isFinite(predicted) ? predicted - this.stand.lead : 0;
      if (!anchored) this.attached?.moving?.(m.rate > 0 && !this.held);
      const k = Math.max(this.k, frameOf(planned));
      this.advance(k, timestamp, predicted, planned, anchored);
      this.needsRebase = false;
      return { frame: this.frame(), t: this.stand.t };
    } finally {
      this.own = false;
    }
  }

  /** Switches live contributions on the main and solo mixes while keeping their clocks. */
  setVoiceEnabled(name: string, on: boolean): Frame<I, O> {
    this.setGain(1);
    this.own = true;
    try {
      this.switch(name, on);
      if (this.k >= 0) {
        this.forget(this.k);
        const t = this.k * FRAME;
        this.seqs[this.k] = this.main.mix.seq;
        this.read(t, true);
        this.keep(t, this.main.mix.now, this.hidden ? t : this.stand.t);
      }
      return this.frame();
    } finally {
      this.own = false;
    }
  }

  private switch(name: string, on: boolean): void {
    this.voices.forEach((voice, i) => {
      if (voice.name !== name) return;
      this.switches.set(this.main.handles[i] as Handle, on);
      const solo = this.solos[i]?.handles[0];
      if (solo) this.switches.set(solo, on);
    });
  }

  /** Whether each voice is switched on as the mix stands, by name. */
  get switched(): Map<string, boolean> {
    const on = new Map<string, boolean>();
    this.voices.forEach(({ name }, i) => {
      on.set(name, on.get(name) === true || isOn(this.main.handles[i] as Handle));
    });
    return on;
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
    return this.main.mix.now - this.stand.lead;
  }

  /** The frame timestamp the mix reaches explainer time `t` at, ahead of it; Infinity where it never does. */
  when(t: number): number {
    this.catchUp();
    return this.clock.when(this.stand.lead + t);
  }

  /**
   * Whether the mix ran back to the earliest moment it keeps, where its rate reads 0 as a pause's
   * does.
   */
  get spent(): boolean {
    const m = this.main.mix;
    return m.rate === 0 && m.now <= m.horizon + 1e-6;
  }

  /** Whether a debugger holds the mix's clock, or just let it go, so a sync may leave it where it stands. */
  get holding(): boolean {
    return this.held || this.woken;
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
      if (m.now !== was && !this.held) this.woken = false;
      this.follow(m.now);
    } finally {
      this.own = false;
    }
    return { frame: this.frame(), t: this.stand.t };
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
    this.setGain(1);
    this.attached?.moving?.(false);
    this.follow(now);
    return this.frame();
  }

  private setGain(gain: number): void {
    if (this.main.mix.gain === gain) return;
    const own = this.own;
    this.own = true;
    try {
      this.main.mix.gain = gain;
      for (const solo of this.solos) solo.mix.gain = gain;
    } finally {
      this.own = own;
    }
  }

  /** Keeps the held fold, including the panel's view of it, at the ramp's current gain. */
  settled(frame: Frame<I, O>, gain: number): Frame<I, O> {
    if (this.closed || this.k < 0) return frame;
    this.setGain(gain);
    if (gain === 1) return frame;
    const kept = this.hidden ? this.lastNow(this.k, true) : undefined;
    if (this.hidden && kept === undefined) return frame;
    const poses = this.poses;
    const alone = this.alone;
    try {
      this.poses = poses.slice();
      this.alone = alone.slice();
      // A faded fold must not record band crossings or write state into the run.
      const seq = kept ? this.seqs[kept.k] : this.main.mix.seq;
      this.read((kept?.k ?? this.k) * FRAME, true, seq);
      return {
        ...frame,
        fade: gain,
        poses: this.poses,
        alone: this.alone,
        // Projections keep their weights to themselves. Gain multiplies the sampled weights.
        weights: frame.weights.map((weight) => weight * gain),
        past: (ms) => this.atPlayedGain(() => frame.past(ms)),
      };
    } finally {
      this.poses = poses;
      this.alone = alone;
    }
  }

  /** Reads played values during a held fade, then restores the gain the panel displays. */
  atPlayedGain<T>(read: () => T): T {
    const gain = this.main.mix.gain;
    if (gain === 1 || this.closed) return read();
    const own = this.own;
    this.own = true;
    try {
      this.main.mix.gain = 1;
      return read();
    } finally {
      this.main.mix.gain = gain;
      this.own = own;
    }
  }

  /** Changes what the ledger reads without moving the run or rewriting its history. */
  setLedgerSubject(frame: Frame<I, O>, subject: I): Frame<I, O> {
    if (this.closed || subject === this.ledgerSubject) return frame;
    this.setGain(1);
    this.ledgerSubject = subject;
    const kept = this.hidden ? this.lastNow(this.k, true) : undefined;
    if (this.k >= 0 && (!this.hidden || kept)) this.readSolos(kept && this.seqs[kept.k]);
    return { ...frame, alone: this.alone.slice(), weights: this.weights() };
  }

  private weights(): number[] {
    const ledger = this.scene.ledger;
    if (!ledger) return [];
    const focus = this.ledgerSubject as I;
    return this.main.handles.map((h) => h.weightOf(focus));
  }

  private frame(): Frame<I, O> {
    const weights = this.weights();
    // Copies, so a frame kept stays as it was when later frames are played.
    const poses = this.poses.slice();
    const { now, rate } = this.main.mix;
    if (rate !== 0) this.way = rate < 0 ? -1 : 1;
    const { way } = this;
    return {
      t: this.hidden ? Math.max(0, this.k) * FRAME : this.stand.t,
      now,
      subjects: this.subjects,
      poses,
      played: poses,
      past: (ms) => this.posesAt(now - way * ms),
      voices: this.voices,
      alone: this.alone.slice(),
      handles: this.main.handles,
      on: this.main.handles.map(isOn),
      weights,
      history: this.history.slice(-Math.max(HISTORY, Math.ceil((this.end ?? 0) / FRAME) + 1)),
      hidden: this.hidden,
    };
  }

  /** The folded pose per subject at mix time `at`, where that is in the run and history holds it. */
  private posesAt(at: number): O[] | undefined {
    const m = this.main.mix;
    const start = this.nows.find((kept) => kept !== undefined)?.now;
    if (this.end === null || start === undefined || !(at >= m.horizon)) return undefined;
    if (at < start - 1e-6 || at > this.stand.lead + this.end + 1e-6) return undefined;
    const then = m.project(at);
    return this.subjects.map((s) => then.probe(s, {} as O));
  }

  /** Whether a debugger holds the mix's clock, so a call made on it waits, and a seek does not land. */
  private get held(): boolean {
    return this.watch?.held === true;
  }

  /**
   * Plays one sample frame on, whatever rate the mix is at; false where the mix was found elsewhere
   * and the player followed it.
   */
  private step(): boolean {
    const m = this.main.mix;
    const k = this.k + 1;
    const t = k * FRAME;
    // The first sync, at the frame's own time, so the mix's clock reads the explainer's.
    if (Number.isNaN(m.now)) return this.advance(k, t, Number.NaN, t);
    const target = this.stand.lead + t;
    const at = m.when(target);
    // At a rate of 0 or below no sync gets there, and the frame is sought.
    return this.advance(k, Number.isFinite(at) ? at : m.timestamp, target, t, false, target);
  }

  /**
   * Plays frame `k`, or shows it hidden, by syncing at `timestamp`. There the mix's clock should
   * read `predicted`, and the explainer's `planned`. `anchored` leaves the time since the last sync
   * out. `target` is the mix time a sample frame has to land on, sought where the sync did not get
   * there. False where the mix was found elsewhere, and the player followed it.
   */
  private advance(
    k: number,
    timestamp: number,
    predicted: number,
    planned: number,
    anchored = false,
    target?: number,
  ): boolean {
    const m = this.main.mix;
    const t = k * FRAME;
    const { held } = this;
    const previous = this.lastNow(this.k);
    const previousFrame = previous?.k ?? -1;
    this.k = k;
    // A debugger holding the mix can step it while the scene models missing frames.
    if (!held && this.hiddenAt(k)) {
      this.hidden = true;
      this.stand = { lead: this.stand.lead, t: Math.max(t, planned) };
      this.keep(t);
      return true;
    }
    this.hidden = false;
    const ran = held ? undefined : this.due(k, previousFrame, false);
    const was = m.now;
    if (!held) this.scene.beforeSync?.(t, this.config);
    if (anchored) this.clock.rebase();
    this.clock.sync(timestamp);
    if (m.now !== was && !held) this.woken = false;
    // A scene that rebased has left the time out, and so has one still where it was at a rate above 0.
    const stood = ran === 'untaped' || (m.now === was && m.rate > 0);
    if (target !== undefined && !held && !stood && this.end !== null && off(m.now, target))
      this.clock.seek(target);
    const now = m.now;
    const changedByScene = ran !== undefined && off(now, predicted);
    const lead = previous === undefined || changedByScene ? now - planned : this.stand.lead;
    if (held || frameOf(now - lead) !== k) return this.follow(now);
    this.nows[k] = { now, lead };
    this.seqs[k] = m.seq;
    this.stand = { lead, t: this.timeAt(now, lead, t) };
    if (this.due(k, previousFrame, true, lead) !== undefined) this.seqs[k] = m.seq;
    this.placeEnd(k, lead);
    this.read(t);
    // Plotted at the time the poses were read, not the frame's grid time, or a trace kinks.
    this.keep(t, now, this.stand.t);
    return true;
  }

  /**
   * Announces where the run ends, once the mix is on its way there: at rate 0 or below it is not.
   * The engine keeps a mark at its host time, so a rate changed after this leaves it where it was.
   */
  private placeEnd(k: number, lead: number): void {
    if (!this.unmarked || this.end === null || k < this.endFrame) return;
    // The tape replays the mark where a seek back went before it; announced again only where a
    // later call cut that branch off.
    const stands = this.standing(this.marked);
    if (stands === 'gone') {
      const at = this.main.mix.when(lead + this.end);
      if (!Number.isFinite(at)) return;
      this.marked = this.record(() => this.main.mix.announce('end', { at }));
    }
    this.unmarked = stands === 'ahead';
  }

  /**
   * Runs the events due in this phase of frame `k`, any one a seek jumped over late rather than
   * never. One the tape's path still holds is the tape's to make again; one whose branch a later
   * call cut off runs again, and so does one the tape does not keep, each time it is passed. Says
   * whether any ran, and whether one was of the kind the tape does not keep, as a rebase is.
   */
  private due(
    k: number,
    previous: number,
    afterSync: boolean,
    lead = 0,
  ): 'taped' | 'untaped' | undefined {
    const t = k * FRAME;
    let ran: 'taped' | 'untaped' | undefined;
    for (let i = 0; i < this.open.length; ) {
      const e = this.open[i] as SceneEvent<I, O>;
      if (e.at > t) break;
      if (Boolean(e.afterSync) !== afterSync) {
        i++;
        continue;
      }
      const passed = e.at <= previous * FRAME;
      const stands = e.replays && !passed ? 'gone' : this.standing(this.made.get(e));
      if (stands === 'ahead') {
        i++;
        continue;
      }
      if (stands === 'gone') {
        ran = e.replays ? 'untaped' : (ran ?? 'taped');
        const run = () => this.run(e, lead + e.at);
        if (e.replays) {
          run();
          this.made.set(e, null);
        } else this.made.set(e, this.record(run));
      }
      this.open.splice(i, 1);
    }
    return ran;
  }

  private run(e: SceneEvent<I, O>, at: number): void {
    e.run(this.main.mix, this.main.handles, undefined, at);
    this.solos.forEach((solo, i) => {
      const only = this.main.handles.map((_, j) => (j === i ? solo.handles[0] : inert));
      e.run(solo.mix, only as Handle[], i, at);
    });
  }

  /** Has every event and the `end` mark looked for on the tape again, once the mix has moved back. */
  private reopen(): void {
    if (this.open.length !== this.events.length) this.open = this.events.slice();
    this.unmarked = this.end !== null;
  }

  /**
   * Runs `fn` and returns the last call it left on the tape, an empty one where it made none. Null
   * where no seek back can undo it: with no tape, or before the first sync.
   */
  private record(fn: () => void): Entry | null {
    const { tape, now } = this.main.mix;
    if (tape === undefined || Number.isNaN(now)) {
      fn();
      return null;
    }
    const last = (): Entry | undefined => {
      const i = tape.undoDepth() - 1;
      const stamp = tape.timestampAt(i);
      return stamp === undefined ? undefined : { stamp, after: tape.timestampAt(i - 1) };
    };
    const before = last();
    fn();
    const after = last();
    if (after !== undefined && after.stamp !== before?.stamp) return after;
    this.main.mix.call('scene event', () => {});
    return last() ?? null;
  }

  /**
   * Where a recorded call stands: behind the mix, ahead on the tape's path to be made again there,
   * or gone, never made or on a branch since cut off. One pruned with age is behind.
   */
  private standing(entry: Entry | null | undefined): 'behind' | 'ahead' | 'gone' {
    if (entry === undefined) return 'gone';
    const { tape } = this.main.mix;
    const oldest = tape?.timestampAt(0);
    if (entry === null || tape === undefined || oldest === undefined || entry.stamp < oldest)
      return 'behind';
    const i = tape.depthAt(entry.stamp) - 1;
    if (tape.timestampAt(i) !== entry.stamp) return 'gone';
    // The first left on the tape has lost the call before it with age.
    if (i > 0 && tape.timestampAt(i - 1) !== entry.after) return 'gone';
    return i < tape.undoDepth() ? 'behind' : 'ahead';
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
    let lead = this.nows.find((kept) => kept !== undefined)?.lead ?? this.stand.lead;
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
    this.sought = false;
    if (k < this.k) this.reopen();
    this.forget(k);
    this.k = k;
    this.hidden = this.hiddenAt(k);
    const t = k * FRAME;
    this.stand = { lead, t: this.timeAt(now, lead, t) };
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
      this.keep(t, now, this.stand.t);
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
      this.k = k;
      this.stand = { lead: 0, t: k * FRAME };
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
    this.seqs[last.k] = main.seq;
    this.k = k;
    this.stand = { lead: last.lead, t: k * FRAME };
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
    if (scene.ledger) this.readSolos(frame);
  }

  private readSolos(frame?: number): void {
    const focus = this.ledgerSubject as I;
    this.solos.forEach((solo, i) => {
      const source = frame === undefined ? solo.mix : solo.mix.project({ frame });
      this.alone[i] = source.probe(focus, {} as O);
    });
  }

  private timeAt(now: number, lead: number, frame: number): number {
    const t = Math.max(0, now - lead);
    return Math.abs(t - frame) < 1e-6 ? frame : t;
  }

  /** Records frame `t` in the trace, in place of what was recorded for it before. */
  private keep(t: number, now = this.main.mix.now, at = t): void {
    if (!this.scene.record) return;
    if (this.history.at(-1)?.k === frameOf(t)) this.history.pop();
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

/** Whether a clock at `now` is not at `to`, beyond rounding. */
const off = (now: number, to: number): boolean => Math.abs(now - to) > 1e-6;

/** The frame explainer time `t` falls in. */
export const frameOf = (t: number): number => Math.floor(t / FRAME + 1e-6);
