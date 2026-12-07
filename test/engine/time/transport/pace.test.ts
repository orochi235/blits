import { describe, expect, it } from 'vitest';
import { Pace } from '../../../../src/engine/time/transport/pace.js';

describe('Pace', () => {
  it('reads a kept hold as standing still through it', () => {
    const p = new Pace(true);
    p.sync(0);
    p.hold(100, 150, 1);
    expect(p.reading(125)).toBe(100);
    expect(p.reading(150)).toBe(100);
    expect(p.reading(160)).toBe(110);
    expect(p.timeOf(100)).toBe(100);
    expect(p.timeOf(110)).toBe(160);
  });
});
