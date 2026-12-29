import { css } from '@msb235/blits';
import { extrema } from '@pg/widgets/ScoreLanes/track';
import { Player } from './player';
import { FRAME, type Scene } from './scene';
import type { Track } from './Timeline';

/** Builds the live and sampled runs together so both start from the same scene settings. */
export function scenePair<I, O, C>(scene: (config: C) => Scene<I, O, C>, config: C) {
  const built = scene(config);
  return { built, preview: built.fork?.() ?? scene(config) };
}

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
  subject?: (subjects: readonly I[]) => I,
): Course[] {
  const voices = scene.voices(config);
  if (voices.length === 0) return [];
  const end = Math.ceil(duration / FRAME - 1e-6);
  const at: number[] = [];
  const ledger = scene.ledger;
  const sampled = subject && ledger ? { ...scene, ledger: { ...ledger, subject } } : scene;
  const player = new Player(sampled, config, { name, duration, listed: false });
  const weights = voices.map(() => [] as number[]);
  const channels = scene.ledger?.channels ?? [];
  // Per voice, per ledger channel: its values, undefined where the voice wrote none, or null once
  // one was not a number.
  const values = voices.map(() => channels.map((): (number | undefined)[] | null => []));
  const tinted = channels.filter((c) => /^(color|ink)\(/.test(scene.kit[c].kind ?? ''));
  const colors = voices.map(() => tinted.map(() => [] as (string | undefined)[]));
  try {
    for (let k = 0; k <= end; k++) {
      const f = player.at(k * FRAME);
      const time = Math.min(f.t, duration);
      if (time <= (at[at.length - 1] ?? Number.NEGATIVE_INFINITY)) continue;
      at.push(time);
      f.handles.forEach((h, i) => {
        let w = 0;
        for (const s of f.subjects) w = Math.max(w, h.weightOf(s));
        weights[i]?.push(w);
        const alone = (f.alone[i] ?? {}) as Record<string, unknown>;
        channels.forEach((c, j) => {
          const row = values[i]?.[j];
          if (row === null || row === undefined) return;
          const v = Object.hasOwn(alone, c) ? alone[c] : undefined;
          if (typeof v === 'number' || v === undefined) row.push(v);
          else (values[i] as ((number | undefined)[] | null)[])[j] = null;
        });
        tinted.forEach((c, j) => {
          const v = Object.hasOwn(alone, c) ? alone[c] : undefined;
          colors[i]?.[j]?.push(Array.isArray(v) ? css(v) : undefined);
        });
      });
    }
  } finally {
    player.close();
  }
  return voices.map((voice, i) => {
    let best: { channel: string; values: number[]; range: number } | undefined;
    channels.forEach((c, j) => {
      const row = held(values[i]?.[j], at);
      if (!row) return;
      const [lo, hi] = extrema(row);
      const range = hi - lo;
      if (range > 1e-9 && (best === undefined || range > best.range))
        best = { channel: c, values: row, range };
    });
    const out: Course = { at, weights: weights[i] ?? [] };
    if (best) {
      out.channel = best.channel;
      out.values = best.values;
    } else {
      let best = -1;
      let most = -1;
      tinted.forEach((channel, j) => {
        const samples = colors[i]?.[j];
        if (!samples || !voice.spec.patch.writes.includes(channel)) return;
        let paints = false;
        let changes = 0;
        let previous = 'transparent';
        for (let k = 0; k < samples.length; k++) {
          const sample = samples[k];
          if (sample !== undefined) paints = true;
          const shown = bandColor(sample);
          if (k > 0 && shown !== previous) changes++;
          previous = shown;
        }
        if (paints && changes > most) {
          most = changes;
          best = j;
        }
      });
      const tint = colors[i]?.[best];
      if (tint) {
        out.channel = tinted[best];
        out.colors = tint.map(bandColor);
      }
    }
    return out;
  });
}

const bandColor = (sample: string | undefined): string => sample ?? 'transparent';

/**
 * The timeline's tracks for a run: one per voice, from its course over the run, where voices sharing
 * a `track` show as one. The voices named in `muted` show at no weight.
 */
export function tracksOf<I, O, C>(
  scene: Scene<I, O, C>,
  config: C,
  duration: number,
  courses: readonly Course[],
  muted?: ReadonlySet<string>,
): Track[] {
  const voices = scene.voices(config);
  // A scene that cues its voices from events still needs something to scrub along.
  if (voices.length === 0) return [{ name: '', color: '', at: [0, duration], weights: [1, 1] }];
  const byTrack = new Map<string | number, Track>();
  voices.forEach((v, i) => {
    const own = courses[i] ?? { at: [], weights: [] };
    const course = muted?.has(v.name) ? { at: own.at, weights: own.at.map(() => 0) } : own;
    const key = v.spec.track ?? i;
    const id = v.spec.track === undefined ? `voice ${i}` : `track ${v.spec.track}`;
    const held = byTrack.get(key);
    if (!held) {
      byTrack.set(key, { key: id, name: v.spec.track ?? v.name, color: v.color, ...course });
      return;
    }
    // Voices sharing a track show as one: the larger weight at each time, and no channel line,
    // since that line belongs to one voice.
    byTrack.set(key, {
      key: id,
      name: held.name,
      color: held.color,
      at: held.at,
      weights: held.weights.map((w, k) => Math.max(w, course.weights[k] ?? 0)),
    });
  });
  return [...byTrack.values()];
}

/**
 * `row` with each sample the voice wrote nothing at holding the nearest value it did write, before
 * or after; undefined where it wrote none at all.
 */
function held(row: (number | undefined)[] | null | undefined, at: number[]): number[] | undefined {
  if (!row) return undefined;
  const first = row.findIndex((v) => v !== undefined);
  if (first < 0) return undefined;
  const out = new Array<number>(row.length);
  let previous = first;
  let next = first;
  for (let i = 0; i < row.length; i++) {
    if (i > next) {
      previous = next;
      do next++;
      while (next < row.length && row[next] === undefined);
    }
    const t = at[i] as number;
    const closer = next < row.length && (at[next] as number) - t < t - (at[previous] as number);
    out[i] = (closer ? row[next] : row[previous]) as number;
  }
  return out;
}
