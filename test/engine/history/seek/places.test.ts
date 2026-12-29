import { createHistory as tape } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { type PlacedIn, Places } from '../../../../src/engine/history/seek/places.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';

const places = <I>() => new Places<I>(() => -1, false);
/** A call the tape holds. */
const taped = (): PlacedIn => ({
  made: { k: 0, prev: 0, s: { at: 0, u: 0, seq: 0, jump: false } },
});
const FOREVER = Number.NEGATIVE_INFINITY;

it('finds a NaN subject in a projected frame before its drop', () => {
  const current = places<number>();
  const nan = Number.NaN;
  const index = current.place(nan);
  current.drop(nan, { seq: 2, t: 20, early: false });
  expect(current.at.get(nan)).toBeUndefined();
  expect(current.backTo({ seq: 1, strict: true }).at.get(nan)).toBe(index);
});

it('masks a NaN subject dropped by a projection', () => {
  const current = places<number>();
  const nan = Number.NaN;
  const index = current.place(nan);
  expect(current.without(nan, 0).at.get(nan)).toBeUndefined();
  expect(current.at.get(nan)).toBe(index);
});

it('looks up positions after many projected drops without changing earlier stages', () => {
  const current = places<number>();
  const survivor = current.place(-1);
  const other = current.place(-2);
  const first = current.without(0, 0);
  let projected = first;
  for (let i = 1; i < 15_000; i++) projected = projected.without(i, 0);
  projected = projected.without(-2, 0);

  expect(projected.at.get(-1)).toBe(survivor);
  expect(projected.at.get(-2)).toBeUndefined();
  expect(first.at.get(-2)).toBe(other);
});

it('leaves the gap between a drop and a later placement unpositioned in history', () => {
  const p = places<string>();
  const first = p.place('a');
  p.drop('a', { seq: 2, t: 20, early: false });
  const by = taped();
  const next = p.place('a', { seq: 4, t: 40, early: true, by });

  expect(p.backTo({ seq: 1, strict: true }).at.get('a')).toBe(first);
  expect(p.backTo({ seq: 3, strict: true }).at.get('a')).toBeUndefined();
  p.back(3);
  expect(p.at.get('a')).toBeUndefined();
  p.replayPlace('a', next, { seq: 4, t: 40, early: true, by }, FOREVER);
  expect(p.at.get('a')).toBe(next);
});

it('rebuilds the grid when reusing an unpositioned plotted index', () => {
  const p = places<string>();
  p.set(['a'], new Float64Array([0, 0, 0.5, 0]), 1, 2);
  const i = p.place('b');
  p.query(0, 0, 0, 2, 4);
  expect([...p.found.slice(0, p.count)]).not.toContain(i);
  p.drop('b');
  expect(p.place('c')).toBe(i);
  p.query(0, 0, 0, 2, 4);
  expect([...p.found.slice(0, p.count)]).toContain(i);
});

it('keeps distinct subjects at distinct indices across a replacement plot', () => {
  const p = places<string>();
  p.set(['b'], new Float64Array(4), 1, 2);
  const when = { seq: 2, t: 20, early: false, by: taped() };
  expect(p.replayPlace('a', 0, when, FOREVER)).toBe(1);
  expect(p.at.get('b')).toBe(0);
  expect(p.at.get('a')).toBe(1);
});

it('reclaims a reserved placement when a grouped call uses the ordinary allocator', () => {
  const p = places<string>();
  const when = { seq: 2, t: 20, early: false, by: taped() };
  const i = p.place('a', when);
  p.back(1);
  expect(p.at.get('a')).toBeUndefined();
  expect(p.place('b')).not.toBe(i);
  expect(p.replayPlace('a', undefined, when, FOREVER)).toBe(i);
});

it('looks through many projected places and reads both signs of zero in each stage', () => {
  const current = places<number>();
  const survivor = current.place(-1);
  const by = taped();
  const first = current.withPlace(0, 10, by, FOREVER);
  let projected = first;
  for (let i = 1; i < 15_000; i++) projected = projected.withPlace(i, i + 10, by, FOREVER);
  const hidden = projected.without(-0, 0);
  expect(projected.at.get(-1)).toBe(survivor);
  expect(projected.at.get(-0)).toBe(10);
  expect(hidden.at.get(0)).toBeUndefined();
  expect(first.at.get(-0)).toBe(10);
  expect(first.withPlace(-0, 11, by, FOREVER).at.get(1)).toBeUndefined();
});

it('does not read a spare plotted position when replay appends an index', () => {
  const p = places<string>();
  p.set(['a'], new Float64Array([0, 0, 4, 5]), 1, 2);
  const when = { seq: 2, t: 20, early: false, by: taped() };
  expect(p.positioned(p.replayPlace('b', 1, when, FOREVER))).toBe(false);
});

it('keeps the position reserved for a rewound call when the same subject is placed again', () => {
  const p = places<string>();
  const i = p.place('a', { seq: 2, t: 20, early: false, by: taped() });
  p.put(i, 4, 5, 0);
  p.back(1);
  const next = p.place('a');
  expect(next).not.toBe(i);
  expect(p.xy[next * p.axes]).toBeNaN();
  expect(p.xy[i * p.axes]).toBe(4);
});

it('keeps a replayed late drop after the position read at its frame', () => {
  const m = mix<string, { x: number }>(kit({ x: sum() }), { history: { ms: 1000, tape } });
  const engine = m as unknown as Mixer<string, { x: number }>;
  m.sync(0);
  const slot = m.place('a');
  m.sync(20);
  m.sync(40);
  const seq = m.seq;
  m.probe('a');
  m.drop('a');
  expect(engine.places?.backTo({ seq, strict: true }).at.get('a')).toBe(slot);
  m.sync(60);
  m.seek(20);
  const drops = vi.spyOn(Places.prototype, 'drop');
  try {
    m.seek(60);
    expect(drops).toHaveBeenCalledWith('a', expect.objectContaining({ early: false }));
  } finally {
    drops.mockRestore();
  }
  expect(engine.places?.at.get('a')).toBeUndefined();
  expect(engine.places?.backTo({ seq, strict: true }).at.get('a')).toBe(slot);
});

it('fills skipped replay indices without reading spare plotted positions', () => {
  const live = places<string>();
  live.set(['x'], new Float64Array([0, 0, 1, 1, 2, 2, 3, 3]), 1, 2);
  const high = taped();
  const low = taped();
  const view = live.withPlace('high', 3, high, FOREVER).withPlace('low', 1, low, FOREVER);
  expect(view.at.get('low')).toBe(1);
  expect(view.positioned(1)).toBe(false);
  expect(live.replayPlace('high', 3, { seq: 2, t: 20, early: false, by: high }, FOREVER)).toBe(3);
  expect(live.replayPlace('low', 1, { seq: 3, t: 30, early: false, by: low }, FOREVER)).toBe(1);
  expect(live.positioned(1)).toBe(false);
  expect(live.place('new')).toBe(2);
  expect(live.positioned(2)).toBe(false);
});
