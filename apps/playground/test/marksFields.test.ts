import { atIn, freeMarkName, marksOf } from '@pg/app/MarksFields';
import { inPass, passOf } from '@pg/blits/composition';
import { describe, expect, it } from 'vitest';
import { voice } from './helpers';

describe('the marks and hits dialogs', () => {
  it("hold a typed time inside the voice's pass, which blits refuses one at its end", () => {
    const at = atIn(400);
    expect(inPass(at.clamp(400), 400)).toBe(true);
    expect(at.clamp(399.5)).toBe(399.5);
    expect(atIn(0.5).clamp(0.25)).toBe(0.25);
    expect(at.clamp(400)).toBe(399);
    expect(at.clamp(-5)).toBe(0);
    expect(at.fault(400)).toBe('past its 400 ms pass');
    expect(at.fault(399)).toBeNull();
  });

  it("leave a group's times unbounded, since its clock has no pass", () => {
    expect(atIn(undefined).clamp(90_000)).toBe(90_000);
    expect(atIn(undefined).fault(90_000)).toBeNull();
  });

  it('name an added mark after none already taken once names are trimmed', () => {
    expect(freeMarkName([[' mark2 ', 0]])).toBe('mark3');
    expect(freeMarkName([['peak', 0]])).toBe('mark2');
  });
});

it('does not clamp edits for a function patch with period zero', () => {
  const v = voice({ id: 'signal', patch: { kind: 'fn', period: 0, writes: [], at: '() => ({})' } });
  const at = atIn(passOf(v));
  expect(at.clamp(100)).toBe(100);
  expect(at.fault(100)).toBeNull();
});

it('keeps imported names exactly when writing a change to another mark', () => {
  expect(
    marksOf([
      ['start ', 50],
      ['beat ', 60],
      ['', 70],
      ['beat', 90],
      [null, 95],
    ]),
  ).toEqual({ 'start ': 50, 'beat ': 60, '': 70, beat: 90 });
});
