import { aimExample, aimOf } from '@pg/app/AimField';
import { compile } from '@pg/blits/compile';
import type { Motion, PatchSource } from '@pg/blits/composition';
import { scopeOf } from '@pg/blits/expr';
import { Player } from '@pg/blits/player';
import { describe, expect, it } from 'vitest';
import { comp, subjects } from './helpers';

const TWEEN: PatchSource = {
  kind: 'tween',
  channel: 'offset',
  opts: { from: [0, 0], to: [1, 1], ms: 300 },
};

describe('aiming a motion voice', () => {
  it('sends a value per subject, or the compile error', () => {
    expect(aimOf(TWEEN, scopeOf([]), subjects, '(s) => [s.col, 0]').values).toHaveLength(
      subjects.length,
    );
    const bad = aimOf(TWEEN, scopeOf([]), subjects, '(s) => [');
    expect(bad.error).toBeTruthy();
    expect(bad.values).toBeUndefined();
  });

  it('clears the error and sends nothing for a blank expression', () => {
    expect(aimOf(TWEEN, scopeOf([]), subjects, '  ')).toEqual({ error: null });
  });
});

it('aims with the current player level, after a live slider move', () => {
  const c = { ...comp([]), levels: [{ name: 'target', value: 0, min: 0, max: 100 }] };
  const p = new Player((listed) => compile(c, subjects, { listed }), subjects, {
    levels: c.levels,
    listed: false,
  });
  p.setLevel('target', 42);
  const aim = aimOf(TWEEN, p.built.scope, p.subjects, 's => [level("target")(s), s.col]');
  expect(aim.values?.[0]).toEqual([42, 0]);
});

it('sends no batch when all the targets are invalid', () => {
  expect(aimOf(TWEEN, scopeOf([]), subjects, 's => 5')).toEqual({ error: 'to takes 2 numbers' });
  expect(aimOf(TWEEN, scopeOf([]), subjects, 's => [100, ,]')).toEqual({
    error: 'to takes 2 numbers',
  });
});

it('leaves rejected targets blank when another subject has a valid value', () => {
  const aim = aimOf(TWEEN, scopeOf([]), subjects, 's => s.col === 0 ? [10, 20] : 5');
  expect(aim.values?.slice(0, 2)).toEqual([[10, 20], undefined]);
});

it.each<Motion>([
  { kind: 'spring', channel: 'opacity', opts: { to: 1 } },
  { kind: 'glide', channel: 'scale', opts: { from: 1 } },
  { kind: 'spring', channel: 'color', opts: { to: [0.5, 0, 0, 1] } },
  { kind: 'glide', channel: 'color', opts: { from: [0.5, 0, 0, 1] } },
])('suggests a valid example for a $channel $kind', (patch) => {
  const aim = aimOf(patch, scopeOf([]), subjects, aimExample(patch));
  expect(aim.error).toBeNull();
  expect(aim.values).toHaveLength(subjects.length);
});

it('captures reusable vector results at each subject', () => {
  const aim = aimOf(
    TWEEN,
    scopeOf([]),
    subjects,
    '(() => { const goal = [0, 0]; return s => { goal[0] = s.col; return goal; }; })()',
  );
  expect(aim.values).toEqual(subjects.map((s) => [s.col, 0]));
});

it.each([false, true])(
  'provides current around positions for live aim with custom placement %s',
  (placed) => {
    const c = {
      ...comp([]),
      ...(placed ? { place: { code: '(s, t) => [s.col + t / 1000, s.row]' } } : {}),
    };
    const p = new Player((listed) => compile(c, subjects, { listed }), subjects, {
      levels: c.levels,
      listed: false,
    });
    p.seek(800);
    const [s] = subjects;
    if (!s) throw new Error('missing subject');
    const src = 's => [100 * around(4)(s), 0]';
    const aimAtFirst = () => {
      p.point(s.col + (placed ? p.t / 1000 : 0), s.row);
      return aimOf(TWEEN, p.scopeForAim(src), subjects, src).values?.[0];
    };
    expect(p.places === null).toBe(!placed);
    expect(aimAtFirst()).toEqual([100, 0]);
    p.seek(400);
    expect(aimAtFirst()).toEqual([100, 0]);
  },
);
