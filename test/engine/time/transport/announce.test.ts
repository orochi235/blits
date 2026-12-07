import { describe, expect, it } from 'vitest';
import { transport } from '../../../../src/engine/time/transport/transport.js';

describe('a mark announced on a transport with no mix', () => {
  it('lands at the first sync when announced before it', () => {
    const t = transport();
    t.announce('m', { score: 's' });
    t.sync(100);
    expect(t.marks(100, 100).map((m) => m.name)).toEqual(['m']);
  });

  it('is let go once history no longer reaches it', () => {
    const t = transport({ history: { ms: 100 } });
    t.sync(0);
    t.announce('old', { score: 's' });
    t.sync(50);
    t.announce('kept', { score: 's' });
    t.sync(200);
    t.sync(216);
    const held = (t as unknown as { announced: { name: string }[] }).announced;
    expect(held.map((a) => a.name)).toEqual(['kept']);
  });
});
