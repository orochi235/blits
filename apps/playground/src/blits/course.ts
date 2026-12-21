import { css, type Handle, toHex } from '@msb235/blits';
import type { Track } from '@pg/widgets/ScoreLanes';
import { hexOf, packedColor } from './color';
import { close, compile } from './compile';
import type { Composition } from './composition';
import { FRAME } from './frame';
import type { Mixed } from './kit';
import { Player, tryPull } from './player';
import type { Subject } from './stage';
import { DEFAULT_PALETTE } from './stages/draw';
import { Staging } from './staging';
import { drawnWeight } from './weight';

/** A pose as a mix gives it: a channel whose rule has no rest is absent until something writes it. */
type Read = Partial<Mixed>;

/** The channels a track can draw as a line, each read as one number off a pose. */
const NUMBERS: readonly [string, (p: Read) => number | undefined][] = [
  ['offset x', (p) => p.offset?.[0]],
  ['offset y', (p) => p.offset?.[1]],
  ['turn', (p) => p.turn],
  ['scale', (p) => p.scale],
  ['opacity', (p) => p.opacity],
  ['glow', (p) => p.glow],
];

/** An unwritten color, spelled as `css` spells any color that shows nothing, so the two match. */
const CLEAR = css([0, 0, 0, 0]);

/** A replay holds no slider: every level plays as authored and recorded. */
const HELD: ReadonlyMap<string, number> = new Map();

/** Samples a track takes over a composition's length, by default. */
export const SAMPLES = 241;

/** Each voice's and group's weight at each sample, the most any subject takes of it. */
export interface Weighed {
  comp: Composition;
  /** Where each sample was taken, ms. */
  at: number[];
  weights: Map<string, number[]>;
}

/** Each voice's own channels at each sample, on one subject, played alone. */
export interface Traced {
  comp: Composition;
  subject: number;
  at: number[];
  values: Map<string, number[][]>;
  colors: Map<string, string[]>;
}

/**
 * Plays `c` from 0 to its end a frame at a time, yielding after each, and calls `sample` on each
 * frame nearest a sample's share of the length, or the length's end, with where that is.
 */
function* frames(
  c: Composition,
  n: number,
  play: (host: number) => void,
  sample: (host: number) => void,
): Generator<void, void> {
  // A length that ends partway through a frame is sampled at its end, too.
  const whole = Math.floor(c.length / FRAME);
  const last = whole * FRAME < c.length ? whole + 1 : whole;
  const frameOf = (k: number) => {
    const time = (k / Math.max(1, n - 1)) * c.length;
    const before = Math.min(last, Math.floor(time / FRAME));
    const after = Math.min(last, before + 1);
    return time - Math.min(before * FRAME, c.length) < Math.min(after * FRAME, c.length) - time
      ? before
      : after;
  };
  let k = 0;
  for (let f = 0; f <= last && k < n; f++) {
    const host = Math.min(f * FRAME, c.length);
    play(host);
    for (; k < n && frameOf(k) === f; k++) sample(host);
    yield;
  }
}

/**
 * Each voice's and group's weight over `c`'s whole length, `n` samples spread across it. Every frame
 * is played and pulled as the Player plays it, since a handle's weight reads the last pull.
 */
export function* weighing(
  c: Composition,
  subjects: readonly Subject[],
  n = SAMPLES,
): Generator<void, Weighed> {
  const built = compile(c, subjects, { listed: false, name: 'score weights' });
  try {
    const { transport, mix, handles, groupHandles } = built;
    const staging = new Staging();
    staging.author(c.levels);
    const members = new Map<Handle<Subject>, Handle<Subject>[]>();
    for (const h of handles.values()) {
      for (let owner = h.owner; owner !== undefined; owner = owner.owner) {
        const list = members.get(owner);
        if (list === undefined) members.set(owner, [h]);
        else list.push(h);
      }
    }
    const weighed = [...handles, ...groupHandles];
    const fadingIn = new Set(
      c.voices
        .filter((voice) => (voice.fade.in ?? 0) > 0)
        .flatMap((voice) => {
          const handle = handles.get(voice.id);
          return handle === undefined ? [] : [handle.id];
        }),
    );
    const out: Weighed = { comp: c, at: [], weights: new Map(weighed.map(([id]) => [id, []])) };
    const columns = Player.columnsFor(subjects.length, built.colorAxes);
    const scratch = Player.columnsFor(subjects.length, built.colorAxes);
    let pulled = false;
    yield* frames(
      c,
      n,
      (host) => {
        mix.drain();
        staging.stage(built, subjects, HELD, host);
        transport.sync(host);
        pulled = tryPull(mix, subjects, columns, scratch) === null;
      },
      (host) => {
        out.at.push(host);
        // At the opening mark a child's fade can still be zero even though it weighed its owner.
        const opening = new Set(
          fadingIn.size === 0
            ? []
            : mix
                .marks(host, host)
                .flatMap((mark) =>
                  mark.mark === 'start' && mark.voice !== undefined && fadingIn.has(mark.voice)
                    ? [mark.voice]
                    : [],
                ),
        );
        for (const [id, h] of weighed) {
          let w = pulled ? 0 : Number.NaN;
          const children = members.get(h);
          if (pulled)
            for (const subject of subjects) {
              // Skip an old owner record once no child contributes for that subject.
              if (
                groupHandles.has(id) &&
                !children?.some((child) => child.weightOf(subject) > 0 || opening.has(child.id))
              )
                continue;
              w = Math.max(w, drawnWeight(h.weightOf(subject)));
            }
          out.weights.get(id)?.push(w);
        }
      },
    );
    return out;
  } finally {
    close(built);
  }
}

/** Each voice's channels over `c`'s whole length on subject `subject`, the voice played alone. */
export function* tracing(
  c: Composition,
  subjects: readonly Subject[],
  subject = 0,
  n = SAMPLES,
  backdrop = DEFAULT_PALETTE.base,
): Generator<void, Traced> {
  const built = compile(c, subjects, { solos: true, listed: false, name: 'score tracks' });
  try {
    const { transport, solos } = built;
    const staging = new Staging();
    staging.author(c.levels);
    const out: Traced = {
      comp: c,
      subject,
      at: [],
      values: new Map([...solos.keys()].map((id) => [id, NUMBERS.map(() => [])])),
      colors: new Map([...solos.keys()].map((id) => [id, []])),
    };
    const one = subjects[subject] ?? subjects[0];
    if (one === undefined) return out;
    const colorRule = c.rules?.color?.rule;
    const hasBlend = colorRule !== undefined && colorRule !== 'replace' && colorRule !== 'average';
    const base = packedColor(backdrop);
    const colorOf = (color: number[] | undefined) => {
      if (color === undefined) return CLEAR;
      if (!hasBlend) return css(color);
      const blended = toHex(color, base);
      return blended === base ? CLEAR : hexOf(blended);
    };
    const poses = new Map<string, Read>();
    const angles = c.rules?.turn?.rule === 'angle' ? new Map<string, Rotation>() : null;
    yield* frames(
      c,
      n,
      (host) => {
        for (const m of solos.values()) m.drain();
        staging.stage(built, subjects, HELD, host);
        transport.sync(host);
        poses.clear();
        for (const [id, m] of solos) {
          try {
            const pose = m.probe(one);
            poses.set(id, pose);
            if (angles !== null) {
              const next = advanceTurn(angles.get(id), pose.turn);
              if (next === undefined) angles.delete(id);
              else angles.set(id, next);
            }
          } catch {
            // Leave this solo’s sample blank for the frame.
            angles?.delete(id);
          }
        }
      },
      (host) => {
        out.at.push(host);
        for (const id of solos.keys()) {
          const pose = poses.get(id);
          const rows = out.values.get(id);
          NUMBERS.forEach(([name, read], j) => {
            // A `last` or `mean` channel nothing writes yet reads undefined: a gap, as a blank sample is.
            const v =
              name === 'turn' && angles !== null ? angles.get(id)?.unwrapped : pose && read(pose);
            rows?.[j]?.push(v !== undefined && Number.isFinite(v) ? v : Number.NaN);
          });
          out.colors.get(id)?.push(colorOf(pose?.color));
        }
      },
    );
    return out;
  } finally {
    close(built);
  }
}

type Rotation = { wrapped: number; unwrapped: number };

function advanceTurn(previous: Rotation | undefined, turn: number): Rotation | undefined {
  if (!Number.isFinite(turn)) return undefined;
  if (previous === undefined) return { wrapped: turn, unwrapped: turn };
  const change = turn - previous.wrapped;
  const step = change > 180 ? change - 360 : change < -180 ? change + 360 : change;
  return { wrapped: turn, unwrapped: previous.unwrapped + step };
}

/**
 * Each voice's and group's track: its weight, and for a voice, the channel of its own that moves
 * most, or its color where it moves only that.
 */
export function tracksOf(w: Weighed, t: Traced | null): Map<string, Track> {
  const out = new Map<string, Track>();
  const traces =
    t?.comp === w.comp && t.at.length === w.at.length && t.at.every((at, k) => at === w.at[k])
      ? t
      : null;
  for (const [id, weights] of w.weights) {
    const track: Track = { at: w.at, length: w.comp.length, weights };
    let range = 1e-9;
    const rows = traces?.values.get(id);
    NUMBERS.forEach(([name], j) => {
      const row = rows?.[j];
      if (!row || row.length === 0) return;
      let min = Infinity;
      let max = -Infinity;
      for (const v of row) {
        if (!Number.isFinite(v)) continue;
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
      const r = max - min;
      if (!(r > range)) return;
      range = r;
      track.channel = name;
      track.values = row;
    });
    const tint = traces?.colors.get(id);
    if (track.channel === undefined && tint && new Set(tint).size > 1) {
      track.channel = 'color';
      track.colors = tint;
    }
    out.set(id, track);
  }
  return out;
}

/** Runs `g` to its end at once. */
export function finish<T>(g: Generator<void, T>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/**
 * Each voice's and group's track over `c`'s whole length, `n` samples spread across it, at once:
 * its weight, the most any subject takes of it, and for a voice, the channel of its own that moves
 * most on `subject` played alone. A voice that moves only its color gets that color instead.
 */
export const coursesOf = (
  c: Composition,
  subjects: readonly Subject[],
  subject = 0,
  n = SAMPLES,
): Map<string, Track> =>
  tracksOf(finish(weighing(c, subjects, n)), finish(tracing(c, subjects, subject, n)));
