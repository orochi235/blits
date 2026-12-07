import { css } from '@msb235/blits';
import type { Track } from '@pg/widgets/ScoreLanes';
import { close, compile } from './compile';
import type { Composition } from './composition';
import { FRAME } from './frame';
import type { Mixed } from './kit';
import { Player, tryPull } from './player';
import type { Subject } from './stage';

/** The channels a track can draw as a line, each read as one number off a pose. */
const NUMBERS: readonly [string, (p: Mixed) => number][] = [
  ['offset x', (p) => p.offset[0] ?? 0],
  ['offset y', (p) => p.offset[1] ?? 0],
  ['turn', (p) => p.turn],
  ['scale', (p) => p.scale],
  ['opacity', (p) => p.opacity],
  ['glow', (p) => p.glow],
];

/** An unwritten color, spelled as `css` spells any color that shows nothing, so the two match. */
const CLEAR = css([0, 0, 0, 0]);

/**
 * Each voice's and group's track over `c`'s whole length, `n` samples spread across it, each on the
 * frame nearest its share of the length, or the length's end, and placed where that is: its
 * weight, the most any subject takes of it, and for a voice, the channel of its own that moves most
 * on `subject` played alone. A voice that moves only its color gets that color instead.
 */
export function coursesOf(
  c: Composition,
  subjects: readonly Subject[],
  subject = 0,
  n = 241,
): Map<string, Track> {
  const built = compile(c, subjects, { solos: true, listed: false, name: 'score tracks' });
  try {
    const { transport, mix, solos, handles, groupHandles } = built;
    const weighed = [...handles, ...groupHandles];
    const weights = new Map(weighed.map(([id]) => [id, [] as number[]]));
    const values = new Map([...solos.keys()].map((id) => [id, NUMBERS.map(() => [] as number[])]));
    const colors = new Map([...solos.keys()].map((id) => [id, [] as string[]]));
    const at: number[] = [];
    const one = subjects[subject] ?? subjects[0];
    // A length that ends partway through a frame is sampled at its end, too.
    const last = Math.max(0, Math.ceil(c.length / FRAME - 1e-9));
    const frameOf = (k: number) => Math.round((k / Math.max(1, n - 1)) * last);
    const columns = Player.columnsFor(subjects.length);
    let k = 0;
    // Every frame is played and pulled as the Player plays it: a handle's weight reads the last pull.
    for (let f = 0; f <= last && k < n; f++) {
      const host = Math.min(f * FRAME, c.length);
      transport.sync(host);
      for (const m of [mix, ...solos.values()]) tryPull(m, subjects, columns);
      for (; k < n && frameOf(k) === f; k++) {
        at.push(host);
        for (const [id, h] of weighed) {
          let w = 0;
          // An owner's weight reads its envelope even before it starts, when it shows nothing.
          if (h.state !== 'pending') for (const s of subjects) w = Math.max(w, h.weightOf(s));
          weights.get(id)?.push(w);
        }
        if (one === undefined) continue;
        for (const [id, m] of solos) {
          // A solo whose pull failed this frame can throw again here; its sample is left blank.
          let pose: Mixed | undefined;
          try {
            pose = m.probe(one);
          } catch {
            pose = undefined;
          }
          const rows = values.get(id);
          NUMBERS.forEach(([, read], j) => {
            // A `last` channel nothing writes yet reads undefined: a gap, as a blank sample is.
            const v = pose === undefined ? Number.NaN : read(pose);
            rows?.[j]?.push(Number.isFinite(v) ? v : Number.NaN);
          });
          colors.get(id)?.push(pose?.color ? css(pose.color) : CLEAR);
        }
      }
      mix.drain();
      for (const m of solos.values()) m.drain();
    }
    const out = new Map<string, Track>();
    for (const [id, w] of weights) {
      const track: Track = { at, length: c.length, weights: w };
      let range = 1e-9;
      const rows = values.get(id);
      NUMBERS.forEach(([name], j) => {
        const row = rows?.[j];
        if (!row || row.length === 0) return;
        const known = row.filter(Number.isFinite);
        const r = known.length === 0 ? 0 : Math.max(...known) - Math.min(...known);
        if (!(r > range)) return;
        range = r;
        track.channel = name;
        track.values = row;
      });
      const tint = colors.get(id);
      if (track.channel === undefined && tint && new Set(tint).size > 1) {
        track.channel = 'color';
        track.colors = tint;
      }
      out.set(id, track);
    }
    return out;
  } finally {
    close(built);
  }
}
