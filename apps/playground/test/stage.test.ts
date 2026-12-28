import { CHANNELS, KIT } from '@pg/blits/kit';
import { Pointer } from '@pg/blits/pointer';
import { lettersIn, subjectsOf } from '@pg/blits/stage';
import { describe, expect, it } from 'vitest';

describe('subjectsOf', () => {
  it('lays dots out row by row, x and y in 0..1', () => {
    const s = subjectsOf({ kind: 'dots', cols: 3, rows: 2 });
    expect(s.length).toBe(6);
    expect(s[4]).toEqual({ index: 4, row: 1, col: 1, x: 0.5, y: 1, char: '' });
  });
  it('makes one subject per letter, spaces included', () => {
    const s = subjectsOf({ kind: 'letters', text: 'a b' });
    expect(s.map((x) => x.char)).toEqual(['a', ' ', 'b']);
    expect(s[2]).toMatchObject({ index: 2, row: 0, col: 2, x: 1, y: 0 });
  });
  it('keeps a combining accent with its letter, in one cell', () => {
    const s = subjectsOf({ kind: 'letters', text: 'café' });
    expect(s.map((x) => x.char)).toEqual(['c', 'a', 'f', 'é']);
  });
  const across = (text: string) =>
    [...subjectsOf({ kind: 'letters', text })].sort((a, b) => a.col - b.col).map((s) => s.char);
  it('puts right-to-left letters where they are read from the right, numbered as they are read', () => {
    const s = subjectsOf({ kind: 'letters', text: 'שלום' });
    expect(s.map((x) => x.char)).toEqual(['ש', 'ל', 'ו', 'ם']);
    expect(s.map((x) => x.index)).toEqual([0, 1, 2, 3]);
    expect(s.map((x) => x.col)).toEqual([3, 2, 1, 0]);
    expect(s.map((x) => x.x)).toEqual([1, 2 / 3, 1 / 3, 0]);
  });
  it('orders mixed text as a browser does, numbers inside right-to-left text left to right', () => {
    expect(across('ab שלום').join('')).toBe('ab םולש');
    expect(across('שלום 12').join('')).toBe('12 םולש');
  });
  it('keeps a mark with its letter when the order turns', () => {
    expect(across('שָׁלוֹם')).toEqual(['ם', 'וֹ', 'ל', 'שָׁ']);
  });
  it('marks right-to-left letters, whose brackets are drawn mirrored', () => {
    const s = subjectsOf({ kind: 'letters', text: 'a(ש)' });
    expect(s.map((x) => x.rtl ?? false)).toEqual([false, false, true, false]);
    const r = subjectsOf({ kind: 'letters', text: '(ש)' });
    expect(r.map((x) => x.rtl)).toEqual([true, true, true]);
  });
  it('a single column or row sits at 0', () => {
    expect(subjectsOf({ kind: 'dots', cols: 1, rows: 1 })[0]).toMatchObject({ x: 0, y: 0 });
  });
});

it('caps segmentation without splitting grapheme clusters', () => {
  expect(lettersIn(`é👩‍🚀${'a'.repeat(300)}`, 2)).toEqual(['é', '👩‍🚀']);
});

describe('the kit', () => {
  it('has the six channels in drawing order', () => {
    expect(CHANNELS).toEqual(['offset', 'turn', 'scale', 'color', 'opacity', 'glow']);
    expect(Object.keys(KIT).sort()).toEqual([...CHANNELS].sort());
  });
});

it('uses directional controls to order text without allocating cells to them', () => {
  const text = '\u200fשלום 12';
  const s = subjectsOf({ kind: 'letters', text });
  expect(s.map(({ index }) => index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(
    [...s]
      .sort((a, b) => a.col - b.col)
      .map(({ char }) => char)
      .join(''),
  ).toBe('12 םולש');
  expect(Pointer.centerOf({ kind: 'letters', text }).x).toBe(3);
  expect(lettersIn(text).join('')).toBe(text);
  expect(subjectsOf({ kind: 'letters', text: '\u200f\u2066\u2069' })).toEqual([]);
});
