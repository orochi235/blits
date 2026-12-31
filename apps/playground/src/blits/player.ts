import type { Doubt, Handle, Mix, Patch } from '@msb235/blits';
import { type Built, close } from './compile';
import type { Level } from './composition';
import { EventLog } from './events';
import type { Scope } from './expr';
import { movedElsewhere } from './follow';
import { FRAME } from './frame';
import { COLOR_AXES, type Mixed } from './kit';
import { rememberAnnouncements } from './placed';
import {
  type Columns,
  columnsFor,
  type FrameSample,
  sampleOf,
  scratchFor,
  tryPull,
} from './playerColumns';
import { type Act, coalesceHold, cutBranch, type Op, prefixThrough } from './playerOps';
import { namesAround } from './pointer';
import type { Subject } from './stage';
import { Staging } from './staging';
import { noteClock } from './timingClock';

export { type Columns, copied, tryPull } from './playerColumns';

/** How much history the picked subject keeps, ms of score time. */
export const WINDOW = 3000;

/** The picked subject at one frame: the mix's pose, each voice's solo pose, each voice's and group's `weightOf`. */
interface Sample extends FrameSample {
  t: number;
}

export interface History {
  picked: number | null;
  samples: readonly Sample[];
}

/**
 * How the player moves back: `replay` rebuilds and plays again from 0 what the host did, syncing at
 * the same times, so a scrub shows what playback showed; `seek` calls blits' `seek`, which restores
 * from history and is as sure as it says.
 */
export type SeekBy = 'replay' | 'seek';

/** A gap between two syncs longer than this, ms, is a stall (a hidden tab), which `rebase` takes out. */
const STALL_MS = 250;
export class Player {
  built: Built;
  /** Where the score stands: the transport's mix time, never below 0. */
  t = 0;
  // Score ms of the loops played before this one, so the plots run on past a lap instead of starting over.
  private lapped = 0;
  seekBy: SeekBy = 'seek';
  /** What the full mix booked and sent since it was last built. */
  readonly events = new EventLog();
  columns: Columns;
  /** Color stride of the last complete frame. */
  colorAxes = COLOR_AXES;
  // What the host did since the transport was made, which a replay does again; cut back on a seek back.
  private ops: Op[] = [];
  // Host time at the last sync; it only goes forward, even across a seek.
  private lastHost = 0;
  // Where the transport's clock stood after the player's last sync of it; null before the first.
  private lastNow: number | null = null;
  private follows = false;
  private offClock: (() => void) | undefined;
  // A rebase waits in the transport until the next sync, whatever ops come between.
  private rebased = false;
  private scratch: ReturnType<typeof scratchFor>;
  private soloScratch: Columns;
  private capacity = COLOR_AXES;
  // Slider moves outlive a rebuild: a replay plays them at their current value.
  private slid = new Map<string, number>();
  private authored: Map<string, number> | null = null;
  private readonly staging = new Staging();
  private playbackGain = 1;
  private reducedGain = 1;
  private liveTimes: number[] = [];
  // Where the stage's pointer last was, in dots, which a rebuild's `around` circles start at.
  private at: { x: number; y: number } | null = null;
  private picked: number | null = null;
  private samples: Sample[] = [];
  private history: History = { picked: null, samples: [] };
  private readonly listeners = new Set<() => void>();
  private isListed: boolean;

  static columnsFor = columnsFor;

  constructor(
    /** Compiles the composition; `listed` says whether its mixes go on the debug panel's list. */
    private readonly build: (listed: boolean) => Built,
    readonly subjects: readonly Subject[],
    /**
     * The composition's levels; `from`, a player this one replaces, hands over its sliders, what
     * its host did, and its booker tag. `listed: false` keeps its mixes off the debug panel until
     * `list(true)`, for a player made during a render, which React may throw away.
     */
    init?: { levels: readonly Level[]; from?: Player | null; listed?: boolean; length?: number },
  ) {
    this.columns = columnsFor(subjects.length);
    this.scratch = scratchFor(subjects.length);
    this.soloScratch = columnsFor(subjects.length);
    this.isListed = init?.listed ?? true;
    const from = init?.from;
    if (from) {
      from.takeOutsideMove();
      this.at = from.at;
      this.events.inherit(from.events);
      this.slid = new Map(from.slid);
      this.authored = from.authored && new Map(from.authored);
      this.seekBy = from.seekBy;
    }
    if (init) this.author(init.levels);
    this.built = this.fresh();
    if (from) this.replay(from.ops, Math.min(from.t, init?.length ?? Infinity), from.lastHost);
    else this.apply({ kind: 'sync', at: 0 });
    this.emit();
  }

  /**
   * Puts the mixes on the debug panel's list, rebuilding where the score stands, or takes them off
   * it for good: a player unlisted is done with, as when a component unmounts.
   */
  list(on: boolean): void {
    if (on === this.isListed) return;
    this.isListed = on;
    if (on) this.rebuild();
    else {
      this.events.detach();
      this.offClock?.();
      close(this.built);
    }
  }

  /** Plays one frame: syncs the transport at host time `now`, the animation frame's. */
  sync(now: number): void {
    this.takeOutsideMove();
    if (now - this.lastHost > STALL_MS) this.apply({ kind: 'rebase' });
    this.apply({ kind: 'sync', at: Math.max(now, this.lastHost) });
    this.emit();
  }

  /** Takes the time since the last sync off the clock, as playing resumes after a pause. */
  rebase(): void {
    this.takeOutsideMove();
    this.apply({ kind: 'rebase' });
  }

  /** The transport's rate: the playground's speed, which the debug panel shows and sets too. */
  get rate(): number {
    return this.built.transport.rate;
  }

  /** Sets the rate, ramping it there over `over` ms of host time when given. */
  setRate(rate: number, over?: number): void {
    this.takeOutsideMove();
    this.apply({ kind: 'rate', rate, over: over ?? 0 });
    this.emit();
  }

  /**
   * Moves the score to mix time `t`. Ahead, blits plays the mixes there under the rate, or jumps
   * there where the rate (0) never reaches it; back, by `seekBy`. False where blits refuses the
   * time, which leaves the score where it was.
   */
  seek(t: number): boolean {
    this.takeOutsideMove();
    const from = this.t;
    return this.moveTo(t, () => this.noteJump(from, this.t));
  }

  /**
   * Moves the score to `t` as `seek` does, calling `jumped` once it has moved. The caller has taken
   * any outside move, and emits for itself where `publish` is false.
   */
  private moveTo(t: number, jumped: () => void, publish = true): boolean {
    if (!Number.isFinite(t) || t < 0) return false;
    const { transport } = this.built;
    if (t === transport.now) return true;
    let ok = true;
    if (t > transport.now) ok = this.apply({ kind: 'seek', to: t });
    else if (!(this.seekBy === 'seek' && this.seekBack(t))) this.replay(this.ops, t);
    jumped();
    if (publish) this.emit();
    return ok;
  }

  /** A frame step uses retained playback times going back and the current rate as a fallback. */
  stepTime(direction: -1 | 1): number {
    if (direction === -1) {
      let crossedSeek = false;
      for (let i = this.ops.length - 1; i >= 0; i--) {
        const op = this.ops[i] as Op;
        if (op.kind === 'seek') crossedSeek = true;
        if (op.kind === 'sync' && op.now < this.t && (op.now > 0 || !crossedSeek)) return op.now;
      }
    }
    return this.t + direction * FRAME * (this.rate || 1);
  }

  private readonly jumps = new Set<(from: number, to: number) => void>();

  onJump(listener: (from: number, to: number) => void): () => void {
    this.jumps.add(listener);
    return () => this.jumps.delete(listener);
  }

  private noteJump(from: number, to: number): void {
    if (from === to) return;
    for (const listener of this.jumps) listener(from, to);
  }

  /** Corrects a final playback overshoot using retained history, without dropping live changes. */
  finishAt(t: number): void {
    this.takeOutsideMove();
    if (this.built.transport.now > t && this.seekBack(t)) this.emit();
  }

  /**
   * Wraps the score around its loop of `length` ms, as a seek back would, but keeps the
   * picked subject's history: the plots carry on from the lap before rather than starting empty.
   * The rate playing at the end of the lap carries on through the next, and a ramp under way runs on.
   */
  lap(length: number): void {
    if (!(length > 0)) {
      this.seek(0);
      return;
    }
    this.takeOutsideMove();
    const t = this.t % length;
    const kept = this.samples;
    const rate = this.rate;
    const ramp = this.built.transport.ramping;
    this.lapped += Math.floor(this.t / length) * length;
    // Listeners hear the wrap itself, end to start, not the frame's overshoot past either.
    this.moveTo(t, () => this.noteJump(length, 0), false);
    // Even unchanged: the seek back restored the rate recorded there, and this one plays the tape on.
    this.apply({ kind: 'rate', rate, over: 0 });
    if (ramp !== null) this.apply({ kind: 'rate', rate: ramp.to, over: ramp.left });
    const first = this.samples[0]?.t ?? Number.POSITIVE_INFINITY;
    this.samples = [...kept.filter((s) => s.t < first), ...this.samples];
    const last = this.samples.at(-1)?.t ?? 0;
    while (this.samples.length > 0 && (this.samples[0] as Sample).t < last - WINDOW)
      this.samples.shift();
    this.emit();
  }

  /**
   * Whether the player is following a clock moved outside its own sync. A clock held in place
   * continues following until the player advances it itself.
   */
  get following(): boolean {
    return this.follows;
  }

  /** The picked subject's pose, per channel, as sure as blits' `assess` says; null with none picked. */
  doubts(): { [K in keyof Mixed]-?: Doubt } | null {
    const subject = this.picked === null ? undefined : this.subjects[this.picked];
    if (subject === undefined) return null;
    const { mix } = this.built;
    try {
      return mix.project(mix.now).assess(subject);
    } catch {
      return null;
    }
  }

  /**
   * Rebuilds where the score stands, doing again what the host did. Given the composition's
   * levels, a slider move is dropped when its level is gone or the composition's own value for it
   * changed, so an edit takes effect.
   */
  rebuild(levels?: readonly Level[], length = Infinity): void {
    this.takeOutsideMove();
    if (levels) this.author(levels);
    this.replay(this.ops, Math.min(this.built.transport.now, length));
    this.emit();
  }

  /** Records subject `i` from the frame shown on, or nothing for null. */
  pick(i: number | null): void {
    const next = i !== null && i >= 0 && i < this.subjects.length ? i : null;
    if (next === this.picked) return;
    this.picked = next;
    this.samples = [];
    this.record();
    this.emit();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** The picked subject's last `WINDOW` ms; a new object whenever it changed. */
  readonly getSnapshot = (): History => this.history;

  /** Slider values in force, by level name; levels absent here play the composition's value. */
  get moved(): ReadonlyMap<string, number> {
    return this.slid;
  }

  /** What each level plays at now: a slider's value, else where its recorded moves put it. */
  levelOf(name: string): number | undefined {
    return this.slid.get(name) ?? this.staging.playedOf(name);
  }

  /** Lets go of a slider's value, so its level plays its recorded moves again. */
  release(name: string): void {
    if (!this.slid.has(name)) return;
    this.slid = new Map(this.slid);
    this.slid.delete(name);
    this.staging.release(this.built, name);
    this.prepare(this.built.transport.now);
    this.shown();
    this.emit();
  }

  /** Reads voice `id`'s solo frame into `out`; a solo that throws goes on the errors under `id`. */
  solo(id: string, out: Columns): void {
    const solo = this.built.solos.get(id);
    const error = solo && tryPull(solo, this.subjects, out, this.scratch);
    if (error) this.report(id, error);
  }

  /** Voice or group `id`'s handle in the full mix. */
  handleOf(id: string): Handle<Subject> | undefined {
    return this.built.handles.get(id) ?? this.built.groupHandles.get(id);
  }

  /**
   * Acts on voice or group `id` as it runs, in the full mix and in every solo mix, where a voice
   * plays silent beside the soloed one but still keeps time for whatever is anchored to it. `heard`
   * is true for the copies that sound: a voice's in the full mix and its own solo, a group's in
   * every mix, since each solo plays every group at its own weight. A weight belongs only on those;
   * a group has no patch. `full` distinguishes the main handle even when a solo is heard.
   * The change lasts until the next rebuild: an edit, or a seek back by
   * replay. A seek back by `transport.seek` keeps it, as the transport's tape plays it again.
   */
  live(
    id: string,
    act: (
      handle: Handle<Subject>,
      patch: Patch<Subject, Mixed, unknown> | undefined,
      heard: boolean,
      full: boolean,
    ) => void,
  ): void {
    const handle = this.handleOf(id);
    if (!handle || handle.state === 'done') return;
    const group = this.built.groupHandles.has(id);
    act(handle, this.built.patches.get(id), true, true);
    for (const [solo, cued] of this.built.soloVoices) {
      const h = cued.handles.get(id) ?? cued.groupHandles.get(id);
      if (h && h.state !== 'done') act(h, cued.patches.get(id), group || solo === id, false);
    }
    this.noteLive();
    this.shown();
    this.emit();
  }

  /** Changes a live rate, retaining the ramp's clock for Timing offsets. */
  liveRate(id: string, to: number, over = 0): void {
    this.live(id, (handle, _, _heard, full) => {
      const from = handle.rate;
      const { mix, transport } = this.built;
      const start =
        handle.state === 'pending'
          ? () => {
              const mark = mix
                .marks(-Infinity, Infinity)
                .find((m) => m.voice === handle.id && m.mark === 'start');
              return mark === undefined ? Number.NaN : transport.time(mark.timestamp);
            }
          : (handle.owner?.elapsed ?? transport.now);
      handle.ramp(to, over);
      if (full) noteClock(handle, start, from, to, over);
    });
  }

  /** Acts on the full mix and every solo mix as they run; lasts as long as `live`'s changes. */
  liveMix(act: (mix: Mix<Subject, Mixed>) => void): void {
    act(this.built.mix);
    for (const m of this.built.solos.values()) act(m);
    this.noteLive();
    this.shown();
    this.emit();
  }

  /** Sets host gain without writing to the transport tape. */
  setPlaybackGain(gain: number, reducedGain = gain): void {
    this.playbackGain = gain;
    this.reducedGain = reducedGain;
    this.applyPlaybackGain(this.built);
  }

  /** Shows the current mix gain while playback is stopped. */
  redraw(): void {
    this.shown();
    this.emit();
  }

  private applyPlaybackGain(built: Built): void {
    const set = (mix: Mix<Subject, Mixed>) => {
      const gain = 'reduced' in mix && mix.reduced === true ? this.reducedGain : this.playbackGain;
      if (mix.gain !== gain) mix.gain = gain;
    };
    set(built.mix);
    for (const mix of built.solos.values()) set(mix);
  }

  /** Host time at the last sync. */
  get host(): number {
    return this.lastHost;
  }

  /** Whether a live change is in force, which the next rebuild drops. */
  get livened(): boolean {
    const first = this.liveTimes[0];
    return first !== undefined && first <= this.built.transport.now;
  }

  /** Whether retained live changes will replay ahead of the playhead. */
  get liveAhead(): boolean {
    const last = this.liveTimes.at(-1);
    return last !== undefined && last > this.built.transport.now;
  }

  private noteLive(): void {
    const { now } = this.built.transport;
    while ((this.liveTimes.at(-1) ?? -Infinity) > now) this.liveTimes.pop();
    if (this.liveTimes.at(-1) !== now) this.liveTimes.push(now);
  }

  /**
   * Moves the stage's pointer, in dots, and every `around` circle with it, then reads the frame shown
   * again, so a paused stage follows it too.
   */
  point(x: number, y: number): void {
    this.at = { x, y };
    this.built.pointer.move(x, y);
    if (!this.built.pointer.followed) return;
    for (const m of this.mixes()) m.touch();
    this.pull();
    this.record();
    this.emit();
  }

  /** Updates event booking and draining on the running mix. */
  setTag(tag: string | undefined): void {
    this.events.retag(tag, this.built, () => this.lastHost);
    this.emit();
  }

  setLevel(name: string, value: number): void {
    const level = this.built.levels.get(name);
    if (!level) return;
    this.slid = new Map(this.slid).set(name, value);
    level.set(value);
    this.shown();
    this.emit();
  }

  private author(levels: readonly Level[]): void {
    const next = new Map(levels.map((l) => [l.name, l]));
    const slid = new Map<string, number>();
    for (const [name, value] of this.slid) {
      const level = next.get(name);
      if (level && (this.authored === null || this.authored.get(name) === level.value))
        slid.set(name, Math.min(level.max, Math.max(level.min, value)));
    }
    this.slid = slid;
    this.authored = new Map(levels.map((l) => [l.name, l.value]));
    this.staging.author(levels);
  }

  /** The transport's clock and frame number, which a seek back by `transport.seek` restores. */
  get clock(): { now: number; seq: number } {
    const { transport } = this.built;
    return { now: transport.now, seq: transport.seq };
  }

  /**
   * Does `op` to the transport and records it, then reads the frame. False, recording nothing,
   * where blits refuses a seek's time.
   */
  private apply(op: Act, replaying = false): boolean {
    const { transport } = this.built;
    const meetsTape = op.kind === 'sync' || op.kind === 'seek' || op.kind === 'land';
    const depth = meetsTape && !replaying ? transport.tape?.undoDepth() : undefined;
    let paced = false;
    let held: number | undefined;
    if (op.kind === 'sync') {
      const before = transport.now;
      const timestamp = transport.timestamp;
      const host = this.lastHost;
      const rebased = this.rebased;
      // A sync after a rebase carries the clock over the gap rather than moving it.
      const expect =
        this.lastNow === null ? Number.NaN : this.rebased ? before : transport.time(op.at);
      this.rebased = false;
      // The booker reads the host's clock during the sync.
      this.lastHost = op.at;
      const staged = Number.isNaN(expect) ? transport.time(op.at) : expect;
      this.prepare(staged);
      transport.sync(op.at);
      if (transport.now !== staged) this.prepare(transport.now);
      paced = depth !== transport.tape?.undoDepth() && !replaying;
      const moved = movedElsewhere(this.lastNow, before, expect, transport.now);
      this.follows = (moved && !paced) || (this.follows && transport.now === before);
      if (!paced && this.lastNow === transport.now && before === transport.now)
        held = rebased ? 0 : Math.max(0, Math.min(op.at - host, transport.timestamp - timestamp));
      if (transport.now < before) cutBranch(this.ops, transport.now);
      if (moved) op = { kind: 'land', at: op.at, to: transport.now, taped: paced };
      this.lastNow = transport.now;
    } else if (op.kind === 'land') {
      this.anchorHost(op.at);
      this.prepare(op.to);
      if (transport.now !== op.to) transport.seek(op.to);
      if (transport.now !== op.to) this.prepare(transport.now);
      this.follows = !op.taped || (this.follows && this.lastNow === transport.now);
      if (this.lastNow === transport.now) held = 0;
      this.lastNow = transport.now;
    } else if (op.kind === 'rate') transport.ramp(op.rate, op.over);
    else if (op.kind === 'rebase') {
      if (this.rebased) return true;
      transport.rebase();
      this.rebased = true;
    } else {
      if (op.at !== undefined) this.anchorHost(op.at);
      const before = transport.now;
      const beforeRate = transport.rate;
      this.prepare(op.to);
      try {
        transport.seek(op.to);
      } catch (err) {
        this.prepare(before);
        if (err instanceof RangeError) return false;
        throw err;
      }
      // A debugger holding the transport can defer this seek until its release.
      if (op.to !== before && transport.now === before) {
        this.prepare(before);
        return true;
      }
      if (transport.now !== op.to) this.prepare(transport.now);
      paced = transport.rate !== beforeRate;
      this.lastNow = transport.now;
    }
    if (held !== undefined) held = coalesceHold(this.ops, transport.now, held);
    this.remember(op, held);
    if (!replaying && (paced || (meetsTape && depth !== transport.tape?.undoDepth())))
      this.rememberPace();
    this.shown();
    return true;
  }

  /** Records a clock move made between player frames before the next operation reads the log. */
  private takeOutsideMove(): void {
    const { now } = this.built.transport;
    if (this.lastNow === null || now === this.lastNow) return;
    const from = Math.max(0, this.lastNow);
    if (now < this.lastNow) cutBranch(this.ops, now);
    this.remember({ kind: 'land', at: this.lastHost, to: now });
    this.rememberPace();
    this.lastNow = now;
    this.follows = true;
    this.prepare(now);
    this.shown();
    this.noteJump(from, this.t);
    this.emit();
  }

  /** Replays an operation at its original host timestamp with the omitted gap taken out. */
  private anchorHost(at: number): void {
    const { transport } = this.built;
    transport.rebase();
    this.rebased = false;
    this.lastHost = at;
    transport.sync(at);
  }

  /** Records the whole pace a landing took from the transport's tape. */
  private rememberPace(): void {
    const { rate, ramping } = this.built.transport;
    this.remember({ kind: 'rate', rate, over: 0 });
    if (ramping !== null) this.remember({ kind: 'rate', rate: ramping.to, over: ramping.left });
  }

  private remember(op: Act, held?: number): void {
    this.ops.push({ ...op, now: this.built.transport.now, held });
  }

  /** Reads the frame the transport stands at into the columns, the events and the plots. */
  private shown(): void {
    const { now } = this.built.transport;
    const t = Math.max(0, now);
    if (t < this.t) {
      this.events.cut(now);
      this.samples = this.samples.filter((s) => s.t <= this.lapped + t);
    }
    rememberAnnouncements(this.built);
    this.pull();
    this.events.drain(this.built);
    this.t = t;
    this.record();
  }

  /**
   * Reads the frame into the columns. A mix that throws on a value it cannot pull leaves the last
   * frame standing and goes on the errors, under the voice whose solo throws too, so one bad
   * composition never stops the player.
   */
  private pull(): void {
    const { mix, solos } = this.built;
    const blamed = new Set<string>();
    for (const [id, solo] of solos) {
      const error = tryPull(solo, this.subjects, this.soloScratch, this.scratch);
      if (error === null) continue;
      this.report(id, error);
      blamed.add(error);
    }
    const error = tryPull(mix, this.subjects, this.columns, this.scratch);
    if (error === null) this.colorAxes = this.built.colorAxes;
    else if (!blamed.has(error)) this.report(null, error);
  }

  private report(voice: string | null, error: string): void {
    const { errors } = this.built;
    if (!errors.some((e) => e.voice === voice && e.error === error))
      errors.push({ voice, field: 'patch', error, line: null });
  }

  /** Moves back to `t` with blits' `seek`; false where history cannot reach it. */
  private seekBack(t: number): boolean {
    const { transport } = this.built;
    const before = transport.now;
    this.prepare(t);
    try {
      transport.seek(t);
    } catch {
      this.prepare(before);
      return false;
    }
    if (t !== before && transport.now === before) {
      this.prepare(before);
      return true;
    }
    if (transport.now !== t) this.prepare(transport.now);
    cutBranch(this.ops, transport.now);
    this.remember({ kind: 'seek', to: t, at: this.lastHost });
    this.rememberPace();
    this.lastNow = transport.now;
    this.shown();
    return true;
  }

  /**
   * Builds afresh and does `ops` again while they leave the clock at or before `t`, then seeks the
   * rest of the way: what playback showed, short of live changes. `host` is the host time playback
   * last synced at, which the replay leaves the clock standing at, so the next frame plays on.
   */
  private replay(ops: readonly Op[], t: number, host = this.lastHost): void {
    const end = prefixThrough(ops, t);
    const cut = end < ops.length;
    const kept = ops.slice(0, end);
    if (cut) cutBranch(kept, t, end);
    this.built = this.fresh();
    for (const { now: _, held, ...op } of kept) {
      if (held !== undefined && (op.kind === 'sync' || op.kind === 'land')) {
        const counted = this.lastHost + held;
        if (held > 0 && (counted < op.at || op.kind === 'land'))
          this.apply({ kind: 'sync', at: counted }, true);
        if (op.kind === 'sync' && counted < op.at) this.apply({ kind: 'rebase' }, true);
      }
      this.apply(op, true);
    }
    if (this.ops.length === 0) this.apply({ kind: 'sync', at: 0 });
    if (this.built.transport.now < t) this.apply({ kind: 'seek', to: t });
    // The cut ops left the clock at the host time it first passed `t`; play on from now instead.
    if (cut) this.apply({ kind: 'rebase' });
    if (host > this.lastHost) {
      if (!cut) this.apply({ kind: 'rebase' });
      this.apply({ kind: 'sync', at: host });
    }
  }

  private fresh(): Built {
    // Unset only while the constructor makes the first.
    this.offClock?.();
    if (this.built as Built | undefined) close(this.built);
    const built = this.build(this.isListed);
    if (this.playbackGain !== 1 || this.reducedGain !== 1) this.applyPlaybackGain(built);
    if (built.colorAxes > this.capacity) {
      this.capacity = built.colorAxes;
      const n = this.subjects.length;
      const color = new Float64Array(n * this.capacity);
      color.set(this.columns.color);
      this.columns = { ...this.columns, color };
      this.scratch = scratchFor(n, this.capacity);
      this.soloScratch = columnsFor(n, this.capacity);
    }
    for (const [name, value] of this.slid) built.levels.get(name)?.set(value);
    this.staging.reset();
    if (this.at !== null) built.pointer.move(this.at.x, this.at.y);
    this.ops = [];
    this.lastHost = 0;
    this.lastNow = null;
    this.follows = false;
    this.rebased = false;
    this.liveTimes = [];
    this.samples = [];
    this.t = 0;
    this.events.attach(built, () => this.lastHost);
    if (this.isListed) {
      const wake = () => {
        queueMicrotask(() => {
          if (this.isListed && this.built === built) this.takeOutsideMove();
        });
      };
      const offSeek = built.transport.onSeek(wake);
      const offWake = built.transport.onWake(wake);
      this.offClock = () => {
        offSeek();
        offWake();
      };
    }
    return built;
  }

  /** Readies the mixes to read score ms `t`, as `Staging.stage` says. */
  private prepare(t: number): void {
    this.staging.stage(this.built, this.subjects, this.slid, t);
  }

  /** Scope for a live aim, with current custom positions when the expression reads them. */
  scopeForAim(source: string): Scope {
    const { mix, place, scope } = this.built;
    if (place !== null && namesAround(source)) mix.moved();
    return scope;
  }

  /** Each subject's position in dots, column then row, where the composition places them. */
  get places(): Float64Array | null {
    return this.built.place ? this.built.xy : null;
  }

  private mixes(): Mix<Subject, Mixed>[] {
    return [this.built.mix, ...this.built.solos.values()];
  }

  private record(): void {
    const subject = this.picked === null ? undefined : this.subjects[this.picked];
    if (subject === undefined) return;
    const sample = sampleOf(this.built, subject, (id, error) => this.report(id, error));
    const h = this.samples;
    const t = this.lapped + this.t;
    if (h.length > 0 && (h[h.length - 1] as Sample).t === t) h.pop();
    h.push({ t, ...sample });
    while (h.length > 0 && (h[0] as Sample).t < t - WINDOW) h.shift();
  }

  private emit(): void {
    this.history = { picked: this.picked, samples: this.samples.slice() };
    for (const listener of this.listeners) listener();
  }
}
