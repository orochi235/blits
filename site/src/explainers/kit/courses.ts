import { css } from '@msb235/blits';
import { Player } from './player';
import { FRAME, type Scene } from './scene';
import type { Track } from './Timeline';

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
 * The timeline's tracks for a run: one per voice, where voices sharing a `track` show as one. `name`
 * names the mixes it samples on.
 */
export function tracksOf<I, O, C>(
  scene: Scene<I, O, C>,
  config: C,
  duration: number,
  name: string,
): Track[] {
  const courses = coursesOver(scene, config, duration, name);
  const voices = scene.voices(config);
  // A scene that cues its voices from events still needs something to scrub along.
  if (voices.length === 0) return [{ name: '', color: '', at: [0, duration], weights: [1, 1] }];
  const byTrack = new Map<string, Track>();
  voices.forEach((v, i) => {
    const course = courses[i] ?? { at: [], weights: [] };
    const key = v.spec.track ?? v.name;
    const held = byTrack.get(key);
    if (!held) {
      byTrack.set(key, { name: key, color: v.color, ...course });
      return;
    }
    // Voices sharing a track show as one: the larger weight at each time, and no channel line,
    // since that line belongs to one voice.
    byTrack.set(key, {
      name: key,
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
function held(row: (number | undefined)[] | null | undefined): number[] | undefined {
  if (!row) return undefined;
  let last = row.find((v) => v !== undefined);
  if (last === undefined) return undefined;
  return row.map((v) => {
    if (v !== undefined) last = v;
    return last as number;
  });
}
