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
