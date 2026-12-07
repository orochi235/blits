import { describe, expect, it } from 'vitest';
import { at, make, part } from '../../arc-fixtures.js';

describe('arc parts', () => {
  it('treats an empty part list as a part the arc lacks', () => {
    const m = make();
    m.arc({
      enter: { patch: part('a', 100) },
      active: [],
      exit: { patch: part('c', 100) },
      hold: 300,
      blend: 40,
    });
    expect(at(m, 200)).toEqual([1, 0, 0]);
  });

  it('holds a durationless active open, and refuses a durationless enter or exit', () => {
    const m = make();
    const h = m.arc({ active: { patch: part('b', 0) } });
    expect(at(m, 500)).toEqual([0, 1, 0]);
    expect(h.state).not.toBe('done');
    expect(() => make().arc({ enter: { patch: part('a', 0) } })).toThrow(/enter has to end/);
    expect(() => make().arc({ exit: { patch: part('c', 0) } })).toThrow(/exit has to end/);
  });
});
