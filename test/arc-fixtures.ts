import { kit, sum } from '../src/engine/fold/channels.js';
import { mix } from '../src/engine/mix/mixer.js';
import type { Mix, MixOptions } from '../src/types.js';
import { patch } from '../src/values/motion/patch.js';

export interface Pose {
  a: number;
  b: number;
  c: number;
}
export const K = kit<Pose>({ a: sum(), b: sum(), c: sum() });
export interface Row {
  id: string;
}
export type M = Mix<Row, Pose>;
export const r = { id: 'r' };

/** Writes 1 to one channel, so a probe of it reads that part's weight. */
export const part = (ch: keyof Pose, ms: number) =>
  patch<Row, Pose>(ms, () => ({ [ch]: 1 }) as Partial<Pose>, { writes: [ch] });

export const at = (m: M, t: number) => {
  m.sync(t);
  const p = m.probe(r);
  return [p.a, p.b, p.c].map((v) => Math.round(v * 1000) / 1000);
};

export const marksOf = (m: M, name: string) =>
  Object.fromEntries(
    m
      .marks(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
      .filter((e) => e.name === name)
      .map((e) => [e.mark, Math.round(e.timestamp * 1000) / 1000]),
  );

export const make = (opts: MixOptions = {}) => {
  const m = mix<Row, Pose>(K, opts);
  m.sync(0);
  return m;
};
