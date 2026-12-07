import { expect, it } from 'vitest';
import { Player } from './kit/player';
import { hideScene } from './Time';

it('advances only the plain sweep when the tab is hidden right after the first frame', () => {
  const config = { hideAt: 0, hideFor: 2500 };
  const opts = { duration: 8000, name: 'hide at start' };
  const plain = new Player(hideScene(false)(config), config, opts);
  const rebased = new Player(hideScene(true)(config), config, opts);
  try {
    expect(plain.at(1000).hidden).toBe(true);
    expect(rebased.at(1000).hidden).toBe(true);
    expect(plain.at(2500).poses[0]?.sweep).toBeCloseTo(2500 / 4000);
    expect(rebased.at(2500).poses[0]?.sweep).toBeCloseTo(0);
  } finally {
    plain.close();
    rebased.close();
  }
});
