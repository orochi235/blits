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
});
