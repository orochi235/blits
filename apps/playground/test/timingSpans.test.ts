import { timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp, group } from './helpers';

describe('timingOf on spans', () => {
  it('says an empty span’s budget and order on its node, as on its box', () => {
    const c = comp(
      [],
      [group({ id: 's', kind: 'span', span: { duration: 2000, order: 'stagger' } })],
    );
    expect(timingOf(c).nodes.find((n) => n.id === 'group:s')?.detail).toBe(
      'span · 2000 ms · stagger · at 0 ms',
    );
  });
});
