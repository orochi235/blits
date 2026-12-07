import type { Handle, Mix } from '@msb235/blits';
import { css, mix } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import {
  type Attached,
  FRAME,
  type Frame,
  HISTORY,
  type Scene,
  type SceneEvent,
  type VoiceDef,
} from './scene';

interface Played<I, O> {
  mix: Mix<I, O>;
  handles: Handle[];
  /** The mix's `seq` after each frame it synced, by frame number; a hidden frame has none. */
  seqs: number[];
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
  private readonly subjects: I[];
  private readonly voices: VoiceDef<I, O>[];
  private readonly events: SceneEvent<I, O>[];
  private readonly nows: Nows = [];
  private poses: O[];
  private alone: O[];
  private hidden = false;
  /** Every frame's `record` this run, so a seek back can show the trace as it stood. */
  private history: { t: number; values: number[] }[] = [];
  /** The frame shown, as a count of `FRAME`s from 0; -1 before the first. */
  private k = -1;
  /** The furthest frame played; events up to it are on the tape, and play from there. */
  private reached = -1;
  /**
   * The host clock every sync passes. It never goes back past the mix's last sync; a seek back sets
   * it so the next sync counts the frames from the one sought to, hidden ones included.
   */
  private wall = 0;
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

  constructor(
    private readonly scene: Scene<I, O, C>,
    private readonly config: C,
    opts: PlayerOptions,
  ) {
    const listed = opts.listed ?? true;
    this.end = listed ? opts.duration : null;
    this.unmarked = listed;
    const options = {
      ...scene.options?.(config),
      ...(listed
        ? {
            history: {
              ms: opts.duration + 1000,
              every: FRAME,
              inputs: true,
              tape: createHistory,
            },
          }
        : {}),
    };
    this.voices = scene.voices(config);
    this.subjects = scene.subjects(config);
    const play = (voices: VoiceDef<I, O>[], name: string): Played<I, O> => {
      const m = mix<I, O>(scene.kit, { ...options, name });
      return { mix: m, handles: voices.map((v) => m.cue({ name: v.name, ...v.spec })), seqs: [] };
    };
    this.main = play(this.voices, opts.name);
    this.attached = listed ? (scene.attach?.(this.main.mix, config) ?? null) : null;
    this.solos = scene.ledger
      ? this.voices.map((v) => play([v], `${opts.name}: ${v.name} alone`))
      : [];
    for (const p of [this.main, ...this.solos])
      p.mix.onSeek((s) => {
        if (p === this.main && !this.own) {
          this.sought = true;
          this.stalled = false;
        }
        // A seek back lets go of every later frame, so their numbers name nothing now.
        if (!s.back) return;
        const i = p.seqs.findIndex((seq) => seq > s.frame);
        if (i >= 0) p.seqs.length = i;
      });
    this.main.mix.onWake(() => {
      if (!this.own) this.held = true;
    });
    if (!listed) for (const p of [this.main, ...this.solos]) p.mix.close();
    this.events = [...(scene.events?.(config) ?? [])].sort((a, b) => a.at - b.at);
    const lastAt = this.events[this.events.length - 1]?.at ?? 0;
    this.endFrame = Math.max(0, Math.ceil(lastAt / FRAME - 1e-6));
    this.poses = this.subjects.map(() => ({}) as O);
    this.alone = this.voices.map(() => ({}) as O);
  }

  /** Takes the mix off the list a debugger reads, for a player done with. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.attached?.close();
    for (const p of [this.main, ...this.solos]) p.mix.close();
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
    this.own = true;
    // Asked for the frame it is on, which a display faster than the frame grid does, the player has
    // not moved at all.
    if (target !== this.k) this.attached?.moving?.(playing && target > this.k);
    try {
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
   * Calls `fn` when something other than this player wakes the mix: a debugger taking its clock,
   * or setting it going, while the explainer is paused. Returns a function that stops listening.
   */
  onWoken(fn: () => void): () => void {
    return this.main.mix.onWake(() => {
      if (!this.own) fn();
    });
  }

  /**
   * The frame the mix is at, where a debugger moved it since the last frame this player played;
   * null where it is where the player left it.
   */
  moved(): Frame<I, O> | null {
    // A hidden frame keeps no clock of its own: the mix stands where the last synced frame left it.
    const kept = this.lastNow(this.k);
    const now = this.main.mix.now;
    if (kept === undefined || Number.isNaN(now) || Math.abs(now - kept.now) <= 0.5) return null;
    this.attached?.moving?.(false);
    this.follow(now);
    return this.frame();
  }

  private frame(): Frame<I, O> {
    return {
      t: Math.max(0, this.k) * FRAME,
      now: this.main.mix.now,
      subjects: this.subjects,
      // Copies, so a frame kept stays as it was when later frames are played.
      poses: this.poses.slice(),
      voices: this.voices,
      alone: this.alone.slice(),
      handles: this.main.handles,
      history: this.history.slice(-HISTORY),
      hidden: this.hidden,
    };
  }

  /** Plays one frame on; false where the mix was found elsewhere and the player followed it. */
  private step(): boolean {
    const k = this.k + 1;
    const t = k * FRAME;
    const held = this.held;
    const ran = !held && this.due(k);
    this.k = k;
    if (!held) this.reached = Math.max(this.reached, k);
    // A hidden frame passes on the host's clock too; only the sync is missing.
    this.wall += FRAME;
    if (this.hiddenAt(k)) {
      this.hidden = true;
      this.keep(t);
      return true;
    }
    this.hidden = false;
    const before = this.lastNow(k - 1);
    const was = this.main.mix.now;
    for (const p of [this.main, ...this.solos]) {
      p.mix.sync(this.wall);
      p.seqs[k] = p.mix.seq;
    }
    const moved = this.main.mix.now !== was;
    if (moved) this.held = false;
    else if (!Number.isNaN(was)) this.held = true;
    // The tape replays the mark where a seek back went before it; announced again only where a
    // later call cut that branch off.
    if (this.unmarked && this.end !== null && k >= this.endFrame) {
      this.unmarked = false;
      if (!this.marked()) this.main.mix.announce('end', { at: this.wall + this.end - t });
    }
    const now = this.main.mix.now;
    const lead = this.nows[k]?.lead ?? (ran || before === undefined ? now - t : before.lead);
    if (frameOf(now - lead) !== k) return this.follow(now);
    this.nows[k] = { now, lead };
    // Let go and on the frame it was due, the events held back run now, late by this sync alone.
    if (held && moved) {
      this.due(k);
      this.reached = Math.max(this.reached, k);
    }
    this.read(t);
    this.keep(t);
    return true;
  }

  /** Whether the main mix holds the `end` mark this player announces. */
  private marked(): boolean {
    return this.main.mix
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .some((m) => m.voice === undefined && m.name === 'end');
  }

  /**
   * Runs the events due before frame `k` syncs; true where any ran. Past the furthest frame
   * played, that is every event since it, so one a debugger's seek jumped over runs late rather than
   * never; that bound is the top an earlier frame used, so none runs twice. On a frame played
   * before, the tape replays the rest, and only those it does not keep run again.
   */
  private due(k: number): boolean {
    const t = k * FRAME;
    const first = k > this.reached;
    const from = (first ? this.reached : k - 1) * FRAME;
    let ran = false;
    for (const e of this.events) {
      if (e.at <= from || e.at > t || !(first || e.replays)) continue;
      ran = true;
      e.run(this.main.mix, this.main.handles);
      this.solos.forEach((solo, i) => {
        const only = this.main.handles.map((_, j) => (j === i ? solo.handles[0] : inert));
        e.run(solo.mix, only as Handle[], i);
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
      if (kept !== undefined && (!held || this.main.seqs[j] !== undefined))
        return { k: j, ...kept };
    }
    return undefined;
  }

  /**
   * Moves the player to the frame the mix's clock says, after a debugger moved it. The lead is the
   * one in effect where the mix now is, and stays: a mix a debugger slowed lands mid-frame, and
   * taking that as the frame's start would drop the part-frame it ran on every frame it is followed.
   */
  private follow(now: number): false {
    let lead = 0;
    for (let j = this.nows.length - 1; j >= 0; j--) {
      const kept = this.nows[j];
      if (kept !== undefined && kept.now <= now + 0.5) {
        lead = kept.lead;
        break;
      }
    }
    const k = Math.max(0, frameOf(now - lead));
    this.sought = false;
    this.forget(k);
    this.k = k;
    this.hidden = this.hiddenAt(k);
    this.nows[k] = { now, lead };
    // A debugger moves the main mix alone; the solos go where it went, or the ledger and every
    // later seek back read them at another time.
    for (const solo of this.solos) if (solo.mix.now !== now) solo.mix.seek(now);
    for (const p of [this.main, ...this.solos]) p.seqs[k] = p.mix.seq;
    this.read(k * FRAME, true);
    // The trace's last sample is the frame shown, as playing there would have left it.
    this.history = this.history.filter((h) => h.t < k * FRAME);
    this.keep(k * FRAME);
    return false;
  }

  /**
   * Seeks every mix back to frame `k`, or to the last one before it that synced and is still held.
   * Where none before it synced, as where the host hid the first frames, the mixes go to the first
   * that did, and the frames up to it show as a fresh run shows them.
   */
  private back(k: number): void {
    const last = this.lastNow(k, true) ?? this.firstHeld();
    const main = this.main.mix;
    if (last === undefined) {
      this.k = k;
      this.hidden = this.hiddenAt(k);
      this.fresh(k);
      return;
    }
    if (!this.stalled) {
      const s = this.main.seqs[last.k];
      if (s !== undefined) main.seek({ frame: s });
      this.stalled = Math.abs(main.now - last.now) > 0.5;
    }
    if (this.stalled) {
      this.follow(main.now);
      return;
    }
    for (const p of this.solos) {
      const s = p.seqs[last.k];
      if (s !== undefined) p.mix.seek({ frame: s });
    }
    this.forget(last.k);
    if (this.end !== null) this.unmarked = true;
    this.wall = main.timestamp + (k - last.k) * FRAME;
    this.k = k;
    this.hidden = this.hiddenAt(k);
    if (last.k > k) {
      this.fresh(k);
      return;
    }
    this.read(last.k * FRAME, true);
    // The frames between were hidden: the trace held what the last synced frame showed.
    for (let j = last.k + 1; j <= k; j++) this.keep(j * FRAME);
  }

  /** The first frame that synced and is still held, and where the mix's clock stood then. */
  private firstHeld(): ({ k: number } & Nows[number]) | undefined {
    const k = this.nows.findIndex(
      (kept, j) => kept !== undefined && this.main.seqs[j] !== undefined,
    );
    const kept = this.nows[k];
    return kept === undefined ? undefined : { k, ...kept };
  }

  /** Shows frame `k`, before any frame synced, as a fresh run shows it: nothing probed yet. */
  private fresh(k: number): void {
    this.poses = this.subjects.map(() => ({}) as O);
    this.alone = this.voices.map(() => ({}) as O);
    this.history = this.history.filter((h) => h.t <= k * FRAME);
  }

  /** Whether the host gets no frame `k`: a hidden tab, as `syncing` models it. */
  private hiddenAt(k: number): boolean {
    return !!this.scene.syncing && !this.scene.syncing(k * FRAME, this.config);
  }

  /** Lets go of what was kept after frame `k`: a seek back to it replaces those frames. */
  private forget(k: number): void {
    this.nows.length = Math.min(this.nows.length, k + 1);
    for (const p of [this.main, ...this.solos]) p.seqs.length = Math.min(p.seqs.length, k + 1);
    const t = k * FRAME;
    this.history = this.history.filter((h) => h.t <= t);
  }

  /**
   * Probes each subject the host asks about at `t`. After a move, one it does not ask about shows
   * what it did the last frame it was asked about, read back through `project`.
   */
  private read(t: number, moved = false): void {
    const { scene, config } = this;
    this.subjects.forEach((s, i) => {
      if (!scene.probing || scene.probing(t, s, config)) {
        this.poses[i] = this.main.mix.probe(s, {} as O);
        return;
      }
      if (!moved) return;
      for (let j = Math.floor(t / FRAME + 1e-6) - 1; j >= 0; j--) {
        const seq = this.main.seqs[j];
        if (seq === undefined || !scene.probing(j * FRAME, s, config)) continue;
        this.poses[i] = this.main.mix.project({ frame: seq }).probe(s, {} as O);
        return;
      }
      // Never asked about by then: the empty pose a fresh run shows.
      this.poses[i] = {} as O;
    });
    if (scene.ledger) {
      const focus = scene.ledger.subject(this.subjects);
      this.solos.forEach((solo, i) => {
        this.alone[i] = solo.mix.probe(focus, {} as O);
      });
    }
  }

  private keep(t: number): void {
    if (!this.scene.record) return;
    this.history.push({
      t,
      values: this.scene.record(
        {
          t,
          now: this.main.mix.now,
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

/** One voice across a run: its weight, and the channel of its own that moves most, if one does. */
export interface Course {
  /** When each sample was taken, ms into the run; every list below is at these. */
  at: number[];
  weights: number[];
  channel?: string;
  /** That channel's value with the voice alone, for the ledger's subject, at the same times. */
  values?: number[];
  /** For a voice that moves only a color, that color as CSS at the same times. */
  colors?: string[];
}

/**
 * Each voice across a run, at every frame from 0 to `duration`. Its weight is the largest it has
 * for any subject, so a stagger or a voice reaching a few subjects still shows. `name` names the
 * mixes it samples on, which no debugger lists.
 */
export function coursesOver<I, O, C>(
  scene: Scene<I, O, C>,
  config: C,
  duration: number,
  name: string,
): Course[] {
  const n = Math.floor(duration / FRAME + 1e-6) + 1;
  const at = Array.from({ length: n }, (_, k) => k * FRAME);
  const player = new Player(scene, config, { name, duration, listed: false });
  const voices = scene.voices(config);
  const weights = voices.map(() => [] as number[]);
  const channels = scene.ledger?.channels ?? [];
  // Per voice, per ledger channel: its values, undefined where the voice wrote none, or null once
  // one was not a number.
  const values = voices.map(() => channels.map((): (number | undefined)[] | null => []));
  const tinted = channels.filter((c) => /^(color|ink)\(/.test(scene.kit[c].kind ?? ''));
  const colors = voices.map(() => tinted.map(() => [] as string[]));
  for (let k = 0; k < n; k++) {
    const f = player.at(k * FRAME);
    f.handles.forEach((h, i) => {
      let w = 0;
      for (const s of f.subjects) w = Math.max(w, h.weightOf(s));
      weights[i]?.push(w);
      const alone = (f.alone[i] ?? {}) as Record<string, unknown>;
      channels.forEach((c, j) => {
        const row = values[i]?.[j];
        if (row === null || row === undefined) return;
        const v = alone[c];
        if (typeof v === 'number' || v === undefined) row.push(v);
        else (values[i] as ((number | undefined)[] | null)[])[j] = null;
      });
      tinted.forEach((c, j) => {
        const v = alone[c];
        colors[i]?.[j]?.push(Array.isArray(v) ? css(v) : 'transparent');
      });
    });
  }
  return voices.map((_, i) => {
    let best: { channel: string; values: number[]; range: number } | undefined;
    channels.forEach((c, j) => {
      const row = held(values[i]?.[j]);
      if (!row) return;
      const range = Math.max(...row) - Math.min(...row);
      if (range > 1e-9 && (best === undefined || range > best.range))
        best = { channel: c, values: row, range };
    });
    const out: Course = { at, weights: weights[i] ?? [] };
    if (best) {
      out.channel = best.channel;
      out.values = best.values;
    } else {
      const j = tinted.findIndex((_, j) => new Set(colors[i]?.[j]).size > 1);
      const tint = colors[i]?.[j];
      if (tint) {
        out.channel = tinted[j];
        out.colors = tint;
      }
    }
    return out;
  });
}

/**
 * `row` with each sample the voice wrote nothing at holding the nearest value it did write, before
 * or after; undefined where it wrote none at all.
 */
function held(row: (number | undefined)[] | null | undefined): number[] | undefined {
  if (!row) return undefined;
  let last = row.find((v) => v !== undefined);
  if (last === undefined) return undefined;
  return row.map((v) => {
    if (v !== undefined) last = v;
    return last as number;
  });
}

/** Stands in for another voice's handle inside a solo mix, so an event aimed at it does nothing. */
const inert: Handle = {
  id: -1,
  state: 'done',
  weight: 0,
  rate: 1,
  elapsed: Number.NaN,
  seek: () => 'exact',
  fade() {},
  ramp() {},
  rise() {},
  to() {},
  push() {},
  set() {},
  read: () => undefined,
  landed: false,
  landsIn: Number.POSITIVE_INFINITY,
  weightOf: () => 0,
  done: Promise.resolve(),
  played: Promise.resolve(false),
  owner: undefined,
};
