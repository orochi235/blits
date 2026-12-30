import { kit, mix, oklab, patch, toHex } from '@msb235/blits/gpu';
import { expect, it } from 'vitest';
import { label, MODES } from './blend-modes';

it('marks exactly the modes whose crossings can differ', () => {
  const bases = [0x202021, 0x60605a, 0x7c97bb, 0x93a67f, 0xdcd7dd, 0xffffff];
  const covers = [0.125, 0.375, 0.625, 0.875, 1];
  const pixel = {};
  for (const name of Object.keys(MODES) as (keyof typeof MODES)[]) {
    const fold = (layers: [number, number][]) => {
      const m = mix<object, { tint: number[] }>(kit({ tint: MODES[name] }));
      for (const [rgb, weight] of layers) {
        const value = oklab(rgb);
        m.cue({ patch: patch(0, () => ({ tint: value }), { writes: ['tint'] }), weight });
      }
      m.sync(0);
      const tint = m.probe(pixel).tint;
      const colors = bases.map((base) => toHex(tint, base));
      m.close();
      return colors;
    };
    let differs = false;
    for (const cov of covers) {
      for (const band of covers) {
        const blue: [number, number] = [0x2f8fd8, cov];
        const orange: [number, number] = [0xf08a24, band];
        const over = fold([orange, blue]);
        const under = fold([blue, orange]);
        if (over.some((color, i) => color !== under[i])) differs = true;
      }
    }
    expect(label(name).endsWith(' · ordered'), name).toBe(differs);
  }
  expect(label('plain')).toBe('no mode');
});
