import { expect, it } from 'vitest';
import { Places } from '../../../../src/engine/history/seek/places.js';

const places = <I>() => new Places<I>(() => -1, false);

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
  expect(current.without(nan).at.get(nan)).toBeUndefined();
  expect(current.at.get(nan)).toBe(index);
});

it('looks up positions after many projected drops without changing earlier stages', () => {
  const current = places<number>();
  const survivor = current.place(-1);
  const other = current.place(-2);
  const first = current.without(0);
  let projected = first;
  for (let i = 1; i < 15_000; i++) projected = projected.without(i);
  projected = projected.without(-2);

  expect(projected.at.get(-1)).toBe(survivor);
  expect(projected.at.get(-2)).toBeUndefined();
  expect(first.at.get(-2)).toBe(other);
});

it('leaves the gap between a drop and a later placement unpositioned in history', () => {
  const p = places<string>();
  const first = p.place('a');
  p.drop('a', { seq: 2, t: 20, early: false });
  const next = p.place('a');
  p.notePlace('a', next, { seq: 4, t: 40, early: true });

  expect(p.backTo({ seq: 1, strict: true }).at.get('a')).toBe(first);
  expect(p.backTo({ seq: 3, strict: true }).at.get('a')).toBeUndefined();
  p.back(3);
  expect(p.at.get('a')).toBeUndefined();
  p.replayPlace('a', next);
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
  expect(p.replayPlace('a', 0)).toBe(1);
  expect(p.at.get('b')).toBe(0);
  expect(p.at.get('a')).toBe(1);
});

it('reclaims a reserved placement when a grouped call uses the ordinary allocator', () => {
  const p = places<string>();
  const i = p.place('a');
  p.notePlace('a', i, { seq: 2, t: 20, early: false });
  p.back(1);
  expect(p.at.get('a')).toBeUndefined();
  expect(p.place('a')).toBe(i);
});

it('looks through many projected places and reads both signs of zero in each stage', () => {
  const current = places<number>();
  const survivor = current.place(-1);
  const first = current.withPlace(0, 10);
  let projected = first;
  for (let i = 1; i < 15_000; i++) projected = projected.withPlace(i, i + 10);
  const hidden = projected.without(-0);
  expect(projected.at.get(-1)).toBe(survivor);
  expect(projected.at.get(-0)).toBe(10);
  expect(hidden.at.get(0)).toBeUndefined();
  expect(first.at.get(-0)).toBe(10);
  expect(first.withPlace(-0, 11).at.get(1)).toBeUndefined();
});

it('does not read a spare plotted position when replay appends an index', () => {
  const p = places<string>();
  p.set(['a'], new Float64Array([0, 0, 4, 5]), 1, 2);
  expect(p.positioned(p.replayPlace('b', 1))).toBe(false);
});

it('clears an owned position when a new placement takes a rewound reservation', () => {
  const p = places<string>();
  const i = p.place('a');
  p.put(i, 4, 5, 0);
  p.notePlace('a', i, { seq: 2, t: 20, early: false });
  p.back(1);
  expect(p.place('a')).toBe(i);
  expect(p.xy[i * p.axes]).toBeNaN();
});
