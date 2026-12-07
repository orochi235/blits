import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { mix } from '../../../../src/engine/mix/mixer.js';

interface Pose {
  x: number;
}
const KIT = kit<Pose>({ x: sum() });

describe('rebasing under history that lets go', () => {
  it('keeps the rate log to what history reaches', () => {
    const m = mix<string, Pose>(KIT, { history: { ms: 100, tape } });
    for (let i = 0; i < 200; i++) {
      m.sync(i * 1000);
      m.sync(i * 1000 + 16);
      m.rebase();
    }
    const pace = (m as unknown as { transport: { pace: { log: unknown[] } | null } }).transport
      .pace;
    expect(pace?.log.length ?? 0).toBeLessThan(20);
  });
});
